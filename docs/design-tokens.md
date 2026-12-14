# JukeRoom 디자인 토큰과 공통 UI

JukeRoom 은 [nemo-ui](https://github.com/nemokoala/nemo-ui)의 `jukeroom` 테마를 쓴다. 화면은 음악 플레이어처럼 면을 조용하게 두고, 오렌지로 재생·선택·주요 동작만 가리킨다. 라이트는 따뜻한 오프화이트에 짙은 오렌지, 다크는 짙은 차콜에 밝은 오렌지를 쓰며 기기 설정(`prefers-color-scheme`)을 따른다(`next-themes`, `html.dark`).

## 3계층

| 계층 | 접두어 | 예 | 파일 |
| --- | --- | --- | --- |
| 원시 | `--ref-*` | `--ref-orange-600`, `--ref-paper-50` | `src/styles/nemo.css` (동기화) |
| 의미 | `--sys-*` | `--sys-color-primary`, `--sys-radius-panel` | `src/styles/nemo.css` (동기화) |
| 컴포넌트 | `--comp-*` | `--comp-control-h-md`, `--comp-field-radius` | `src/styles/nemo.css` (동기화) |
| 제품 전용 | `--sys-color-stage` 등 | 플레이어 무대, 레코드, QR, 헤더 높이 | `src/styles/tokens.css` |

- `src/app/globals.css` 의 `@theme inline` 이 `--sys-*` 를 Tailwind 이름(`bg-primary`, `text-muted-foreground`, `rounded-xl`, `shadow-sm` …)에 연결한다. 화면 코드에는 색 값(`#…`, `oklch(…)`, `fuchsia-500` 같은 팔레트)을 쓰지 않는다.
- 제품에만 있는 역할은 `tokens.css` 에서 `--ref-*`/`--sys-*` 를 조합해 만들고 `globals.css` 에서 `bg-stage`, `fill-record`, `bg-qr` 처럼 연결한다. 다른 토큰을 참조하는 값은 `:root, .dark` 에 둔다.
- 반경: 버튼은 테마의 알약형(`--comp-control-radius`), 입력칸은 `--comp-field-radius`, 면은 `rounded-sm`(4px)·`md`(6px)·`lg`(10px)·`xl`(16px).
- 모티프: `src/components/brand` 의 레코드(`Vinyl`, `Wordmark`)와 사운드 파형(`Waveform`). 움직임은 재생 중인 곳에만 두고, 움직임 줄이기 설정에서는 멈춘다.

## 공통 UI 업데이트

Button · Input · Textarea · Card · Badge · Dialog · Tabs · Toaster(sonner) 와 `src/components/ui/{appearance,appearance-base}.ts`, `sliding-indicator.tsx`, `src/styles/nemo.css`, `scripts/nemo-ui.mjs` 는 nemo-ui 가 관리한다(목록은 `nemo-ui.lock.json`). 직접 고치지 말고 원본을 바꾼 뒤 가져온다. 나머지 `src/components/ui/*`(alert, scroll-area, separator, skeleton)는 이 저장소의 파일이다. 사용 예시는 [Nemo UI Storybook](https://storybook.nemokoala.com)에서 본다.

화면 코드의 임의 값·원시 토큰(`--ref-*`)·기본 요소(`button`, `input`, `textarea`) 직접 사용은 `eslint-rules/ui.mjs`가 막는다. 같은 규칙을 코딩 도구의 수정 직후 훅(`.claude/settings.json`, `.codex/hooks.json`, `.agents/hooks.json`)과 커밋 전 검사(husky, lint-staged)도 돌린다. 코딩 에이전트 규칙은 `AGENTS.md`에 있고 [agent-kit](https://github.com/nemokoala/agent-kit)의 `npm run kit:update` · `kit:check`로 관리한다.

```sh
npm run ui:update -- --from ../../nemo-ui   # 로컬 원본에서 가져오기
npm run ui:update                           # 원격 main 의 한 커밋에서 가져오기
npm run ui:check                            # 잠금 파일 비교 후 공통 토큰과 공통 UI 외형 재정의 검사
npm run test:ui                             # 규칙의 허용 및 차단 사례 검증
```

- 관리 파일을 고쳤거나 잠금 파일에 없는 같은 이름의 파일이 있으면 아무것도 쓰지 않고 멈춘다. 관리 파일과 `nemo-ui.lock.json` 은 함께 커밋한다.
- 업데이트 뒤 `npx tsc --noEmit`, `npm run lint`, 홈·게스트·호스트 화면의 라이트·다크, 모바일·데스크톱, 키보드 조작을 확인한다.
- `cn`(`src/lib/utils.ts`)은 클래스 충돌을 맡는다. Radix는 공통 컴포넌트가 `radix-ui` 패키지에서 직접 가져온다.

## 앱의 재정의 검사

`npm run ui:check`는 관리 파일의 해시가 일치하면 `scripts/check-ui-overrides.mjs`로 `src`의 CSS와 JS·TS·JSX·TSX를 검사한다. lint 실행 전, 커밋 전, PR CI에서도 같은 명령을 실행한다.

- 잠금 파일에 등록된 CSS가 정의한 변수는 앱에서 다시 선언할 수 없다. 라이트·다크, 미디어 쿼리, 호환 변수, 인라인 변수 및 리터럴 `setProperty`에도 적용한다. `var(--sys-color-primary)`를 참조하거나 제품에만 있는 `--sys-color-stage`를 정의할 수 있다.
- 공통 UI의 색상, 테두리, 그림자, 글꼴, 높이와 내부 여백은 제공된 `variant`와 `size`로 선택한다. `<Button className="w-full">` 같은 배치, 콘텐츠와 턴테이블 자체의 디자인은 허용한다.
- 기본 폼 요소, 공통 슬롯·역할, 공통 컴포넌트에 전달한 클래스·ID에 대한 외형 CSS와 직접 전달한 외형 유틸리티·인라인 스타일을 검사한다. 예를 들어 `.studio button { background: red }`, `[data-slot="dialog-title"] { font-size: 32px }`는 실패한다.
- 정적 검사이므로 실행 중 조합한 값, 다른 모듈의 래퍼를 통한 스타일 전달과 최종 계산 스타일은 브라우저 검증과 리뷰에서 확인한다. 검사 범위를 바꿀 때는 테스트 사례도 함께 추가한다.

## 공통 UI 검사기 관리

- 검사기와 테스트는 Nemo UI의 `scripts/check-ui-overrides.mjs`, `scripts/check-ui-overrides.test.mjs`가 원본이다. 앱별 검사기를 따로 만들거나 관리 파일을 편집하지 않는다. 규칙과 테스트를 원본에서 함께 수정하고 병합한 뒤 `npm run ui:update`로 받는다.
- 구형 v2 앱에서 공통 검사기를 처음 도입할 때만 `npm run ui:update`를 두 번 실행한다. 첫 실행은 업데이트기를, 두 번째 실행은 검사기와 테스트를 받는다. 같은 경로에 기존 파일이 있으면 내용을 비교하고 교체해도 되는 경우에만 `npm run ui:update -- --adopt`를 실행한다.
- `npm run ui:check`는 관리 파일 해시와 공통 변수·외형 재정의를 검사한다. 공통 버튼과 필드의 색상, 글꼴, 높이, 내부 여백, 모서리, 그림자는 제공된 옵션으로 정한다. 너비, 정렬, 위치, 바깥 여백은 화면에서 정한다. 제품별 표현을 위해 검사 예외를 추가하지 않는다.
- `npm run test:ui`로 공통 규칙을 검증한다. 편집 훅과 커밋, PR 검사에서 같은 원본을 사용한다. 동적으로 조합한 클래스와 래퍼는 화면 검증과 리뷰에서도 확인한다.
