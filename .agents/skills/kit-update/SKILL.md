---
name: kit-update
description: 사용자가 이 프로젝트의 agent-kit을 업데이트하거나 버전을 확인할 때 사용한다. 앱이나 패키지 업데이트에는 사용하지 않는다.
---

# 공통 설정 업데이트

1. git status --short와 .agent-kit/config.json의 원본을 확인한다. 신뢰하는 원본인지 불분명하면 임의로 바꾸지 않는다.
2. 버전 조회만 요청받으면 npm run kit:check -- --remote만 실행한다. 업데이트 요청이면 npm run kit:update를 실행한다. 특정 태그나 커밋을 명시했다면 -- --ref 뒤에 전달한다.
3. 충돌 시 사용자 변경을 유지하고 경로를 보고한다. 성공하면 적용된 커밋과 변경 파일을 확인한다. 별도 요청 없이 커밋하거나 푸시하지 않는다.
