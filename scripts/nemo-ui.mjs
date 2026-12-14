// nemo-ui 공통 UI를 앱으로 가져온다. 이 파일도 동기화 대상이라 앱에서 고치지 않는다.
//
//   node scripts/nemo-ui.mjs --theme imagen              원격 main의 한 커밋에서 가져온다
//   node scripts/nemo-ui.mjs --theme imagen --from ../nemo-ui   로컬 원본에서 가져온다
//   node scripts/nemo-ui.mjs --theme imagen --check      네트워크 없이 잠금 파일과 비교한다
//
// 관리 파일을 직접 고쳤거나, 잠금 파일에 없는 같은 이름의 파일이 있으면 아무것도 쓰지 않고
// 멈춘다. 처음 도입할 때 기존 파일을 넘겨받으려면 --adopt를 함께 준다.
import { createHash } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { parseArgs } from "node:util";

// 원본(nemo-ui.json)의 구조 버전. 이 스크립트가 읽을 수 있는 가장 높은 버전이다.
const VERSION = 2;
const REPO = "nemokoala/nemo-ui";
const LOCK = "nemo-ui.lock.json";
const MANIFEST = "nemo-ui.json";

const {
  values: { theme, from, check, adopt },
} = parseArgs({
  options: {
    theme: { type: "string" },
    from: { type: "string" },
    check: { type: "boolean" },
    adopt: { type: "boolean" },
  },
});

function fail(...lines) {
  console.error(["nemo-ui:", ...lines].join("\n  "));
  process.exit(1);
}
if (!/^[a-z][a-z0-9-]*$/.test(theme ?? ""))
  fail("테마를 지정하세요. 예: --theme imagen");
if (check && (from || adopt)) fail("--check는 다른 옵션과 함께 쓰지 않습니다.");

const hash = (text) =>
  createHash("sha256").update(text.replaceAll("\r\n", "\n")).digest("hex");
async function local(path) {
  try {
    return await readFile(path, "utf8");
  } catch (error) {
    if (error.code === "ENOENT") return undefined;
    throw error;
  }
}

// ─── 잠금 파일과 로컬 파일 확인 ─────────────────────────────────────────
const lockText = await local(LOCK);
if (lockText === undefined && check) fail(LOCK + "이 없습니다.");
const lock = lockText ? JSON.parse(lockText) : { theme, files: {} };
const lockVersion = lock.version ?? 1;
if (lock.theme !== theme)
  fail(
    "잠금 파일의 테마(" + lock.theme + ")와 --theme " + theme + "이 다릅니다.",
  );
if (lockVersion > VERSION)
  fail(
    "잠금 파일은 v" +
      lockVersion +
      "인데 이 스크립트는 v" +
      VERSION +
      "까지 읽습니다.",
    "nemo-ui의 scripts/nemo-ui.mjs로 이 파일을 먼저 바꾸세요.",
  );

const current = new Map();
const changed = [];
for (const [path, expected] of Object.entries(lock.files)) {
  const value = await local(path);
  current.set(path, value);
  if (value === undefined) changed.push(path + " (없음)");
  else if (hash(value) !== expected) changed.push(path);
}
if (changed.length)
  fail(
    "로컬 변경을 먼저 확인하세요. 관리 파일이 잠금 파일과 다릅니다.",
    ...changed,
    "수정이 필요하면 nemo-ui 원본을 고친 뒤 다시 가져오세요.",
  );
if (check) {
  console.info(
    "nemo-ui 일치",
    theme,
    Object.keys(lock.files).length,
    "v" + lockVersion,
    lock.source ?? "",
  );
  process.exit(0);
}

// ─── 원본 읽기: 모든 파일을 같은 커밋에서 받는다 ───────────────────────
async function request(url) {
  const r = await fetch(url, { signal: AbortSignal.timeout(20000) });
  if (r.status === 404) return undefined;
  if (!r.ok) throw Error("nemo-ui 다운로드 실패 " + r.status + " " + url);
  return r;
}
let source = "local";
let read;
if (from) {
  read = (path) => local(join(from, path));
} else {
  const commit = await request(
    "https://api.github.com/repos/" + REPO + "/commits/main",
  );
  const sha = commit && (await commit.json()).sha;
  if (!/^[a-f0-9]{40}$/.test(sha ?? ""))
    fail("main 커밋을 확인하지 못했습니다.");
  source = sha;
  read = async (path) =>
    (
      await request(
        "https://raw.githubusercontent.com/" + REPO + "/" + sha + "/" + path,
      )
    )?.text();
}
const where = from ? from : "원격 main " + source.slice(0, 7);

const manifestText = await read(MANIFEST);
if (manifestText === undefined)
  fail(
    where + "에 " + MANIFEST + "이 없습니다. v1 구조의 원본입니다.",
    "로컬 파일(v" + lockVersion + ")보다 오래된 원본은 받지 않습니다.",
    "새 원본이 main에 올라가기 전에는 --from <nemo-ui 경로>를 쓰세요.",
  );
const manifest = JSON.parse(manifestText);
if (!Number.isInteger(manifest.version) || manifest.version < lockVersion)
  fail(
    where +
      "의 원본은 v" +
      manifest.version +
      "이고 로컬은 v" +
      lockVersion +
      "입니다.",
    "오래된 원본으로 되돌리지 않습니다.",
  );
if (manifest.version > VERSION)
  fail(
    where +
      "의 원본은 v" +
      manifest.version +
      "입니다. 이 스크립트는 v" +
      VERSION +
      "까지 읽습니다.",
    "nemo-ui의 scripts/nemo-ui.mjs로 이 파일을 먼저 바꾸세요.",
  );
const themeFiles = manifest.themes?.[theme];
if (!themeFiles)
  fail(
    "원본에 " +
      theme +
      " 테마가 없습니다. 사용 가능: " +
      Object.keys(manifest.themes ?? {}).join(", "),
  );
const target =
  /^(?:src\/)?(?:components\/ui|styles)\/[a-z0-9-]+\.(?:tsx|ts|css)$|^scripts\/nemo-ui\.mjs$/;
const origin =
  /^(?:src\/(?:components\/ui|themes\/[a-z0-9-]+)\/[a-z0-9-]+\.(?:tsx|ts|css)|scripts\/nemo-ui\.mjs)$/;
for (const [path, src] of Object.entries(themeFiles))
  if (!target.test(path) || !origin.test(src))
    fail("허용하지 않는 경로입니다. " + path + " ← " + src);

// 기존 v2 업데이트기는 checks를 무시하고 먼저 자기 자신을 갱신한다.
// 테마별 파일에 실행 스크립트를 임의로 섞을 수 없도록 경로를 고정한다.
const entry = { ...themeFiles };
for (const path of [
  "scripts/check-ui-overrides.mjs",
  "scripts/check-ui-overrides.test.mjs",
]) {
  if (!manifest.checks?.includes(path))
    fail("공통 검사기가 없는 원본입니다.", path);
  entry[path] = path;
}

const next = await Promise.all(
  Object.entries(entry).map(async ([path, src]) => {
    const body = await read(src);
    if (!body?.trim()) fail("원본 파일이 비었거나 없습니다. " + src);
    return [path, body.replaceAll("\r\n", "\n")];
  }),
);

// ─── 처음 들어오는 파일이 기존 파일을 덮어쓰지 않는지 확인 ─────────────
const unmanaged = [];
for (const [path, body] of next) {
  if (path in lock.files) continue;
  const value = await local(path);
  current.set(path, value);
  if (value !== undefined && hash(value) !== hash(body)) unmanaged.push(path);
}
if (unmanaged.length && !adopt)
  fail(
    "잠금 파일에 없는 기존 파일이 있어 덮어쓰지 않습니다.",
    ...unmanaged,
    "내용을 확인한 뒤 옮기거나 지우고 다시 실행하세요.",
    "nemo-ui 파일로 바꾸려면 --adopt를 함께 주세요. 바뀐 파일은 git diff로 확인합니다.",
  );

// ─── 쓰기: 하나라도 실패하면 이번에 쓴 파일을 되돌린다 ─────────────────
const hashes = {};
const written = [];
try {
  for (const [path, body] of next) {
    hashes[path] = hash(body);
    if (hashes[path] === lock.files[path]) continue;
    if (
      current.get(path) !== undefined &&
      hash(current.get(path)) === hashes[path]
    )
      continue;
    await mkdir(dirname(path), { recursive: true });
    written.push(path);
    await writeFile(path, body);
  }
  const removed = Object.keys(lock.files).filter((path) => !(path in entry));
  for (const path of removed)
    console.warn(
      "nemo-ui 관리 대상에서 빠졌습니다. 필요 없으면 지우세요:",
      path,
    );
  await writeFile(
    LOCK,
    JSON.stringify(
      { theme, version: manifest.version, source, files: hashes },
      null,
      2,
    ) + "\n",
  );
} catch (error) {
  for (const path of written) {
    const before = current.get(path);
    if (before === undefined) await rm(path, { force: true });
    else await writeFile(path, before);
  }
  throw error;
}
if (unmanaged.length)
  console.warn("nemo-ui 넘겨받은 파일:", unmanaged.join(", "));
console.info(
  "nemo-ui 반영",
  theme,
  "v" + manifest.version,
  written.length + "/" + next.length,
  source,
);
