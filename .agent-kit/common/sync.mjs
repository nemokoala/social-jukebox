import { read, tree, json, hash, apply } from "./files.mjs";

const dir = ".agent-kit/";
const common = dir + "common/";
const manifest = common + "MANIFEST.json";
const version = common + "VERSION";
const start = "<!-- agent-kit:start -->";
const end = "<!-- agent-kit:end -->";
const scripts = Object.fromEntries(
  ["update", "sync", "check"].map((cmd) => [
    "kit:" + cmd,
    "node .agent-kit/common/kit.mjs " + cmd,
  ]),
);

function packageFile(text) {
  const pkg = JSON.parse(text ?? "{}");
  if (text === null) pkg.private = true;
  pkg.scripts ??= {};
  if (typeof pkg.scripts !== "object" || Array.isArray(pkg.scripts))
    throw Error("package.json scripts 형식 오류");
  for (const [key, value] of Object.entries(scripts)) {
    if (key in pkg.scripts && pkg.scripts[key] !== value)
      throw Error("기존 명령과 충돌 " + key);
    pkg.scripts[key] = value;
  }
  if (text && JSON.stringify(pkg) === JSON.stringify(JSON.parse(text)))
    return text;
  return JSON.stringify(pkg, null, text?.match(/\n([ \t]+)"/)?.[1] || 2) + "\n";
}

// 공통본 전체를 보관해야 오프라인에서도 프리셋을 전환할 수 있다.
function compose(root, kit, presets = []) {
  if (!Array.isArray(presets))
    throw Error("config.json의 presets는 배열이어야 합니다");
  const rules = [];
  const skills = new Map();
  const owners = new Map();

  function addSkill(file, text, owner) {
    const id = file.split("/")[0];
    if (owners.has(id) && owners.get(id) !== owner)
      throw Error(
        "스킬 이름 충돌 " + id + " (" + owners.get(id) + ", " + owner + ")",
      );
    owners.set(id, owner);
    skills.set(file, text);
  }
  function addLayer(prefix, owner) {
    let found = false;
    for (const [name, text] of kit) {
      if (!name.startsWith(prefix)) continue;
      const file = name.slice(prefix.length);
      if (file.startsWith("rules/") && file.endsWith(".md")) rules.push(text);
      else if (file.startsWith("skills/")) addSkill(file.slice(7), text, owner);
      else continue;
      found = true;
    }
    if (!found) throw Error("사용할 수 없는 프리셋 " + owner);
  }

  addLayer("", "공통");
  for (const id of new Set(presets)) {
    if (typeof id !== "string" || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id))
      throw Error("잘못된 프리셋 이름");
    addLayer("presets/" + id + "/", id);
  }
  for (const [name, text] of tree(root, ".agent-kit/rules")) {
    if (name.endsWith(".md")) rules.push(text);
  }
  for (const [file, text] of tree(root, ".agent-kit/skills"))
    addSkill(file, text, "프로젝트");

  return { body: rules.map((text) => text.trim()).join("\n\n"), skills };
}

export function sync(
  root,
  {
    source,
    revision,
    incoming,
    init = false,
    check = false,
    presets = [],
  } = {},
) {
  const old = read(root, manifest);
  if (init && (old !== null || read(root, dir + "config.json") !== null))
    throw Error("이미 설치되어 있습니다");
  if (!init && !old) throw Error("설치 기록이 없습니다");
  const prev = old ? JSON.parse(old) : { files: {}, blocks: {} };
  const plan = new Map();
  const files = {};
  const blocks = {};
  const track = (name, body) => {
    const current = read(root, name);
    if (
      current !== null &&
      hash(current) !== prev.files[name] &&
      hash(current) !== hash(body)
    ) {
      throw Error("기존 파일과 충돌 " + name);
    }
    files[name] = hash(body);
    plan.set(name, body);
  };
  function block(name, body) {
    const text = read(root, name) ?? "";
    const i = text.indexOf(start),
      j = text.indexOf(end);
    const part = start + "\n" + body.trim() + "\n" + end;
    if (i < 0 && j < 0) {
      if (name !== "AGENTS.md" && /^@(?:\.\/)?AGENTS\.md\s*$/m.test(text))
        return;
      plan.set(name, text + (text ? "\n\n" : "") + part + "\n");
    } else {
      const tail = j + end.length;
      if (
        i < 0 ||
        j < i ||
        text.lastIndexOf(start) !== i ||
        text.lastIndexOf(end) !== j ||
        hash(text.slice(i, tail)) !== prev.blocks[name]
      )
        throw Error("관리 영역과 충돌 " + name);
      plan.set(name, text.slice(0, i) + part + text.slice(tail));
    }
    blocks[name] = hash(part);
  }

  const config = init
    ? { source, presets }
    : JSON.parse(read(root, dir + "config.json"));
  if (!config?.source)
    throw Error(".agent-kit/config.json의 source가 필요합니다");
  if (init) plan.set(dir + "config.json", json(config));
  const kit = incoming ?? tree(root, ".agent-kit/common");
  if (!incoming) {
    for (const name of Object.keys(prev.files)) {
      if (name.startsWith(common) && read(root, name) === null)
        throw Error("공통 파일 누락 " + name);
    }
  }
  for (const [file, body] of kit) {
    if (file === "MANIFEST.json" || file === "VERSION") continue;
    if (!incoming && !Object.hasOwn(prev.files, common + file))
      throw Error("미등록 공통 파일 " + file);
    // 로컬 동기화에서는 현재 파일이 곧 입력이므로 track만으로 직접 편집을 구분할 수 없다.
    if (!incoming && prev.files[common + file] !== hash(body))
      throw Error(
        "공통 파일과 충돌 " + common + file + " (원본 저장소에서 수정하세요)",
      );
    track(common + file, body);
  }
  track(version, revision ? revision + "\n" : read(root, version));
  const { body, skills } = compose(root, kit, config.presets);
  if (!body || body.includes(start) || body.includes(end))
    throw Error("규칙 내용을 확인하세요");
  block("AGENTS.md", body);
  for (const doc of ["CLAUDE.md", "GEMINI.md"]) block(doc, "@AGENTS.md");
  if (Buffer.byteLength(plan.get("AGENTS.md")) > 32768) {
    console.warn("경고: AGENTS.md가 Codex 기본 읽기 한도 32KiB를 넘습니다.");
  }

  for (const [file, text] of skills) {
    const id = file.split("/")[0];
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id) || !skills.has(id + "/SKILL.md"))
      throw Error("스킬 경로 오류 " + file);
    for (const target of [".agents/skills/", ".claude/skills/"])
      track(target + file, text);
  }
  for (const [name, digest] of Object.entries(prev.files)) {
    if (plan.has(name)) continue;
    if (
      ![common, ".agents/skills/", ".claude/skills/"].some((prefix) =>
        name.startsWith(prefix),
      )
    )
      throw Error("관리 경로 오류");
    const current = read(root, name);
    if (current !== null && hash(current) !== digest)
      throw Error("삭제 대상에 직접 수정이 있습니다 " + name);
    plan.set(name, null);
  }
  plan.set("package.json", packageFile(read(root, "package.json")));
  plan.set(
    manifest,
    json({
      files: Object.fromEntries(
        Object.entries(files).sort(([a], [b]) => (a < b ? -1 : 1)),
      ),
      blocks,
    }),
  );
  const count = apply(root, plan, check);
  console.log(
    count ? "동기화 완료 (" + count + "개 파일)" : "agent-kit 동기화 일치",
  );
}
