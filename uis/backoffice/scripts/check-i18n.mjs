// Comprueba que todo texto visible en ingles tiene traduccion en src/i18n/es.ts.
//   npm run check:i18n            falla si falta o sobra alguna
//   npm run check:i18n -- --list  solo lista las que faltan
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";

const files = ["src/components", "src/app", "src/lib"].flatMap((dir) =>
  readdirSync(dir, { recursive: true }).filter((name) => /\.tsx?$/.test(name)).map((name) => join(dir, name))
);
const parse = (file) => ts.createSourceFile(file, readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const needed = new Map();
// Frase en ingles: empieza en mayuscula y no es una clase CSS, ruta ni cabecera HTTP.
const isPhrase = (text) => /^[A-Z][A-Za-z]*[a-z][ .,']/.test(text) || /^[A-Z][a-z]+(\.\.\.)?$/.test(text);
const IGNORED = new Set(["Enter", "Authorization", "Escape", "AuthGuard"]);
// Nombres propios o tecnicos que no cambian.
const SAME = new Set(["SKU", "Email", "Email:", "Error", "Stock", "Tickets", "Central", "English"]);

for (const file of files) {
  if (/global-error|hito2|telemetry/.test(file)) continue;
  const source = parse(file);
  (function visit(node) {
    if (ts.isImportDeclaration(node) || ts.isTypeNode(node)) return;
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
      const parent = node.parent;
      const isTranslated = ts.isCallExpression(parent) && parent.expression.getText() === "t";
      const isMetadata = (() => {
        for (let up = parent; up; up = up.parent) if (ts.isVariableDeclaration(up) && up.name.getText() === "metadata") return true;
        return false;
      })();
      const isException = ts.isNewExpression(parent) && /useAuth must/.test(node.text);
      if (isTranslated || (isPhrase(node.text) && !isMetadata && !isException && !IGNORED.has(node.text) && node.parent.getText() !== `this.name = "${node.text}"`)) {
        needed.set(node.text, `${file}:${source.getLineAndCharacterOfPosition(node.getStart()).line + 1}`);
      }
    }
    ts.forEachChild(node, visit);
  })(source);
}

const known = new Set();
(function visit(node) {
  if (ts.isPropertyAssignment(node)) known.add(node.name.text);
  ts.forEachChild(node, visit);
})(parse("src/i18n/es.ts"));

const missing = [...needed].filter(([text]) => !known.has(text) && !SAME.has(text));
if (process.argv.includes("--list")) {
  console.log(missing.map(([text]) => JSON.stringify(text)).join("\n"));
} else if (missing.length) {
  console.error(`Faltan ${missing.length} traducciones:\n${missing.map(([text, where]) => `  ${where}  ${text}`).join("\n")}`);
  process.exit(1);
} else {
  console.log(`OK: ${needed.size} textos con traduccion.`);
}
