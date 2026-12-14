import test from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { checkOverrides, inspectProject } from "./check-ui-overrides.mjs";

function check(css, jsx = "") {
  const files = new Map([
    [
      "src/styles/nemo.css",
      ":root { --sys-color-primary: red; --primary: var(--sys-color-primary); } .dark { --comp-control-radius: 5px; }",
    ],
    ["src/components/ui/button.tsx", '<button data-slot="button" />'],
  ]);
  const managed = new Set(files.keys());
  files.set("src/styles/tokens.css", css);
  files.set(
    "src/page.tsx",
    'import {Button as Action} from "./components/ui/button";\n' + jsx,
  );
  return checkOverrides(files, managed);
}

test("제품 토큰, 공통 토큰 참조, 레이아웃 및 제품 콘텐츠 허용", () => {
  assert.deepEqual(
    check(
      `
    :root { --sys-color-stage:var(--sys-color-primary); }
    .dialog { display:flex; width:100%; margin: 1rem; }
    .dialog .record { background: black; }
    .panel:has(button) { border:0; }
    /* button { color:red; } */
  `,
      '<Action variant="outline" size="sm" className="dialog text-left w-full" />',
    ),
    [],
  );
});

test("테마, 미디어 쿼리, 호환 이름과 @property의 공통 토큰 재정의 차단", () => {
  const failures = check(`
    .dark {--sys-color-primary: blue}
    @media (width > 640px) { .x {--primary: hotpink} }
    @property --comp-control-radius {syntax:"*";inherits:true}
  `);
  assert.equal(failures.length, 3);
  assert.match(failures[0], /tokens.css:2 .*--sys-color-primary/);
});

test("인라인 변수, DOM 쓰기, Tailwind 변수 재정의 차단", () => {
  assert.equal(
    check(
      "",
      `
    document.body.style.setProperty("--primary","red");
    const view=<div style={{"--primary":"red"}} className="dark:[--sys-color-primary:red]" />;
  `,
    ).length,
    3,
  );
});

test("공통 요소, 슬롯, 상태 선택자, 중첩과 @apply 차단", () => {
  for (const css of [
    ".studio .actions button:disabled {opacity:1}",
    ".studio input::placeholder {color:black}",
    ".room :is(textarea, input) {border:none}",
    '[data-slot="button"]:hover {background:red!important}',
    ".picker [role=tab][data-state=active] {font-weight:900}",
    ".panel { & button { @apply hover:bg-primary; } }",
  ])
    assert.equal(check(css).length, 1, css);
});

test("별칭으로 가져온 공통 컴포넌트의 클래스와 ID 연결", () => {
  const jsx =
    'const look="invite"; const view=<Action id="copy" className={cn(look, active && styles.selected)}/>';
  assert.equal(
    check(
      ".invite {background:red} #copy {color:red} .selected:hover {box-shadow:none}",
      jsx,
    ).length,
    3,
  );
});

test("공통 컴포넌트의 인라인 스타일과 외형 유틸리티 차단", () => {
  assert.equal(
    check(
      "",
      '<Action style={{color:"red"}} className="w-full hover:!bg-primary rounded-lg [color:red]" />',
    ).length,
    4,
  );
});

test("부모 요소의 Tailwind 하위 선택자도 검사", () => {
  assert.equal(
    check(
      "",
      '<section className="[&_button]:rounded-xl dark:[&_[data-slot=button]]:bg-primary" />',
    ).length,
    2,
  );
});

test("루트와 src 양쪽에서 별칭과 상대 경로를 모두 추적한다", () => {
  for (const prefix of ["", "src/"]) {
    const files = new Map([
      [prefix + "styles/nemo.css", ":root {--primary:red}"],
      [prefix + "components/ui/button.tsx", '<button data-slot="button"/>'],
      [
        prefix + "components/ui/plain-button.tsx",
        '<button data-slot="plain-button"/>',
      ],
      [prefix + "components/ui/skeleton.tsx", '<div data-slot="skeleton"/>'],
    ]);
    const managed = new Set(files.keys());
    files.set(
      prefix + "app/page.tsx",
      [
        'import { Button as B } from "@/components/ui/button";',
        'import * as UI from "../components/ui/button";',
        'import { PlainButton as Free } from "@/components/ui/plain-button";',
        'import { Skeleton } from "@/components/ui/skeleton";',
        'const view = <><B className="cta"/><UI.Button className="bg-card"/>',
        '<Free className="rounded-full bg-card"/><Skeleton className="h-10 rounded-xl"/>',
        '<Skeleton className="bg-red-500"/><B style={{ width: 80 }}/></>;',
      ].join("\n"),
    );
    files.set(prefix + "styles/example.css", ".cta { border: none; }");
    const errors = checkOverrides(files, managed);
    assert.equal(errors.length, 3, errors.join("\n"));
    assert.ok(errors.some((e) => e.includes("UI.Button")));
    assert.ok(errors.some((e) => e.includes("bg-red-500")));
    assert.ok(errors.some((e) => e.includes(".cta")));
  }
});

test("컴포넌트 안에서 조합하는 클래스와 조건식의 실제 결과를 검사한다", () => {
  const jsx =
    'function A(){const chip="h-8";return <Action className={cn(chip,active && "rounded-lg")}/>} function B(){const chip="w-full";return <Action className={kind==="text-xs" ? chip : "flex"}/>}';
  assert.equal(check("", jsx).length, 2);
});

test("id만 지정한 공통 컴포넌트도 다른 파일의 CSS 재정의를 차단한다", () => {
  for (const jsx of ['<Action id="cta" />', '<Action id = {"cta"} />']) {
    assert.equal(check("#cta { background: red }", jsx).length, 1);
    assert.deepEqual(check("#other { background: red }", jsx), []);
  }
});

test("소스 편집은 변경한 JSX와 CSS를 연결하고 전체 검사는 다른 파일도 검사한다", (t) => {
  const root = mkdtempSync(join(tmpdir(), "nemo-ui-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const write = (file, text) => writeFileSync(join(root, file), text);
  mkdirSync(join(root, "ui"));
  write(
    "nemo-ui.lock.json",
    JSON.stringify({ files: { "ui/button.tsx": "hash" } }),
  );
  write("ui/button.tsx", '<button data-slot="button" />');
  write(
    "page.tsx",
    'import {Button} from "./ui/button"; const a = <Button id="cta" />',
  );
  write(
    "other.tsx",
    'import {Button} from "./ui/button"; const b = <Button className="bg-red-500" />',
  );
  write("page.css", "#cta {background: red}");
  const issues = inspectProject(root, ["page.tsx"]);
  assert.equal(issues.length, 1);
  assert.match(issues[0], /#cta/);
  assert.equal(inspectProject(root).length, 2);
});

test("이름 있는 그룹, 컨테이너, 자식 변형과 높이 제한도 검사한다", () => {
  for (const word of [
    "group-hover/x:bg-red-500",
    "@md:bg-red-500",
    "*:bg-red-500",
    "min-h-10",
    "max-h-[90vh]",
    "[&:hover]:@md:!bg-red-500",
  ]) {
    assert.equal(
      check("", '<Action className="' + word + '" />').length,
      1,
      word,
    );
  }
  assert.deepEqual(
    check("", '<Action className="@md:w-full group-hover/x:flex" />'),
    [],
  );
  assert.equal(check("button {min-height:1px}").length, 1);
});
test("외형 속성을 숨길 수 있는 spread를 차단한다", () => {
  for (const jsx of [
    "<Action {...p} />",
    'const p={className:"bg-red-500"}; <Action {...p} />',
    '<Action {...{style:{color:"red"}}} />',
  ]) {
    assert.equal(check("", jsx).length, 1);
  }
  assert.deepEqual(check("", "const p={disabled:true}; <Action {...p} />"), []);
  assert.deepEqual(
    check(
      "",
      "function Wrap({className,style,id,...rest}){return <Action {...rest} />}",
    ),
    [],
  );
});
