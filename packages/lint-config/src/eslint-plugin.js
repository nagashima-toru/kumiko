// ESLint の規則 kumiko/no-raw-color-class: JSX のクラス名に書いた、kumiko のトークンを通らない色を検出する。
// - Tailwind の既定の色（bg-gray-500・text-white・hover:border-red-200・bg-black/50 など）
// - 任意値の色（bg-[#2563eb]・text-[rgb(0_0_0)]・[color:#fff] など）
// - 任意値の primitive の CSS 変数（bg-[var(--ds-color-blue-600)]・bg-(--ds-color-blue-600)）。primitiveNames を渡したときだけ
// kumiko の semantic（bg-surface-default）とアプリ独自の色（bg-app-grade-a）、transparent・current・inherit は通す。
// 見る場所: JSX の className・class 属性と、clsx・cn などの関数の引数（文字列・テンプレート・三項演算子・論理演算子・配列・オブジェクトのキー）。

import { primitiveVarPattern } from './primitive-var.js';

/** Tailwind の既定の色の名前（Tailwind の決まり。kumiko のトークンとは関係なく、ほとんど変わらない） */
export const tailwindHues = [
  'slate',
  'gray',
  'zinc',
  'neutral',
  'stone',
  'mauve',
  'olive',
  'mist',
  'taupe',
  'red',
  'orange',
  'amber',
  'yellow',
  'lime',
  'green',
  'emerald',
  'teal',
  'cyan',
  'sky',
  'blue',
  'indigo',
  'violet',
  'purple',
  'fuchsia',
  'pink',
  'rose',
];

/** 色をとるユーティリティの頭（text-sm・border-2 のような色でない値は、色の名前に当たらないので通る） */
const colorUtilities = [
  'bg',
  'text',
  'border',
  'border-x',
  'border-y',
  'border-s',
  'border-e',
  'border-t',
  'border-r',
  'border-b',
  'border-l',
  'divide',
  'outline',
  'ring',
  'ring-offset',
  'inset-ring',
  'shadow',
  'inset-shadow',
  'drop-shadow',
  'text-shadow',
  'decoration',
  'placeholder',
  'caret',
  'accent',
  'fill',
  'stroke',
  'from',
  'via',
  'to',
];

const DEFAULT_CALLEES = [
  'clsx',
  'cn',
  'cx',
  'classnames',
  'classNames',
  'twMerge',
  'twJoin',
  'cva',
  'tv',
];
const DEFAULT_ATTRIBUTES = ['className', 'class'];

const palettePattern = new RegExp(
  `^(?:${colorUtilities.join('|')})-(?:(?:${tailwindHues.join('|')})-\\d+|white|black)(?:/\\S+)?$`,
);
const colorLiteralPattern = /^(?:#[0-9a-f]{3,8}|(?:rgba?|hsla?|hwb|oklch|oklab|lab|lch|color)\()/i;

/** CSS の色の名前（transparent・currentcolor など、色を持たない名前は除く）。任意値に書いた bg-[red] などを見つける */
const cssNamedColors = new Set(
  (
    'aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown ' +
    'burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan ' +
    'darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange darkorchid ' +
    'darkred darksalmon darkseagreen darkslateblue darkslategray darkslategrey darkturquoise darkviolet ' +
    'deeppink deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro ' +
    'ghostwhite gold goldenrod gray green greenyellow grey honeydew hotpink indianred indigo ivory khaki ' +
    'lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow ' +
    'lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue lightslategray ' +
    'lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine ' +
    'mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen ' +
    'mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite navy oldlace ' +
    'olive olivedrab orange orangered orchid palegoldenrod palegreen paleturquoise palevioletred ' +
    'papayawhip peachpuff peru pink plum powderblue purple rebeccapurple red rosybrown royalblue ' +
    'saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue slateblue slategray slategrey ' +
    'snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white whitesmoke yellow ' +
    'yellowgreen'
  ).split(' '),
);

/** Tailwind 自身の色の CSS 変数（--color-gray-500 など）。theme-strict.css が消すので、任意値に書くと strict で黙って効かなくなる */
const tailwindColorVarPattern = new RegExp(
  `(?<![\\w-])--color-(?:(?:${tailwindHues.join('|')})-\\d+|white|black)(?![\\w-])`,
);

/**
 * 前置き（hover:・dark:・sm:・[&>*]: など）と、重要度の ! と、負の値の - を外したユーティリティを返す
 * @param {string} className
 */
function utilityOf(className) {
  let depth = 0;
  let start = 0;
  for (let i = 0; i < className.length; i++) {
    const ch = className[i];
    if (ch === '[' || ch === '(') depth++;
    else if (ch === ']' || ch === ')') depth--;
    else if (ch === ':' && depth === 0) start = i + 1;
  }
  return className
    .slice(start)
    .replace(/^!/, '')
    .replace(/!$/, '')
    .replace(/^-(?=[a-z])/, '');
}

/**
 * 1 つのクラス名を調べ、問題があれば messageId と data を返す
 * @param {string} className
 * @param {RegExp | null} primitivePattern
 * @returns {{ messageId: 'palette' | 'arbitrary' | 'primitive' | 'tailwindVar', data: Record<string, string> } | null}
 */
export function checkClassName(className, primitivePattern) {
  const utility = utilityOf(className);
  // 任意値: bg-[...]・bg-(...)・[color:...]
  const arbitrary =
    /^[a-z-]+-\[(.+)\](?:\/\S+)?$/.exec(utility) ??
    /^[a-z-]+-\((.+)\)(?:\/\S+)?$/.exec(utility) ??
    /^\[[a-z-]+:(.+)\]$/.exec(utility);
  if (arbitrary) {
    const value = arbitrary[1] ?? '';
    if (primitivePattern) {
      primitivePattern.lastIndex = 0;
      const primitive = primitivePattern.exec(value);
      if (primitive) return { messageId: 'primitive', data: { className, name: primitive[0] } };
    }
    const tailwindVar = tailwindColorVarPattern.exec(value);
    if (tailwindVar) return { messageId: 'tailwindVar', data: { className, name: tailwindVar[0] } };
    const bare = value.replace(/^color:/, '');
    if (colorLiteralPattern.test(bare) || cssNamedColors.has(bare.toLowerCase())) {
      return { messageId: 'arbitrary', data: { className } };
    }
    return null;
  }
  if (palettePattern.test(utility)) return { messageId: 'palette', data: { className } };
  return null;
}

/** @type {import('eslint').Rule.RuleModule} */
const noRawColorClass = {
  meta: {
    type: 'problem',
    docs: {
      description:
        'クラス名に、kumiko のトークンを通らない色（Tailwind の既定の色・任意値の色・primitive）を書かない',
      url: 'https://github.com/nagashima-toru/kumiko/blob/main/packages/lint-config/README.md',
    },
    schema: [
      {
        type: 'object',
        properties: {
          primitiveNames: { type: 'array', items: { type: 'string' } },
          callees: { type: 'array', items: { type: 'string' } },
          attributes: { type: 'array', items: { type: 'string' } },
        },
        additionalProperties: false,
      },
    ],
    messages: {
      palette:
        'Tailwind の既定の色 {{className}} は使えません。kumiko の semantic（docs/adopting.md の移行表）かアプリ独自の色（--color-app-*）を使ってください',
      tailwindVar:
        'Tailwind の色の CSS 変数 {{name}} は使えません（{{className}}。theme-strict.css で消えます）。kumiko の semantic かアプリ独自の色（--color-app-*）を使ってください',
      arbitrary:
        '任意値の色 {{className}} は使えません。kumiko の semantic かアプリ独自の色（--color-app-*）を使ってください',
      primitive:
        'primitive の CSS 変数 {{name}} は直接使えません（{{className}}）。semantic のトークンを使ってください',
    },
  },
  create(context) {
    /** @type {{ primitiveNames?: string[], callees?: string[], attributes?: string[] }} */
    const options = context.options[0] ?? {};
    const primitivePattern = options.primitiveNames?.length
      ? primitiveVarPattern(options.primitiveNames)
      : null;
    const callees = new Set([...DEFAULT_CALLEES, ...(options.callees ?? [])]);
    const attributes = new Set([...DEFAULT_ATTRIBUTES, ...(options.attributes ?? [])]);

    /**
     * @param {import('estree').Node} node
     * @param {string} text
     */
    const checkText = (node, text) => {
      for (const className of text.split(/\s+/)) {
        if (!className) continue;
        const problem = checkClassName(className, primitivePattern);
        if (problem) context.report({ node, ...problem });
      }
    };

    /**
     * 式の中から、クラス名になる文字列を集めて調べる。関数の呼び出しは CallExpression の側で調べるので、ここでは入らない
     * @param {any} node
     */
    const visit = (node) => {
      if (!node) return;
      switch (node.type) {
        case 'Literal':
          if (typeof node.value === 'string') checkText(node, node.value);
          return;
        case 'TemplateLiteral':
          for (const quasi of node.quasis) checkText(quasi, quasi.value.cooked ?? quasi.value.raw);
          for (const expression of node.expressions) visit(expression);
          return;
        case 'ConditionalExpression':
          visit(node.consequent);
          visit(node.alternate);
          return;
        case 'LogicalExpression':
          visit(node.left);
          visit(node.right);
          return;
        case 'ArrayExpression':
          for (const element of node.elements) visit(element);
          return;
        case 'ObjectExpression':
          for (const property of node.properties) {
            if (property.type !== 'Property') continue;
            if (property.computed) visit(property.key);
            else if (property.key.type === 'Literal') visit(property.key);
            // cva・tv の variants などの値にも、クラス名を書く
            visit(property.value);
          }
          return;
        case 'JSXExpressionContainer':
        case 'TSAsExpression':
        case 'TSSatisfiesExpression':
        case 'TSNonNullExpression':
          visit(node.expression);
          return;
        default:
          return;
      }
    };

    return {
      /** @param {any} node */
      JSXAttribute(node) {
        if (node.name.type !== 'JSXIdentifier' || !attributes.has(node.name.name)) return;
        visit(node.value);
      },
      /** @param {any} node */
      CallExpression(node) {
        if (node.callee.type !== 'Identifier' || !callees.has(node.callee.name)) return;
        for (const argument of node.arguments) visit(argument);
      },
    };
  },
};

export default {
  meta: { name: '@kumiko-ds/lint-config/eslint-plugin' },
  rules: { 'no-raw-color-class': noRawColorClass },
};
