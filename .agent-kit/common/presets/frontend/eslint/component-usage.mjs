// 기본 요소를 구현하는 디렉터리는 프로젝트 ESLint 설정에서 검사 범위와 분리한다.
// JSXIdentifier만 선택해야 <UI.button>이나 <motion.button>까지 차단하지 않는다.
export function createComponentRestrictions(replacements) {
  return Object.entries(replacements).map(([tag, component]) => {
    if (
      !/^[a-z][a-z0-9-]*$/.test(tag) ||
      typeof component !== "string" ||
      !component.trim()
    ) {
      throw Error("기본 HTML 태그와 대체 컴포넌트 이름을 확인하세요: " + tag);
    }
    return {
      selector: `JSXOpeningElement[name.type="JSXIdentifier"][name.name="${tag}"]`,
      message: `<${tag}> 직접 사용을 제한합니다. 권장 컴포넌트: ${component}.`,
    };
  });
}
