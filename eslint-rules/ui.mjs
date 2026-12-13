import { createComponentRestrictions } from "../.agent-kit/common/presets/frontend/eslint/component-usage.mjs";
import { createDesignTokenRestrictions } from "../.agent-kit/common/presets/frontend/eslint/design-tokens.mjs";

// UI 코드는 디자인 토큰과 공통 컴포넌트만 쓴다. 규칙 원본은 agent-kit 프론트엔드 프리셋이고,
// 기준은 docs/design-tokens.md에 있다.
const tokenFile = "src/styles/tokens.css";

// 공통 규칙은 원시 토큰 접두사로 `--palette-`만 막는다. nemo-ui 테마의 원시 토큰은 `--ref-*`라서
// 컴포넌트가 `bg-(--ref-…)`로 의미 토큰(`--sys-*`)을 건너뛰지 못하게 여기서 더 막는다.
const referenceMessage = `원시 토큰(--ref-*)은 컴포넌트에서 직접 쓰지 않는다. ${tokenFile}의 의미 토큰을 쓴다.`;
const designTokens = [
  ...createDesignTokenRestrictions({ tokenFile }),
  { selector: "Literal[value=/--ref-/]", message: referenceMessage },
  { selector: "TemplateElement[value.raw=/--ref-/]", message: referenceMessage },
];

const components = createComponentRestrictions({
  button: "Button",
  input: "Input",
  textarea: "Textarea",
});

const files = ["src/**/*.{ts,tsx}"];

// 뒤쪽 설정이 같은 규칙을 통째로 대체하므로 두 묶음 모두 토큰 규칙을 함께 넣는다.
/** @type {import("eslint").Linter.Config[]} */
export const uiChecks = [
  { files, rules: { "no-restricted-syntax": ["error", ...designTokens] } },
  {
    files,
    // src/components/ui는 기본 요소를 구현하는 곳이고 대부분 nemo-ui가 관리해 여기서 고칠 수 없다.
    // 토큰 검사만 유지한다(공통본의 임의 값은 nemo-ui에서 고친다).
    ignores: ["src/components/ui/**"],
    rules: {
      "no-restricted-syntax": ["error", ...designTokens, ...components],
    },
  },
];
