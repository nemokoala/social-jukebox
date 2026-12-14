// nemo-ui.lock.json 검사가 끝난 뒤, 관리 파일 바깥의 재정의만 검사한다.
import { readFileSync, readdirSync } from "node:fs";
import { posix, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import postcss from "postcss";
import selectors from "postcss-selector-parser";
import ts from "typescript";

const visual =
  /^(?:all$|(?:min-|max-)?height$|background|color$|border|outline|box-shadow|text-shadow|font|line-height|letter-spacing|padding|opacity|fill$|stroke|filter|appearance|accent-color)/;
const utility =
  /^(?:bg-|(?:min-|max-)?h-|size-|text-(?!left$|right$|center$|start$|end$|justify$)|rounded|shadow|border|ring|outline|font-|leading-|tracking-|opacity-|p[trblxyse]?-|fill-|stroke-|\[(?:background|color|border|font|padding|box-shadow|(?:min-|max-)?height))/;
function overridesAppearance(word) {
  const suffix = word.includes("]:")
    ? word.slice(word.lastIndexOf("]:") + 2)
    : word;
  const base = suffix.replace(/^(?:[^:\[\]]+:)+/, "").replace(/^!/, "");
  return utility.test(base);
}
const roles = new Set([
  "button",
  "textbox",
  "tab",
  "tablist",
  "tabpanel",
  "dialog",
]);

// 명시적인 배치 및 렌더링 속성만 허용한다. 알 수 없는 style 변수나 spread는 검토 대상이다.
function layoutStyle(attr) {
  if (!ts.isJsxExpression(attr)) return false;
  let expr = attr.expression;
  while (
    expr &&
    (ts.isAsExpression(expr) || ts.isParenthesizedExpression(expr))
  )
    expr = expr.expression;
  return (
    expr &&
    ts.isObjectLiteralExpression(expr) &&
    expr.properties.every(
      (p) =>
        ts.isPropertyAssignment(p) &&
        /^(?:width|minWidth|maxWidth|aspectRatio|WebkitBackfaceVisibility|backfaceVisibility|--skeleton-width)$/.test(
          p.name.text,
        ),
    )
  );
}

export function checkOverrides(files, managed) {
  const issues = [];
  const prefix = managed.has("src/styles/nemo.css") ? "src/" : "";
  const tokens = new Set();
  const slots = new Set();
  const modules = new Set();
  const classes = new Set();
  const dialogs = new Set();
  const ids = new Set();

  // 같은 접두사를 쓰는 제품 전용 토큰은 허용한다.
  for (const path of managed) {
    if (path.endsWith(".css")) {
      postcss.parse(files.get(path)).walkDecls(/^--/, (d) => {
        tokens.add(d.prop);
      });
    } else if (path.endsWith(".tsx")) {
      modules.add(path.slice(0, -4));
      for (const [, name] of files.get(path).matchAll(/data-slot="([^"]+)"/g))
        slots.add(name);
    }
  }

  for (const [path, text] of files) {
    if (managed.has(path) || !/\.[jt]sx?$/.test(path)) continue;
    if (
      !text.includes("...") &&
      !text.includes("className") &&
      !/\bid\s*=/.test(text) &&
      !text.includes("--") &&
      !text.includes("style")
    )
      continue;
    const file = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true);
    const components = new Map();

    const report = (node, msg) =>
      issues.push(
        path +
          ":" +
          (file.getLineAndCharacterOfPosition(node.getStart()).line + 1) +
          " " +
          msg,
      );
    for (const statement of file.statements) {
      if (!ts.isImportDeclaration(statement)) continue;
      const source = statement.moduleSpecifier.text;
      const target = source.startsWith(".")
        ? posix.join(posix.dirname(path), source)
        : source.replace(/^@\//, prefix);
      if (!modules.has(target.replace(/\.tsx?$/, ""))) continue;
      const bindings = statement.importClause?.namedBindings;
      if (bindings && ts.isNamedImports(bindings)) {
        for (const binding of bindings.elements)
          components.set(
            binding.name.text,
            (binding.propertyName ?? binding.name).text,
          );
      } else if (bindings) components.set(bindings.name.text, "*");
    }

    // 같은 이름의 다른 컴포넌트 지역 변수를 따라가지 않도록 블록별로 찾는다.
    function initializer(id) {
      for (let parent = id.parent; parent; parent = parent.parent) {
        if (!ts.isSourceFile(parent) && !ts.isBlock(parent)) continue;
        for (const statement of parent.statements) {
          if (
            !ts.isVariableStatement(statement) ||
            !(statement.declarationList.flags & ts.NodeFlags.Const)
          )
            continue;
          for (const declaration of statement.declarationList.declarations) {
            if (
              ts.isIdentifier(declaration.name) &&
              declaration.name.text === id.text
            )
              return declaration.initializer;
          }
        }
      }
    }
    // 외형 속성을 분리한 래퍼의 나머지 props만 전달할 수 있다.
    function safeSpread(expr) {
      if (ts.isIdentifier(expr)) {
        const value = initializer(expr);
        if (value) expr = value;
        else {
          for (let n = expr.parent; n; n = n.parent) {
            if (!ts.isFunctionLike(n)) continue;
            return n.parameters.some(({ name }) => {
              if (!ts.isObjectBindingPattern(name)) return false;
              const keys = name.elements.map(
                (p) => (p.propertyName ?? p.name).text,
              );
              return (
                name.elements.some(
                  (p) => p.dotDotDotToken && p.name.text === expr.text,
                ) && ["className", "style", "id"].every((k) => keys.includes(k))
              );
            });
          }
        }
      }
      return (
        ts.isObjectLiteralExpression(expr) &&
        expr.properties.every(
          (p) =>
            (ts.isPropertyAssignment(p) ||
              ts.isShorthandPropertyAssignment(p)) &&
            !ts.isComputedPropertyName(p.name) &&
            !["className", "style", "id"].includes(p.name.text),
        )
      );
    }
    function visit(node) {
      if (ts.isPropertyAssignment(node)) {
        const key = ts.isComputedPropertyName(node.name)
          ? node.name.expression.text
          : node.name.text;
        if (tokens.has(key)) report(node, "공통 토큰 재정의 " + key);
      }
      if (
        ts.isCallExpression(node) &&
        ts.isPropertyAccessExpression(node.expression) &&
        node.expression.name.text === "setProperty" &&
        tokens.has(node.arguments[0]?.text)
      )
        report(node, "공통 토큰 재정의 " + node.arguments[0].text);
      if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
        const name = node.tagName.getText(file);
        const [local, member] = name.split(".");
        const imported = components.get(local);
        const component = imported === "*" ? member : imported;
        // PlainButton은 사용처가 모양을 정하며 Skeleton은 콘텐츠 크기와 모양을 따른다.
        const shared = component && component !== "PlainButton";
        for (const attr of node.attributes.properties) {
          if (
            shared &&
            component !== "Dialog" &&
            ts.isJsxSpreadAttribute(attr) &&
            !safeSpread(attr.expression)
          )
            report(
              attr,
              name +
                " 외형 속성이 포함될 수 있는 spread 대신 명시적인 속성 사용",
            );
          if (!ts.isJsxAttribute(attr) || !attr.initializer) continue;
          const prop = attr.name.getText(file);
          if (shared && prop === "style" && !layoutStyle(attr.initializer))
            report(attr, name + " 인라인 스타일 대신 공통 옵션 사용");
          if (prop !== "className" && prop !== "id") continue;
          // className 문자열, 조건식, cn() 인수와 CSS module의 styles.name을 수집한다.
          const seen = new Set();
          function collect(n) {
            if (seen.has(n)) return;
            seen.add(n);
            if (
              ts.isIdentifier(n) &&
              !ts.isPropertyAccessExpression(n.parent)
            ) {
              const source = initializer(n);
              if (source) collect(source);
            }
            if (ts.isConditionalExpression(n)) {
              collect(n.whenTrue);
              collect(n.whenFalse);
              return;
            }
            if (
              ts.isBinaryExpression(n) &&
              n.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken
            ) {
              collect(n.right);
              return;
            }
            if (ts.isStringLiteralLike(n) || ts.isTemplateLiteralToken(n)) {
              for (const word of n.text.split(/\s+/)) {
                if (!word) continue;
                const token = word.match(/\[(--[\w-]+):/)?.[1];
                if (tokens.has(token)) report(n, "공통 토큰 재정의 " + token);
                if (!shared) {
                  if (
                    /\[&.*(?:data-slot|role=|[_>](?:button|textarea|input)\b).*\]:/.test(
                      word,
                    ) &&
                    overridesAppearance(word)
                  )
                    report(n, "하위 공통 UI 스타일 재정의 " + word);
                  continue;
                }
                if (prop === "id") ids.add(word);
                else {
                  classes.add(word);
                  if (component === "DialogContent") dialogs.add(word);
                  if (
                    overridesAppearance(word) &&
                    !(
                      word === "min-h-0" &&
                      ["Tabs", "TabsContent"].includes(component)
                    ) &&
                    !(
                      component === "Skeleton" &&
                      /^(?:min-h-|max-h-|h-|size-|rounded)/.test(word)
                    )
                  )
                    report(n, name + " 스타일 재정의 " + word);
                }
              }
            } else if (shared && ts.isPropertyAccessExpression(n))
              classes.add(n.name.text);
            ts.forEachChild(n, collect);
          }
          collect(attr.initializer);
        }
      }
      ts.forEachChild(node, visit);
    }
    visit(file);
  }

  function targetsControl(rule) {
    const root = selectors().astSync(rule.selector);
    // 모달 안의 제품 콘텐츠(.modal .art)는 모달 자체의 재정의가 아니다.
    function matches(selector) {
      const last = selector.nodes.findLastIndex((n) => n.type === "combinator");
      return selector.nodes.slice(last + 1).some((n) => {
        if (
          n.type === "pseudo" &&
          [":is", ":where", ":global"].includes(n.value)
        )
          return n.nodes.some(matches);
        if (n.type === "tag")
          return ["button", "input", "textarea"].includes(n.value);
        if (n.type === "class") return classes.has(n.value);
        if (n.type === "id") return ids.has(n.value);
        if (n.type !== "attribute") return false;
        return (
          (n.attribute === "data-slot" && (!n.value || slots.has(n.value))) ||
          (n.attribute === "role" && roles.has(n.value)) ||
          (n.attribute === "type" &&
            ["submit", "button", "search", "text"].includes(n.value))
        );
      });
    }
    return root.nodes.some(matches);
  }

  for (const [path, text] of files) {
    if (!path.endsWith(".css") || managed.has(path)) continue;
    const root = postcss.parse(text, { from: path });
    const report = (n, msg) =>
      issues.push(path + ":" + n.source.start.line + " " + msg);
    root.walkDecls((d) => {
      if (tokens.has(d.prop)) report(d, "공통 토큰 재정의 " + d.prop);
    });
    root.walkAtRules("property", (a) => {
      if (tokens.has(a.params)) report(a, "공통 토큰 재정의 " + a.params);
    });
    root.walkRules((rule) => {
      if (!targetsControl(rule)) return;
      const properties = new Set();
      rule.walkDecls((d) => {
        // 화면 높이에 맞춘 모달의 스크롤 영역은 배치 제약이다.
        if (
          d.prop === "max-height" &&
          /\d(?:d|s|l)?vh\b/.test(d.value) &&
          dialogs.has(rule.selector.slice(1)) &&
          rule.selector.startsWith(".")
        )
          return;
        if (visual.test(d.prop.toLowerCase())) properties.add(d.prop);
      });
      rule.walkAtRules("apply", (a) => {
        if (a.params.split(/\s+/).some(overridesAppearance))
          properties.add("@apply");
      });
      if (properties.size)
        report(
          rule,
          "공통 UI 스타일 재정의 " +
            rule.selector +
            " (" +
            [...properties].join(", ") +
            ")",
        );
    });
  }
  return issues;
}

export function inspectProject(root = process.cwd(), sources) {
  const lock = JSON.parse(
    readFileSync(resolve(root, "nemo-ui.lock.json"), "utf8"),
  );
  const files = new Map();
  // 소스 편집 시 해당 파일과 연결될 수 있는 CSS 및 관리 파일만 읽는다.
  // CSS 편집과 전체 검사는 모든 소스의 id와 className을 수집한다.
  const managed = new Set(Object.keys(lock.files));
  const changed = sources && new Set(sources);
  // src 기반 앱과 루트에 app, components, styles 등을 둔 앱을 모두 검사한다.
  function scan(dir) {
    for (const entry of readdirSync(resolve(root, dir), {
      withFileTypes: true,
    })) {
      if (
        entry.name.startsWith(".") ||
        entry.name === "generated" ||
        entry.name === "node_modules"
      )
        continue;
      const path = posix.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (
          !dir &&
          [
            "public",
            "dist",
            "coverage",
            "build",
            "out",
            "storybook-static",
          ].includes(entry.name)
        )
          continue;
        scan(path);
      } else if (entry.isFile() && /\.(css|[jt]sx?)$/.test(entry.name)) {
        if (
          changed &&
          !managed.has(path) &&
          !changed.has(path) &&
          !path.endsWith(".css")
        )
          continue;
        files.set(path, readFileSync(resolve(root, path), "utf8"));
      }
    }
  }
  scan(lock.files["src/styles/nemo.css"] ? "src" : "");
  return checkOverrides(files, managed);
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const issues = inspectProject();
  if (issues.length) {
    console.error(issues.join("\n"));
    process.exitCode = 1;
  } else console.log("Nemo UI 공통 토큰·스타일 재정의 검사 통과");
}
