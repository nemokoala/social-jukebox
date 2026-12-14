// 방금 고친 파일이 프로젝트의 UI 규칙(디자인 토큰, 공통 컴포넌트 사용)을 어겼는지 검사한다.
// 코딩 도구의 "파일 수정 후" 훅과 커밋 전 검사가 같은 스크립트를 쓴다.
//
// - 규칙은 프로젝트의 ESLint 설정을 그대로 읽는다. 이 프리셋의 셀렉터를 `no-restricted-syntax`에
//   연결해 둔 프로젝트에서만 의미가 있다. 그 밖의 ESLint 규칙은 보고하지 않는다(npm run lint가 맡는다).
// - 인수로 파일 경로를 주면 그 파일을, 인수가 없으면 표준 입력의 훅 JSON에서 수정된 파일을 찾는다.
// - 위반이 있으면 내용을 stderr에 쓰고 종료 코드 2로 끝낸다. Claude Code와 Codex는 이 조합을
//   모델에게 되돌려 준다. Antigravity CLI는 종료 코드 대신 stdout의 JSON을 읽으므로, 도구 결과 뒤에
//   위반 내용을 붙인 overwriteResult를 돌려준다. 수정은 이미 반영된 뒤라 되돌리지는 않는다.
// - 훅으로 돌 때 검사 자체가 실패하면(ESLint 없음, 입력 형식 변경 등) 조용히 통과한다. 도구 사용을
//   막지 않기 위해서다. 인수로 부른 경우(커밋 전)는 실패를 알린다.
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

const RULE = "no-restricted-syntax";
const SOURCE = /\.(?:[cm]?[jt]sx?)$/;

// 훅 입력에서 수정된 파일 경로를 모은다. 도구마다 모양이 다르다.
// - Claude Code(Edit·Write): tool_input.file_path
// - Codex(apply_patch): tool_input.command 안의 패치 머리말
// - Antigravity CLI(write_file·edit_file): toolCall.args.Path
export function editedFiles(input) {
  const tool = input?.tool_input ?? input?.toolCall?.args;
  if (!tool || typeof tool !== "object") return [];
  const files = [];
  for (const key of ["file_path", "Path", "path", "absolute_path"]) {
    if (typeof tool[key] === "string") files.push(tool[key]);
  }
  const patch = [tool.command, tool.patch, tool.input]
    .flat()
    .filter((value) => typeof value === "string")
    .join("\n");
  for (const match of patch.matchAll(
    /^\*\*\* (?:Add|Update) File: (.+)$|^\*\*\* Move to: (.+)$/gm,
  )) {
    files.push((match[1] ?? match[2]).trim());
  }
  return [...new Set(files)];
}

// 프로젝트 안의 소스 파일만 남기고 프로젝트 기준 상대 경로로 바꾼다.
export function targets(root, cwd, files) {
  const result = [];
  for (const file of files) {
    const absolute = path.resolve(cwd, file);
    const relative = path.relative(root, absolute);
    if (
      !relative ||
      relative.startsWith("..") ||
      path.isAbsolute(relative) ||
      !SOURCE.test(relative) ||
      !fs.existsSync(absolute)
    )
      continue;
    result.push(relative.split(path.sep).join("/"));
  }
  return [...new Set(result)];
}

export async function check(root, files) {
  // 문서만 고친 경우처럼 대상이 없으면 ESLint를 불러오지 않는다.
  if (!files.length) return [];
  const require = createRequire(path.join(root, "package.json"));
  const { ESLint } = await import(
    pathToFileURL(require.resolve("eslint")).href
  );
  // 프로젝트 설정은 그대로 읽되 이 규칙만 돌린다. 문법만 보는 규칙이라 타입 정보도 읽지 않는다.
  // 타입 정보를 켜 둔 프로젝트에서는 파일 하나에도 TS 프로그램을 새로 만들어 수 초가 걸린다.
  const eslint = new ESLint({
    cwd: root,
    ruleFilter: ({ ruleId }) => ruleId === RULE,
    overrideConfig: [
      {
        languageOptions: {
          parserOptions: { project: false, projectService: false },
        },
      },
    ],
  });
  const violations = [];
  for (const file of files) {
    if (await eslint.isPathIgnored(file)) continue;
    const [result] = await eslint.lintFiles([file]);
    for (const message of result?.messages ?? []) {
      if (message.ruleId === RULE && message.severity === 2)
        violations.push(
          `  ${file}:${message.line}:${message.column} ${message.message}`,
        );
    }
  }
  return violations;
}

// Nemo UI를 쓰는 앱에서는 동기화된 검사기만 호출한다. 앱별 규칙 복제 금지.
async function nemoOverrides(root, sources) {
  const lockPath = path.join(root, "nemo-ui.lock.json");
  if (!fs.existsSync(lockPath)) return [];
  const script = "scripts/check-ui-overrides.mjs";
  const expected = JSON.parse(fs.readFileSync(lockPath, "utf8")).files?.[script];
  if (!expected) return [];
  const file = path.join(root, script);
  const source = fs.readFileSync(file, "utf8").replaceAll("\r\n", "\n");
  if (createHash("sha256").update(source).digest("hex") !== expected)
    return [script + " 관리 파일이 잠금 파일과 다릅니다. npm run ui:check를 확인하세요."];
  const { inspectProject } = await import(pathToFileURL(file).href);
  return inspectProject(root, sources);
}

async function main() {
  // .agent-kit/common/presets/frontend/hooks/ 에서 프로젝트 루트까지
  const root = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    "../../../../..",
  );
  const args = process.argv.slice(2);
  const hook = args.length === 0;
  // Antigravity CLI는 훅마다 stdout의 JSON을 기다린다. 통과할 때는 빈 객체를 돌려준다.
  let antigravity = false;
  try {
    let files = args;
    let cwd = process.cwd();
    let input;
    if (hook) {
      input = JSON.parse(fs.readFileSync(0, "utf8"));
      antigravity = Boolean(input?.toolCall);
      files = editedFiles(input);
      if (typeof input?.cwd === "string") cwd = input.cwd;
    }
    const sources = targets(root, cwd, files);
    const violations = await check(root, sources);
    // 커밋과 CI는 npm run ui:check에서 한 번 실행한다. 수정 직후에는
    // JSX와 CSS가 서로 다른 파일에 있어도 잡도록 두 종류 모두에서 호출한다.
    const cssChanged = files.some(file => file.endsWith(".css"));
    if (hook && (sources.length || cssChanged)) {
      // CSS 선택자는 다른 파일의 id와 className을 참조할 수 있다.
      violations.push(...await nemoOverrides(root, cssChanged ? undefined : sources));
    }
    if (!violations.length) {
      if (antigravity) process.stdout.write("{}\n");
      return;
    }
    const report = `UI 규칙 위반 ${violations.length}건. 프로젝트의 디자인 토큰과 공통 컴포넌트 기준에 맞게 고친다.\n${violations.join("\n")}\n`;
    if (antigravity) {
      const result = typeof input.result === "string" ? input.result : "";
      process.stdout.write(
        JSON.stringify({ overwriteResult: [result, report].join("\n\n") }) +
          "\n",
      );
      return;
    }
    process.stderr.write(report);
    process.exitCode = 2;
  } catch (error) {
    if (antigravity) process.stdout.write("{}\n");
    if (hook) return;
    process.stderr.write(`UI 규칙 검사 실패: ${error.message}\n`);
    process.exitCode = 1;
  }
}

if (
  process.argv[1] &&
  pathToFileURL(fs.realpathSync(process.argv[1])).href ===
    pathToFileURL(fs.realpathSync(fileURLToPath(import.meta.url))).href
)
  await main();
