import { createComponentRestrictions } from "../.agent-kit/common/presets/frontend/eslint/component-usage.mjs";
import { createDesignTokenRestrictions } from "../.agent-kit/common/presets/frontend/eslint/design-tokens.mjs";

// UI 코드는 디자인 토큰과 공통 컴포넌트만 쓴다. 규칙 원본은 agent-kit 프론트엔드 프리셋이고,
// 기준은 docs/design-tokens.md에 있다.
const tokenFile = "src/styles/tokens.css";

// 원시 토큰(`--ref-*`) 직접 참조도 공통 규칙이 막는다.
const designTokens = createDesignTokenRestrictions({ tokenFile });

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
