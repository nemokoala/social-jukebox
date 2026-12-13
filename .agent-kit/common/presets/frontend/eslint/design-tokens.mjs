// 디자인 토큰 강제 규칙 (`no-restricted-syntax` 셀렉터 모음).
//
// 색은 의미 토큰을, 글꼴·간격·반경·그림자는 기본 척도 또는 프로젝트 토큰을 쓴다.
// 클래스 문자열은 JSX 속성·cn()·cva() 인자·상수 모두 문자열 리터럴이나 템플릿 조각이라
// Literal·TemplateElement 두 노드만 보면 된다. 새 의존성 없이 기본 규칙으로 처리한다.
//
// 막지 않는 것:
// - white/black: 사진 위 글자·스크림(`text-white`, `bg-black/50`)은 테마와 무관하게 늘 같아야 한다.
// - 따옴표 안 hex 문자열("#ED4956"): 에디터 색상 견본처럼 사용자가 고르는 콘텐츠 값이다.
// 적용 경로와 토큰 파일은 사용하는 프로젝트의 ESLint 설정에서 정한다.

const UTILITY =
  "(?:bg|text|border|border-[xytrbl]|ring|ring-offset|outline|from|via|to|fill|stroke|shadow|inset-shadow|divide|placeholder|decoration|caret|accent)";

const PALETTE =
  "(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)";

// esquery 정규식은 `/`를 담을 수 없어서 투명도 접미사(`/30`)는 패턴에 넣지 않는다.
// 접두 부분만 맞으면 걸리므로 `bg-red-500/30`도 잡힌다.
const PALETTE_CLASS = `\\b${UTILITY}-${PALETTE}-\\d{2,3}\\b`;
const ARBITRARY_COLOR = `\\b${UTILITY}-\\[(?:#|rgba?\\(|hsla?\\(|oklch\\(|oklab\\(|lab\\(|lch\\(|color\\()`;

// 원시 토큰은 유틸리티로 노출하지 않지만 `bg-(--palette-…)`나 `bg-[var(--palette-…)]`로는
// 여전히 닿을 수 있다. 컴포넌트 코드의 문자열에 원시 토큰 이름이 나오면 막는다.
// `--ref-`는 ref → sys → comp 세 단계로 나눈 토큰 체계의 원시 단계다.
const PRIMITIVE_TOKEN = "--(?:palette|ref)-";

// text-*는 색상도 표현한다. 길이와 계산식, 행간 축약형(text-sm/[...])만 잡는다.
// esquery의 정규식 구분자와 겹치는 슬래시는 문자 코드로 쓴다.
const TYPOGRAPHY =
  /\b(?:text-\[(?:[\d.]|length:|(?:calc|clamp|min|max)\()|text-[\w-]+\x2f\[|(?:font|leading|tracking)-\[)/;
const SPACING = /\b(?:[pm][xysetrbl]?|gap(?:-[xy])?|space-[xy])-\[/;
const RADIUS = /\brounded(?:-[trblse]{1,2})?-\[(?!inherit\])/;
const SHADOW = /\bshadow-\[/;

export function createDesignTokenRestrictions({
  tokenFile = "디자인 토큰 파일",
} = {}) {
  return [
    [
      PALETTE_CLASS,
      `Tailwind 팔레트 색 클래스(bg-red-500 등) 대신 의미 토큰을 쓴다. 필요한 역할이 없으면 ${tokenFile}에 토큰을 추가한다.`,
    ],
    [
      ARBITRARY_COLOR,
      `임의 색 값 대신 ${tokenFile}에 정의한 의미 토큰을 쓴다.`,
    ],
    [
      PRIMITIVE_TOKEN,
      `원시 토큰(--palette-*, --ref-*)은 컴포넌트에서 직접 쓰지 않는다. ${tokenFile}의 의미 토큰을 쓴다.`,
    ],
    [
      TYPOGRAPHY.source,
      "글자 크기·굵기·행간·자간은 text-sm, font-medium, leading-tight, tracking-wide 등 정의된 규격을 쓴다.",
    ],
    [
      SPACING.source,
      `여백과 간격은 p-3, gap-2.5 등 기본 척도를 쓴다. 정렬 보정이 필요하면 ${tokenFile}에 역할을 정의한다.`,
    ],
    [RADIUS.source, "모서리는 rounded-md, rounded-lg 등 정의된 반경을 쓴다."],
    [
      SHADOW.source,
      `그림자는 shadow-xs, shadow-md 등 기본 규격이나 ${tokenFile}의 그림자 토큰을 쓴다.`,
    ],
  ].flatMap(([pattern, message]) => [
    { selector: `Literal[value=/${pattern}/]`, message },
    { selector: `TemplateElement[value.raw=/${pattern}/]`, message },
  ]);
}
