import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

const TRANSLATOR_HOOKS: ReadonlySet<string> = new Set(['useTranslations', 'getTranslations']);
const TRANSLATOR_METHODS: ReadonlySet<string> = new Set(['rich', 'markup', 'raw', 'has']);
const TRANSLATOR_NAME = /^t([A-Z]\w*)?$/;
const SOURCE_FILE = /(?<!\.d)\.tsx?$/;

type Messages = Record<string, unknown>;

export interface UsageResult {
  issues: string[];
  checkedCalls: number;
  skippedCalls: number;
}

interface Binding {
  name: string;
  scope: ts.Node;
  // Null when the namespace is computed
  namespaces: string[] | null;
}

function flatten(messages: Messages, prefix = '', out = new Set<string>()): Set<string> {
  for (const [key, value] of Object.entries(messages)) {
    const full = prefix ? `${prefix}.${key}` : key;
    out.add(full);
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      flatten(value as Messages, full, out);
    }
  }
  return out;
}

const escapeRegex = (text: string) => text.replaceAll(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`);

/** The key patterns an expression can give; null when it cannot be told from this file. */
function patternsOf(node: ts.Expression, constants: ReadonlyMap<string, string>): string[] | null {
  if (ts.isStringLiteralLike(node)) return [escapeRegex(node.text)];
  if (ts.isParenthesizedExpression(node) || ts.isAsExpression(node)) {
    return patternsOf(node.expression, constants);
  }
  if (ts.isIdentifier(node)) {
    const value = constants.get(node.text);
    return value === undefined ? null : [escapeRegex(value)];
  }
  if (ts.isConditionalExpression(node)) {
    const whenTrue = patternsOf(node.whenTrue, constants);
    const whenFalse = patternsOf(node.whenFalse, constants);
    return whenTrue && whenFalse ? [...whenTrue, ...whenFalse] : null;
  }
  if (ts.isTemplateExpression(node)) {
    const tail = node.templateSpans.map((span) => `.+${escapeRegex(span.literal.text)}`).join('');
    return [escapeRegex(node.head.text) + tail];
  }
  return null;
}

function collectConstants(source: ts.SourceFile): Map<string, string> {
  const constants = new Map<string, string>();
  for (const statement of source.statements) {
    if (!ts.isVariableStatement(statement)) continue;
    for (const { name, initializer } of statement.declarationList.declarations) {
      const value = initializer && ts.isAsExpression(initializer) ? initializer.expression : initializer;
      if (ts.isIdentifier(name) && value && ts.isStringLiteralLike(value)) {
        constants.set(name.text, value.text);
      }
    }
  }
  return constants;
}

function hookCallOf(node: ts.Expression | undefined): ts.CallExpression | null {
  const call = node && ts.isAwaitExpression(node) ? node.expression : node;
  const isHook =
    call &&
    ts.isCallExpression(call) &&
    ts.isIdentifier(call.expression) &&
    TRANSLATOR_HOOKS.has(call.expression.text);
  return isHook ? call : null;
}

function namespaceArgument(call: ts.CallExpression): ts.Expression | undefined {
  const [argument] = call.arguments;
  if (!argument || !ts.isObjectLiteralExpression(argument)) return argument;
  const property = argument.properties.find(
    (item): item is ts.PropertyAssignment =>
      ts.isPropertyAssignment(item) && item.name.getText() === 'namespace'
  );
  return property?.initializer;
}

function enclosingScope(node: ts.Node): ts.Node {
  let current = node.parent;
  while (current && !ts.isBlock(current) && !ts.isSourceFile(current)) current = current.parent;
  return current;
}

function parameterShadows(node: ts.Node, name: string, scope: ts.Node): boolean {
  for (let current = node.parent; current && current !== scope; current = current.parent) {
    if (
      ts.isFunctionLike(current) &&
      current.parameters.some((parameter) => parameter.name.getText() === name)
    ) {
      return true;
    }
  }
  return false;
}

function findBinding(call: ts.Node, name: string, bindings: Binding[]): Binding | undefined {
  for (let current: ts.Node | undefined = call; current; current = current.parent) {
    const found = bindings.find((item) => item.scope === current && item.name === name);
    if (found) return parameterShadows(call, name, found.scope) ? undefined : found;
  }
  return undefined;
}

function translatorOf(call: ts.CallExpression): string | null {
  const callee = call.expression;
  if (ts.isIdentifier(callee)) return callee.text;
  const isMethod =
    ts.isPropertyAccessExpression(callee) &&
    ts.isIdentifier(callee.expression) &&
    TRANSLATOR_METHODS.has(callee.name.text);
  return isMethod ? (callee.expression as ts.Identifier).text : null;
}

/** Checks one source text against the merged messages. */
export function checkSource(file: string, text: string, messages: Messages): UsageResult {
  const keys = flatten(messages);
  const allKeys = [...keys];
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const constants = collectConstants(source);
  const bindings: Binding[] = [];
  const calls: ts.CallExpression[] = [];
  const result: UsageResult = { issues: [], checkedCalls: 0, skippedCalls: 0 };
  const report = (node: ts.Node, message: string) => {
    const line = source.getLineAndCharacterOfPosition(node.getStart()).line + 1;
    result.issues.push(`${file}:${line} ${message}`);
  };

  const visit = (node: ts.Node): void => {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name)) {
      const hook = hookCallOf(node.initializer);
      if (hook) {
        const argument = namespaceArgument(hook);
        const namespaces = argument ? patternsOf(argument, constants) : [''];
        bindings.push({ name: node.name.text, scope: enclosingScope(node), namespaces });
        for (const namespace of namespaces ?? []) {
          const pattern = new RegExp(`^${namespace}$`);
          if (namespace && !allKeys.some((key) => pattern.test(key))) {
            report(hook, `namespace "${argument?.getText()}"`);
          }
        }
      }
    }
    if (ts.isCallExpression(node)) calls.push(node);
    ts.forEachChild(node, visit);
  };
  visit(source);

  const fileNamespaces = bindings.flatMap((binding) => binding.namespaces ?? []);
  for (const call of calls) {
    const name = translatorOf(call);
    const [argument] = call.arguments;
    if (!name || !argument) continue;
    const binding = findBinding(call, name, bindings);
    if (!binding && !TRANSLATOR_NAME.test(name)) continue;
    const patterns = patternsOf(argument, constants);
    if (!patterns || binding?.namespaces === null) {
      result.skippedCalls += 1;
      continue;
    }
    result.checkedCalls += 1;
    // A translator passed in as a parameter may belong to any namespace of the file, or of the app
    const known = binding?.namespaces ?? (fileNamespaces.length > 0 ? fileNamespaces : ['.+']);
    for (const pattern of patterns) {
      const candidates = known.map(
        (namespace) => new RegExp(`^${namespace ? String.raw`${namespace}\.` : ''}${pattern}$`)
      );
      // Every namespace of a bound translator must have the key, e.g. t(cond ? 'a' : 'b')
      const matches = (candidate: RegExp) => allKeys.some((key) => candidate.test(key));
      const found = binding ? candidates.every(matches) : candidates.some(matches);
      if (!found) report(call, `key ${argument.getText()} in "${known.join('" / "').replaceAll('\\', '')}"`);
    }
  }
  return result;
}

export function loadMessages(localeDir: string, namespaces: readonly string[]): Messages {
  return Object.assign(
    {},
    ...namespaces.map((name) =>
      JSON.parse(fs.readFileSync(path.join(localeDir, `${name}.json`), 'utf8'))
    )
  );
}

export function loadUsageIssues(
  srcDir: string,
  localeDir: string,
  namespaces: readonly string[]
): UsageResult {
  const messages = loadMessages(localeDir, namespaces);
  const total: UsageResult = { issues: [], checkedCalls: 0, skippedCalls: 0 };
  for (const file of fs.readdirSync(localeDir)) {
    const name = path.basename(file, '.json');
    if (file.endsWith('.json') && !namespaces.includes(name)) {
      total.issues.push(`${file} is not listed in DOMAIN_NAMESPACES, so the app never loads it`);
    }
  }
  for (const entry of fs.readdirSync(srcDir, { recursive: true, encoding: 'utf8' })) {
    if (!SOURCE_FILE.test(entry)) continue;
    const text = fs.readFileSync(path.join(srcDir, entry), 'utf8');
    if (!text.includes('ranslat')) continue;
    const { issues, checkedCalls, skippedCalls } = checkSource(entry, text, messages);
    total.issues.push(...issues);
    total.checkedCalls += checkedCalls;
    total.skippedCalls += skippedCalls;
  }
  return total;
}
