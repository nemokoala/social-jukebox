// nemo-ui.lock.json 검사가 끝난 뒤, 관리 파일 바깥의 재정의만 검사한다.
import { readFileSync, readdirSync } from "node:fs";
import { posix, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import postcss from "postcss";
import selectors from "postcss-selector-parser";
import ts from "typescript";

const visual =
  /^(?:all$|height$|background|color$|border|outline|box-shadow|text-shadow|font|line-height|letter-spacing|padding|opacity|fill$|stroke|filter|appearance|accent-color)/;
const utility =
  /^(?:bg-|h-|size-|text-(?!left$|right$|center$|start$|end$|justify$)|rounded|shadow|border|ring|outline|font-|leading-|tracking-|opacity-|p[trblxyse]?-|fill-|stroke-|\[(?:background|color|border|font|padding|box-shadow))/;
function overridesAppearance(word) {
  const suffix = word.includes("]:")
    ? word.slice(word.lastIndexOf("]:") + 2)
    : word;
  const base = suffix.replace(/^(?:[\w-]+:)+/, "").replace(/^!/, "");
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

export function checkOverrides(files, managed) {
  const issues = [];
  const tokens = new Set();
  const slots = new Set();
  const modules = new Set();
  const classes = new Set();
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
    const file = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true);
    const components = new Set();
    const constants = new Map();
    const report = (node, msg) =>
      issues.push(
        path +
          ":" +
          (file.getLineAndCharacterOfPosition(node.getStart()).line + 1) +
          " " +
          msg,
      );
    for (const statement of file.statements) {
      if (
        ts.isVariableStatement(statement) &&
        statement.declarationList.flags & ts.NodeFlags.Const
      ) {
        for (const declaration of statement.declarationList.declarations) {
          if (ts.isIdentifier(declaration.name) && declaration.initializer)
            constants.set(declaration.name.text, declaration.initializer);
        }
      }
      if (!ts.isImportDeclaration(statement)) continue;
      const source = statement.moduleSpecifier.text;
      const target = source.startsWith(".")
        ? posix.join(posix.dirname(path), source)
        : source.replace(/^@\//, "src/");
      if (!modules.has(target.replace(/\.tsx?$/, ""))) continue;
      const bindings = statement.importClause?.namedBindings;
      if (bindings && ts.isNamedImports(bindings)) {
        for (const binding of bindings.elements)
          components.add(binding.name.text);
      } else if (bindings) components.add(bindings.name.text);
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
        const shared = components.has(name.split(".")[0]);
        for (const attr of node.attributes.properties) {
          if (!ts.isJsxAttribute(attr) || !attr.initializer) continue;
          const prop = attr.name.getText(file);
          if (shared && prop === "style")
            report(attr, name + " 인라인 스타일 대신 공통 옵션 사용");
          if (prop !== "className" && prop !== "id") continue;
          // className 문자열, 조건식, cn() 인수와 CSS module의 styles.name을 수집한다.
          const seen = new Set();
          function collect(n) {
            if (seen.has(n)) return;
            seen.add(n);
            if (ts.isIdentifier(n) && constants.has(n.text))
              collect(constants.get(n.text));
            if (ts.isStringLiteralLike(n) || ts.isTemplateLiteralToken(n)) {
              for (const word of n.text.split(/\s+/)) {
                if (!word) continue;
                const token = word.match(/\[(--[\w-]+):/)?.[1];
                if (tokens.has(token)) report(n, "공통 토큰 재정의 " + token);
                if (!shared) {
                  if (
                    /\[&.*(?:data-slot|role=|button|textarea|input).*\]:/.test(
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
                  if (overridesAppearance(word))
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

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const lock = JSON.parse(readFileSync("nemo-ui.lock.json", "utf8"));
  const files = new Map();
  for (const file of readdirSync("src", { recursive: true })) {
    if (!/\.(?:css|[jt]sx?)$/.test(file)) continue;
    const path = "src/" + file.replaceAll("\\", "/");
    files.set(path, readFileSync(path, "utf8"));
  }
  const issues = checkOverrides(files, new Set(Object.keys(lock.files)));
  if (issues.length) {
    console.error(issues.join("\n"));
    process.exitCode = 1;
  } else console.log("Nemo UI 공통 토큰·스타일 재정의 검사 통과");
}
