import fs from 'node:fs';
import path from 'node:path';
import { DOMAIN_NAMESPACES } from '../src/i18n/namespaces';
import { loadUsageIssues } from './i18n-usage';

const SRC_DIR = path.resolve(__dirname, '../src');
const LOCALES_DIR = path.join(SRC_DIR, 'locales');
const VI_DIR = path.join(LOCALES_DIR, 'vi');
const EN_DIR = path.join(LOCALES_DIR, 'en');

interface Issue {
  file: string;
  keyPath: string;
  type: 'missing_in_en' | 'missing_in_vi' | 'empty_value';
}

function getJsonFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter((f) => f.endsWith('.json'));
}

function collectKeys(
  obj: unknown,
  prefix = ''
): { keys: Map<string, unknown>; emptyKeys: string[] } {
  const keys = new Map<string, unknown>();
  const emptyKeys: string[] = [];

  function traverse(current: unknown, path: string) {
    if (current === null || current === undefined) {
      emptyKeys.push(path);
      return;
    }

    if (typeof current === 'object' && !Array.isArray(current)) {
      for (const [k, v] of Object.entries(current as Record<string, unknown>)) {
        const nextPath = path ? `${path}.${k}` : k;
        traverse(v, nextPath);
      }
    } else {
      keys.set(path, current);
      if (typeof current === 'string' && current.trim() === '') {
        emptyKeys.push(path);
      }
    }
  }

  traverse(obj, prefix);
  return { keys, emptyKeys };
}

function checkParity(): boolean {
  console.log('\n🌐 [i18n Parity & Key Consistency Check]');
  console.log('---------------------------------------------------------');

  const viFiles = getJsonFiles(VI_DIR);
  const enFiles = getJsonFiles(EN_DIR);

  const allFiles = Array.from(new Set([...viFiles, ...enFiles])).sort();
  const issues: Issue[] = [];
  let totalKeysChecked = 0;

  for (const file of allFiles) {
    const viPath = path.join(VI_DIR, file);
    const enPath = path.join(EN_DIR, file);

    const hasVi = fs.existsSync(viPath);
    const hasEn = fs.existsSync(enPath);

    if (!hasVi) {
      console.error(`❌ [Missing File] ${file} exists in en/ but is missing in vi/`);
      issues.push({ file, keyPath: '(file)', type: 'missing_in_vi' });
      continue;
    }

    if (!hasEn) {
      console.error(`❌ [Missing File] ${file} exists in vi/ but is missing in en/`);
      issues.push({ file, keyPath: '(file)', type: 'missing_in_en' });
      continue;
    }

    let viContent: Record<string, unknown>;
    let enContent: Record<string, unknown>;

    try {
      viContent = JSON.parse(fs.readFileSync(viPath, 'utf8'));
    } catch (e) {
      console.error(`❌ [Syntax Error] Failed to parse JSON in ${viPath}:`, e);
      issues.push({ file, keyPath: '(syntax)', type: 'missing_in_vi' });
      continue;
    }

    try {
      enContent = JSON.parse(fs.readFileSync(enPath, 'utf8'));
    } catch (e) {
      console.error(`❌ [Syntax Error] Failed to parse JSON in ${enPath}:`, e);
      issues.push({ file, keyPath: '(syntax)', type: 'missing_in_en' });
      continue;
    }

    const { keys: viKeys, emptyKeys: viEmpty } = collectKeys(viContent);
    const { keys: enKeys, emptyKeys: enEmpty } = collectKeys(enContent);

    totalKeysChecked += viKeys.size;

    // 1. Check for keys in VI but missing in EN
    for (const [key] of viKeys) {
      if (!enKeys.has(key)) {
        issues.push({ file, keyPath: key, type: 'missing_in_en' });
      }
    }

    // 2. Check for keys in EN but missing in VI
    for (const [key] of enKeys) {
      if (!viKeys.has(key)) {
        issues.push({ file, keyPath: key, type: 'missing_in_vi' });
      }
    }

    // 3. Check for empty values
    for (const key of viEmpty) {
      issues.push({ file: `vi/${file}`, keyPath: key, type: 'empty_value' });
    }
    for (const key of enEmpty) {
      issues.push({ file: `en/${file}`, keyPath: key, type: 'empty_value' });
    }
  }

  console.log(`Checked ${allFiles.length} domain namespace files (${totalKeysChecked} total keys).`);

  if (issues.length === 0) {
    console.log('✅ 100% key parity between English and Vietnamese!');
    console.log('✨ All namespace dictionaries are fully aligned.\n');
    return true;
  }

  console.error(`\n⚠️  Found ${issues.length} i18n issue(s):\n`);

  for (const issue of issues) {
    if (issue.type === 'missing_in_en') {
      console.error(`  - [Missing in EN] ${issue.file} -> key "${issue.keyPath}"`);
    } else if (issue.type === 'missing_in_vi') {
      console.error(`  - [Missing in VI] ${issue.file} -> key "${issue.keyPath}"`);
    } else if (issue.type === 'empty_value') {
      console.error(`  - [Empty Value]  ${issue.file} -> key "${issue.keyPath}"`);
    }
  }

  console.error('\nPlease ensure all translation keys are mirrored across locales.\n');
  return false;
}

/** A namespace or key used in code must exist in the files the app loads. */
function checkUsage(): boolean {
  const { issues, checkedCalls, skippedCalls } = loadUsageIssues(
    SRC_DIR,
    VI_DIR,
    DOMAIN_NAMESPACES
  );
  console.log(
    `Checked ${checkedCalls} translation calls in code (${skippedCalls} with a computed key skipped).`
  );
  for (const issue of issues) console.error(`  - [Not in locales] ${issue}`);
  if (issues.length === 0) console.log('✅ Every key used in code exists.\n');
  return issues.length === 0;
}

const results = [checkParity(), checkUsage()];
process.exit(results.every(Boolean) ? 0 : 1);
