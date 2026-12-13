import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";

export const hash = (text) =>
  createHash("sha256").update(text.replaceAll("\r\n", "\n")).digest("hex");
export const json = (value) => JSON.stringify(value, null, 2) + "\n";

// 설정 파일과 이전 버전의 목록도 입력이므로 경로 탈출과 링크를 먼저 차단한다.
function resolve(root, name) {
  let file = root;
  for (const part of name.split("/")) {
    if (!part || part === "." || part === ".." || /[\\:\0]|[. ]$/.test(part)) {
      throw Error("허용하지 않는 경로 " + name);
    }
    file = path.join(file, part);
    if (fs.lstatSync(file, { throwIfNoEntry: false })?.isSymbolicLink()) {
      throw Error("링크 경로는 수정하지 않습니다 " + name);
    }
  }
  return file;
}

export function read(root, name) {
  const file = resolve(root, name);
  if (!fs.existsSync(file)) return null;
  const data = fs.readFileSync(file);
  if (data.includes(0) || !data.equals(Buffer.from(data.toString()))) {
    throw Error("UTF-8 텍스트만 지원합니다 " + name);
  }
  return data.toString();
}

export function tree(root, dir) {
  const result = new Map();
  function visit(prefix) {
    const folder = resolve(root, prefix);
    if (!fs.existsSync(folder)) return;
    for (const entry of fs
      .readdirSync(folder, { withFileTypes: true })
      .sort((a, b) => a.name.localeCompare(b.name, "en"))) {
      const name = prefix + "/" + entry.name;
      if (entry.isDirectory()) visit(name);
      else if (entry.isFile())
        result.set(
          name.slice(dir.length + 1),
          read(root, name).replaceAll("\r\n", "\n"),
        );
      else throw Error("일반 파일만 지원합니다 " + name);
    }
  }
  visit(dir);
  return result;
}

// 모든 충돌을 검사한 뒤 변경된 파일만 쓰고, 쓰기 실패 시 원래 내용으로 복구한다.
export function apply(root, plan, check) {
  const pending = [];
  for (const [name, after] of plan) {
    const before = read(root, name);
    if (
      before === after ||
      (before !== null && after !== null && hash(before) === hash(after))
    )
      continue;
    pending.push({ name, before, after });
  }
  if (check && pending.length)
    throw Error("동기화 필요\n" + pending.map((p) => p.name).join("\n"));
  const done = [];
  function write(name, value) {
    const file = resolve(root, name);
    if (value === null) fs.rmSync(file, { force: true });
    else {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, value);
    }
  }
  try {
    for (const item of pending) {
      done.push(item);
      write(item.name, item.after);
    }
  } catch (error) {
    for (const { name, before } of done.reverse()) write(name, before);
    throw error;
  }
  for (const { name, after } of pending)
    console.log(after === null ? "제거" : "반영", name);
  return pending.length;
}
