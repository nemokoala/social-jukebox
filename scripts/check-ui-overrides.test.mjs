import test from "node:test";
import assert from "node:assert/strict";
import { checkOverrides } from "./check-ui-overrides.mjs";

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
