// 部品の一覧（dist/components.json）を、src の型と JSDoc から作る。
// エージェントが、入れた版の部品と props を推測せずに引けるようにするため。手で書き足さない
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const root = path.dirname(fileURLToPath(import.meta.url));
const src = path.join(root, 'src') + path.sep;

/**
 * @typedef {{ name: string, type: string, required: boolean, default?: string, description?: string }} Prop
 * @typedef {{ name: string, description: string, element?: string, notAccepted?: string[], props: Prop[] }} Component
 * @typedef {{ name: string, props: Prop[] }} DataType
 */

/** @param {ts.Node} node */
const inSrc = (node) => path.normalize(node.getSourceFile().fileName).startsWith(src);

/**
 * 型の宣言が元にする HTML の要素（`ComponentPropsWithoutRef<'input'>` の input）。
 * @param {ts.Node} node
 * @param {ts.TypeChecker} checker
 * @returns {string | undefined}
 */
function elementOf(node, checker) {
  if (ts.isTypeReferenceNode(node) || ts.isExpressionWithTypeArguments(node)) {
    const name = ts.isTypeReferenceNode(node) ? node.typeName : node.expression;
    if (name.getText() === 'ComponentPropsWithoutRef') {
      return node.typeArguments?.[0]?.getText().slice(1, -1);
    }
    const declaration = checker.getSymbolAtLocation(name)?.declarations?.[0];
    if (declaration && ts.isTypeAliasDeclaration(declaration) && inSrc(declaration)) {
      return elementOf(declaration.type, checker);
    }
  }
  return ts.forEachChild(node, (child) => elementOf(child, checker));
}

/**
 * 分割代入の既定値（`{ size = 'md' }`）を、props の名前ごとに集める。
 * @param {ts.Node} node
 * @param {Map<string, string>} [found]
 */
function defaultsIn(node, found = new Map()) {
  if (ts.isBindingElement(node) && node.initializer) {
    found.set((node.propertyName ?? node.name).getText(), node.initializer.getText());
  }
  ts.forEachChild(node, (child) => void defaultsIn(child, found));
  return found;
}

/**
 * @param {ts.Declaration} declaration
 * @param {ts.TypeChecker} checker
 */
function typeText(declaration, checker) {
  if (!ts.isPropertySignature(declaration) || !declaration.type) return 'unknown';
  const { type } = declaration;
  // 公開していない型の名前（FieldText など）は、中身に開く
  if (ts.isTypeReferenceNode(type)) {
    const target = checker.getSymbolAtLocation(type.typeName)?.declarations?.[0];
    if (target && ts.isTypeAliasDeclaration(target) && inSrc(target)) return target.type.getText();
  }
  return type.getText().replace(/\s+/g, ' ');
}

/**
 * React や HTML に元からあるものを除いた props。
 * @param {ts.Type} type
 * @param {ts.TypeChecker} checker
 * @param {ts.Node} [component] 既定値を探す部品の本体
 * @returns {Prop[]}
 */
function propsOf(type, checker, component) {
  const own = component && defaultsIn(component);
  return checker.getPropertiesOfType(type).flatMap((symbol) => {
    const declaration = symbol.declarations?.[0];
    if (!declaration) return [];
    const file = declaration.getSourceFile();
    if (/node_modules\/(@types\/react|typescript)\//.test(file.fileName)) return [];
    // 共通の仕組み（Field など）の props は、既定値もそのファイルにある
    const shared =
      component && inSrc(declaration) && file !== component.getSourceFile()
        ? defaultsIn(file).get(symbol.name)
        : undefined;
    const value = own?.get(symbol.name) ?? shared;
    const description = ts.displayPartsToString(symbol.getDocumentationComment(checker));
    return {
      name: symbol.name,
      type: inSrc(declaration)
        ? typeText(declaration, checker)
        : checker.typeToString(checker.getNonNullableType(checker.getTypeOfSymbol(symbol))),
      required: !(symbol.flags & ts.SymbolFlags.Optional),
      ...(value && { default: value }),
      ...(description && { description }),
    };
  });
}

/** @returns {{ package: string, version: string, components: Component[], types: DataType[] }} */
export function readComponents() {
  const { config } = ts.readConfigFile(path.join(root, 'tsconfig.build.json'), ts.sys.readFile);
  const { options, fileNames } = ts.parseJsonConfigFileContent(config, ts.sys, root);
  const program = ts.createProgram(fileNames, options);
  const checker = program.getTypeChecker();
  const index = program.getSourceFile(path.join(root, 'src/index.ts'));
  const module = index && checker.getSymbolAtLocation(index);
  if (!module) throw new Error('src/index.ts を読めません');

  const exported = new Map(checker.getExportsOfModule(module).map((s) => [s.name, s]));
  /** @type {Component[]} */
  const components = [];
  /** @type {DataType[]} */
  const types = [];

  for (const [name, symbol] of exported) {
    const declaration = symbol.declarations?.[0];
    if (!declaration) continue;
    if (ts.isVariableDeclaration(declaration)) {
      const propsSymbol = exported.get(`${name}Props`);
      const propsDeclaration = propsSymbol?.declarations?.[0];
      if (!propsSymbol || !propsDeclaration) throw new Error(`${name}Props を公開していません`);
      const propsType = checker.getDeclaredTypeOfSymbol(propsSymbol);
      const element = elementOf(propsDeclaration, checker);
      components.push({
        name,
        description: ts.displayPartsToString(symbol.getDocumentationComment(checker)),
        ...(element && { element, notAccepted: notAccepted(element, propsType) }),
        props: propsOf(propsType, checker, declaration),
      });
    } else if (!name.endsWith('Props')) {
      types.push({ name, props: propsOf(checker.getDeclaredTypeOfSymbol(symbol), checker) });
    }
  }

  /**
   * その HTML の要素なら渡せるのに、部品が受け取らない props（Select の multiple など）
   * @param {string} element
   * @param {ts.Type} propsType
   */
  function notAccepted(element, propsType) {
    const file = program
      .getSourceFiles()
      .find(({ fileName }) => /@types\/react\/index\.d\.ts$/.test(fileName));
    const react = file && checker.getSymbolAtLocation(file);
    const jsx = react && checker.getExportsOfModule(react).find(({ name }) => name === 'JSX');
    const intrinsic = jsx?.exports?.get(ts.escapeLeadingUnderscores('IntrinsicElements'));
    const property = intrinsic && checker.getDeclaredTypeOfSymbol(intrinsic).getProperty(element);
    if (!property) throw new Error(`${element} の props を読めません`);
    return checker
      .getPropertiesOfType(checker.getTypeOfSymbol(property))
      .map((prop) => prop.name)
      .filter((prop) => prop !== 'ref' && prop !== 'key' && !propsType.getProperty(prop));
  }

  const pkg = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'));
  return { package: pkg.name, version: pkg.version, components, types };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  writeFileSync(
    path.join(root, 'dist/components.json'),
    `${JSON.stringify(readComponents(), null, 2)}\n`,
  );
}
