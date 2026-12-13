import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import { uiChecks } from "./eslint-rules/ui.mjs";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // UI 코드는 디자인 토큰과 공통 컴포넌트만 쓴다. 규칙과 예외 기준은 eslint-rules/ui.mjs
  ...uiChecks,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
