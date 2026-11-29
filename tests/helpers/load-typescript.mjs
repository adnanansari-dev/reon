import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import ts from "typescript";

// Exercise the actual server modules without adding a test runner dependency or
// loading Next's request context. Dependencies are supplied explicitly per test.
export function loadTypeScript(relativePath, dependencies, globals = {}) {
  const file = new URL(relativePath, import.meta.url);
  const { outputText } = ts.transpileModule(readFileSync(file, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
    fileName: file.pathname,
  });
  const exports = {};
  runInNewContext(outputText, {
    exports,
    require(name) {
      if (!Object.hasOwn(dependencies, name)) throw new Error(`Unexpected test import: ${name}`);
      return dependencies[name];
    },
    URL,
    process,
    ...globals,
  }, { filename: file.pathname });
  return exports;
}
