// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file stylex-spec.mjs
 * @output extractStylexStyles —— 从官方 TSX/TS 源码的 `stylex.create({...})`
 *         即时提取样式声明集合（parity-css 的 fallback 数据源）。
 * @position 当 `docs/specs/css/<Name>.json` 尚未生成时（gen:specs 未落地），
 *           parity-css 用它在 Node 侧直接读官方源码，保证工具链可立即工作。
 *
 * 提取范围：
 * - `stylex.create({ key: {cssProp: value, ':nested' > '*': {...}} })` 静态样式；
 * - `stylex.create({ key: (param) => ({cssProp: param}) })` 动态样式（值记为 unresolved，
 *   parity-css 会把它与 Vue 的 `var(--astryx-*)` 对照为 ADR-4 的已知 ⚠️）；
 * - 条件值对象（`{default: 'red', ':hover': 'blue'}`）按多值展开；
 * - 嵌套选择器 / `@media` / `@container` / `@supports` 递归展开。
 *
 * 局限（在 README 与 parity 报告登记）：
 * - 令牌表达式（`spacing[4]`、`color.text`）无法在源码层求值 → unresolved；
 * - `stylex.keyframes` / `@property` 不提取（动画/自定义属性由 parity 文档人工核对）；
 * - 通过 `stylex.create` 之外的方式（导入的共享 .stylex.ts 文件）定义的样式
 *   需要 parity-css 把所有官方样式源文件都传进来（它已递归读取组件目录）。
 */

import ts from 'typescript';

import {normalizePropertyName, UNITLESS_PROPERTIES} from './normalize.mjs';

/** 嵌套选择器/at-rule key：`:hover`、`& > *`、`::before`、`@media …`、`> :is(img)`。 */
function isNestedSelectorKey(key) {
  return /^[:&@>+~]/.test(key) || /[>+~]/.test(key);
}

function getPropertyName(nameNode, sourceFile) {
  if (!nameNode) return null;
  if (ts.isIdentifier(nameNode)) return nameNode.text;
  if (ts.isStringLiteral(nameNode) || ts.isNoSubstitutionTemplateLiteral(nameNode)) {
    return nameNode.text;
  }
  if (ts.isNumericLiteral(nameNode)) return nameNode.text;
  if (ts.isComputedPropertyName(nameNode)) return null;
  return nameNode.getText(sourceFile);
}

function unwrapParentheses(node) {
  let current = node;
  while (current && ts.isParenthesizedExpression(current)) current = current.expression;
  return current;
}

function numberToCss(prop, num) {
  if (num === 0) return '0';
  if (prop.startsWith('--')) return String(num);
  if (UNITLESS_PROPERTIES.has(normalizePropertyName(prop))) return String(num);
  return `${num}px`;
}

/**
 * 求值一个声明值表达式。
 * @returns {{value: string | null, unresolved: boolean, expression: string}}
 */
function evaluateValue(expression, prop, sourceFile) {
  const node = unwrapParentheses(expression);
  if (!node) return {value: null, unresolved: true, expression: ''};

  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
    return {value: node.text, unresolved: false, expression: ''};
  }
  if (ts.isNumericLiteral(node)) {
    return {value: numberToCss(prop, Number(node.text)), unresolved: false, expression: ''};
  }
  if (
    ts.isPrefixUnaryExpression(node) &&
    node.operator === ts.SyntaxKind.MinusToken &&
    ts.isNumericLiteral(node.operand)
  ) {
    return {
      value: numberToCss(prop, -Number(node.operand.text)),
      unresolved: false,
      expression: '',
    };
  }
  if (ts.isTemplateExpression(node)) {
    return {value: null, unresolved: true, expression: node.getText(sourceFile)};
  }
  // 令牌/变量/函数调用/pseudo 值（如 'var(...)' 已在 StringLiteral 分支）
  return {value: null, unresolved: true, expression: node.getText(sourceFile).trim()};
}

/**
 * 收集一个 style key 对象内部的所有声明。
 * @param {ts.ObjectLiteralExpression} objectLiteral
 * @param {string[]} path
 * @param {object[]} out
 * @param {boolean} fromDynamic
 * @param {ts.SourceFile} sourceFile
 */
function collectDeclarations(objectLiteral, path, out, fromDynamic, sourceFile) {
  for (const property of objectLiteral.properties) {
    if (!ts.isPropertyAssignment(property)) continue;
    const key = getPropertyName(property.name, sourceFile);
    if (key === null) continue;
    const initializer = property.initializer;
    const nextPath = [...path, key];

    // 嵌套选择器 / at-rule：递归展开
    if (isNestedSelectorKey(key)) {
      const nested = unwrapParentheses(initializer);
      if (nested && ts.isObjectLiteralExpression(nested)) {
        collectDeclarations(nested, nextPath, out, fromDynamic, sourceFile);
      }
      continue;
    }

    // 条件值对象：{default: value, ':hover': value, '@media …': value}
    if (ts.isObjectLiteralExpression(unwrapParentheses(initializer))) {
      const conditional = unwrapParentheses(initializer);
      for (const entry of conditional.properties) {
        if (!ts.isPropertyAssignment(entry)) continue;
        const conditionKey = getPropertyName(entry.name, sourceFile);
        if (conditionKey === null) continue;
        const result = evaluateValue(entry.initializer, key, sourceFile);
        out.push({
          prop: key,
          path: conditionKey === 'default' ? path.join(' > ') : [...path, conditionKey].join(' > '),
          value: result.value,
          unresolved: result.unresolved,
          expression: result.expression,
          fromDynamic,
        });
      }
      continue;
    }

    const result = evaluateValue(initializer, key, sourceFile);
    out.push({
      prop: key,
      path: path.join(' > '),
      value: result.value,
      unresolved: result.unresolved,
      expression: result.expression,
      fromDynamic,
    });
  }
}

function findReturnedObject(fn, sourceFile) {
  const body = unwrapParentheses(fn.body);
  if (!body) return null;
  if (ts.isObjectLiteralExpression(body)) return body;
  if (!ts.isBlock(body)) return null;
  for (const statement of body.statements) {
    if (ts.isReturnStatement(statement) && statement.expression) {
      const returned = unwrapParentheses(statement.expression);
      if (returned && ts.isObjectLiteralExpression(returned)) return returned;
    }
  }
  return null;
}

function isStylexCreate(callExpression, sourceFile) {
  const callee = callExpression.expression;
  return (
    ts.isPropertyAccessExpression(callee) &&
    callee.name.text === 'create' &&
    /(^|\.)stylex$/.test(callee.expression.getText(sourceFile))
  );
}

/**
 * 从一个源码文件中提取所有 `stylex.create` 样式组。
 * @param {string} sourceText
 * @param {string} fileName
 * @returns {{groups: object[], warnings: string[]}}
 */
export function extractStylexStyles(sourceText, fileName) {
  const sourceFile = ts.createSourceFile(
    fileName,
    sourceText,
    ts.ScriptTarget.ES2022,
    true,
    ts.ScriptKind.TSX,
  );
  const groups = [];
  const warnings = [];

  const visit = node => {
    if (
      ts.isVariableDeclaration(node) &&
      node.initializer &&
      ts.isCallExpression(node.initializer) &&
      isStylexCreate(node.initializer, sourceFile)
    ) {
      const styleVar =
        ts.isIdentifier(node.name) ? node.name.text : node.name.getText(sourceFile).trim();
      const call = node.initializer;
      const argument = call.arguments[0];
      const objectLiteral = argument ? unwrapParentheses(argument) : null;
      if (!objectLiteral || !ts.isObjectLiteralExpression(objectLiteral)) {
        warnings.push(`${fileName}: ${styleVar} 的 stylex.create 参数不是对象字面量，已跳过`);
        ts.forEachChild(node, visit);
        return;
      }
      const group = {styleVar, keys: [], sourceFile: fileName};
      for (const property of objectLiteral.properties) {
        if (!ts.isPropertyAssignment(property)) continue;
        const keyName = getPropertyName(property.name, sourceFile);
        if (keyName === null) {
          warnings.push(`${fileName}: ${styleVar} 存在无法解析的 style key，已跳过`);
          continue;
        }
        const initializer = unwrapParentheses(property.initializer);
        if (!initializer) continue;

        if (ts.isObjectLiteralExpression(initializer)) {
          const declarations = [];
          collectDeclarations(initializer, [], declarations, false, sourceFile);
          group.keys.push({key: keyName, dynamic: false, declarations});
          continue;
        }
        if (ts.isArrowFunction(initializer) || ts.isFunctionExpression(initializer)) {
          const returned = findReturnedObject(initializer, sourceFile);
          if (!returned) {
            warnings.push(`${fileName}: 动态 style ${keyName} 未找到返回的对象字面量，已跳过`);
            continue;
          }
          const declarations = [];
          collectDeclarations(returned, [], declarations, true, sourceFile);
          group.keys.push({key: keyName, dynamic: true, declarations});
          continue;
        }
        warnings.push(`${fileName}: style ${keyName} 的值类型未识别，已跳过`);
      }
      if (group.keys.length > 0) groups.push(group);
      ts.forEachChild(node, visit);
      return;
    }
    ts.forEachChild(node, visit);
  };

  visit(sourceFile);
  return {groups, warnings};
}
