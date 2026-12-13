## JukeRoom에서 프론트엔드 프리셋 사용

- [Nemo UI Storybook](https://storybook.nemokoala.com)에서 JukeRoom 테마의 라이트·다크와 사용 예시를 먼저 확인한다. 토큰 계층과 공통 UI 업데이트 방법은 [디자인 토큰 문서](docs/design-tokens.md)에 있다.
- `nemo-ui.lock.json`에 있는 파일(공통 UI, `src/styles/nemo.css`, `scripts/nemo-ui.mjs`)은 직접 고치지 않는다. [nemo-ui](https://github.com/nemokoala/nemo-ui)에서 스토리와 함께 고친 뒤 `npm run ui:update`로 받고, `npm run ui:check`로 일치를 확인한다(`npm run lint` 전에 자동 실행). 에이전트 규칙은 `kit:*`, 공통 UI는 `ui:*` 명령이 따로 맡는다.
- 화면을 만들 때는 `src/components/ui`의 공통 컴포넌트(Button, Input, Textarea, Card, Badge, Dialog, Tabs, Toaster)와 가까운 기존 화면부터 찾는다. `button`, `input`, `textarea`를 화면에 직접 쓰지 않는다. 공통 컴포넌트로 만들 수 없는 조작만 사유를 적은 `eslint-disable-next-line`으로 예외를 둔다.
- 원시 토큰(`--ref-*`)은 컴포넌트에서 쓰지 않는다. 역할 토큰(`--sys-*`)이나 그 Tailwind 이름(`bg-primary` 등)을 쓰고, 제품 전용 역할은 `src/styles/tokens.css`에 정의한다. 임의 색·글자·여백·반경·그림자와 Tailwind 팔레트는 `eslint-rules/ui.mjs`가 막는다.
- 검증은 `npx tsc --noEmit`, `npm run lint`와 홈·게스트·호스트 화면의 라이트·다크, 모바일·데스크톱, 키보드 조작으로 한다. 공통 UI 재정의 검사 변경 시 `npm run test:ui`로 허용·차단 사례를 확인한다.
- 수정 직후와 커밋 전(husky, lint-staged)에 같은 UI 규칙을 검사한다. Claude Code(`.claude/settings.json`), Codex(`.codex/hooks.json`), Antigravity CLI(`.agents/hooks.json`)의 훅이 위반을 바로 돌려주므로 그 자리에서 고친다. Codex는 `/hooks`에서 프로젝트 훅을 한 번 신뢰해야 한다. Antigravity CLI는 훅을 `.agents` 폴더에서 실행하므로 명령 경로가 `../`로 시작한다. 커밋 전에는 `npm run ui:check`로 관리 파일 일치 여부와 앱의 공통 토큰·외형 재정의를 함께 검사한다. 공통 외형은 제공된 variant·size를 우선 사용하고, 변경이 필요하면 nemo-ui에서 고쳐 `ui:update`로 받는다.

### 디자인 변경을 어디서 고치나

| 바꾸려는 것 | 고치는 곳 |
| --- | --- |
| 페이지 배치, 제품 컴포넌트, 문구 | 이 저장소 |
| `src/styles/tokens.css`에 정의된 토큰(제품 전용) | 이 저장소의 `src/styles/tokens.css` |
| `src/styles/nemo.css`에 정의된 토큰(테마의 색·모서리·그림자·글꼴) | nemo-ui `src/themes/jukeroom/tokens.css` |
| 공통 컴포넌트에 테마별로 붙는 클래스 | nemo-ui `src/themes/jukeroom/appearance.ts` |
| 공통 컴포넌트의 구조·props, 새 공통 컴포넌트 | nemo-ui `src/components/ui`와 `stories` |

- 토큰은 접두사(`--ref-*`·`--sys-*`·`--comp-*`)가 아니라 정의된 파일로 구분한다. 같은 접두사가 두 곳에 다 있다.
- 공통 컴포넌트를 고치면 nemo-ui `nemo-ui.json`에 그 파일이 등록된 앱에 함께 반영된다. 새 공통 컴포넌트는 `nemo-ui.json`의 `jukeroom` 목록에 등록해야 `ui:update`가 받아 온다.
- nemo-ui에서 `src/themes/jukeroom`만 고치면 다른 앱의 화면은 바뀌지 않는다.
- nemo-ui에서 고칠 변경을 제품 토큰이나 화면별 클래스로 덮어써 우회하지 않는다. nemo-ui 저장소를 열 수 없으면 필요한 변경(파일, 토큰 이름, 값)을 정리해 알리고 이 저장소에서 할 수 있는 부분만 한다.
- 순서는 nemo-ui 수정·머지 → `npm run ui:update` → 이 저장소의 화면 수정이다.
