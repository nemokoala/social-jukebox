## JukeRoom에서 프론트엔드 프리셋 사용

- [Nemo UI Storybook](https://storybook.nemokoala.com)에서 JukeRoom 테마의 라이트·다크와 사용 예시를 먼저 확인한다. 토큰 계층과 공통 UI 업데이트 방법은 [디자인 토큰 문서](docs/design-tokens.md)에 있다.
- `nemo-ui.lock.json`에 있는 파일(공통 UI, `src/styles/nemo.css`, `scripts/nemo-ui.mjs`)은 직접 고치지 않는다. [nemo-ui](https://github.com/nemokoala/nemo-ui)에서 스토리와 함께 고친 뒤 `npm run ui:update`로 받고, `npm run ui:check`로 일치를 확인한다(`npm run lint` 전에 자동 실행). 에이전트 규칙은 `kit:*`, 공통 UI는 `ui:*` 명령이 따로 맡는다.
- 화면을 만들 때는 `src/components/ui`의 공통 컴포넌트(Button, Input, Textarea, Card, Badge, Dialog, Tabs, Toaster)와 가까운 기존 화면부터 찾는다. `button`, `input`, `textarea`를 화면에 직접 쓰지 않는다. 공통 컴포넌트로 만들 수 없는 조작만 사유를 적은 `eslint-disable-next-line`으로 예외를 둔다.
- 원시 토큰(`--ref-*`)은 컴포넌트에서 쓰지 않는다. 역할 토큰(`--sys-*`)이나 그 Tailwind 이름(`bg-primary` 등)을 쓰고, 제품 전용 역할은 `src/styles/tokens.css`에 정의한다. 임의 색·글자·여백·반경·그림자와 Tailwind 팔레트는 `eslint-rules/ui.mjs`가 막는다.
- 검증은 `npx tsc --noEmit`, `npm run lint`와 홈·게스트·호스트 화면의 라이트·다크, 모바일·데스크톱, 키보드 조작으로 한다. 자동 테스트는 아직 없다.
- 수정 직후와 커밋 전(husky, lint-staged)에 같은 UI 규칙을 검사한다. Claude Code(`.claude/settings.json`), Codex(`.codex/hooks.json`), Antigravity CLI(`.agents/hooks.json`)의 훅이 위반을 바로 돌려주므로 그 자리에서 고친다. Codex는 `/hooks`에서 프로젝트 훅을 한 번 신뢰해야 한다. Antigravity CLI는 훅을 `.agents` 폴더에서 실행하므로 명령 경로가 `../`로 시작한다. 커밋 전에는 nemo-ui에서 받은 파일이 원본과 같은지도 확인한다(`ui:check`). 걸리면 앱에서 고친 내용을 되돌리고 nemo-ui에서 고쳐 `ui:update`로 받는다.
