import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { reviewCommit } from './history.mjs';
import { Linter } from 'eslint';

const root = new URL('../', import.meta.url);
const read = file => readFileSync(new URL(file, root), 'utf8');
const linter = new Linter();
const rules = {
  'no-unused-vars': ['error', {args: 'none', caughtErrors: 'none', ignoreRestSiblings: true}],
  'no-unreachable': 'error',
  'no-dupe-keys': 'error',
  'no-dupe-args': 'error',
  'no-fallthrough': 'error',
  'no-dupe-else-if': 'error',
  'no-constant-binary-expression': 'error',
  'no-redeclare': 'error',
  'no-unexpected-multiline': 'error'
};

function check(file, body) {
  const local = {...rules};
  if (file === 'c5-locale.js') {
    // All translations belong in the same object so duplicate keys are checked together.
    local['no-restricted-syntax'] = ['error',
      "CallExpression[callee.property.name='assign'][arguments.0.name='words']",
      "AssignmentExpression[left.object.name='words']"];
  }
  return linter.verify(body, {
    languageOptions: {ecmaVersion: 2025, sourceType: file.endsWith('.mjs') ? 'module' : 'script'},
    rules: local
  });
}

// Verify the gate itself, including additions outside the original dictionary.
for (const [file, text, rule] of [
  ['fixture.mjs', 'import {unused} from "./a.js"', 'no-unused-vars'],
  ['c5-locale.js', 'const words={x:"one",x:"two"};use(words)', 'no-dupe-keys'],
  ['c5-locale.js', 'Object.assign(words,{x:"two"})', 'no-restricted-syntax'],
  ['c5-locale.js', 'words.x="two"', 'no-restricted-syntax']
]) assert.ok(check(file, text).some(item => item.ruleId === rule), rule);

const scripts = readdirSync(root).filter(name => /\.m?js$/.test(name));
const sources = scripts.map(name => [name, read(name)]);
const embedded = [...read('c5-panel.html').matchAll(/<script>([\s\S]*?)<\/script>/gi)];
assert.equal(embedded.length, 1, 'Check telemetry extraction in c5-web.mjs');
sources.push(['c5-panel.html', embedded[0][1]], ...readdirSync(new URL('quality/', root)).filter(f => f.endsWith('.mjs')).map(f => ['quality/' + f, read('quality/' + f)]));
let failures = 0;
for (const [name, src] of sources) {
  for (const result of check(name, src)) {
    console.error(name, result.line, result.column, result.ruleId, result.message);
    failures++;
  }
}
console.log('Quality checks', sources.length, 'sources,', failures, 'errors');
if (failures) process.exitCode = 1;

const relay = ['42+sample', 'users.noreply.github.com'].join('@');
const bot = 'author dependabot[bot] <49699333+dependabot[bot]'+'@'+'users.noreply.github.com> 123 +0000';
const signature = 'Signed-off-by: dependabot[bot] <' + ['support','github.com'].join('@') + '>';
const trailer = bot + '\n\nUpdate\n\n' + signature;
assert.equal(reviewCommit(trailer).includes(signature),false);
assert.ok(reviewCommit(trailer+'\nMore text').includes(signature));
assert.ok(reviewCommit(trailer.replace('49699333','42')).includes(signature));
assert.ok(reviewCommit(trailer.replace('support','other')).includes('other@'));
const other = ['sample', 'invalid.local'].join('@');
for (const kind of ['author', 'committer']) {
  const identity = address => kind + ' Example <' + address + '> 123 +0100';
  const commit = address => identity(address) + '\n\n' + identity(address);
  assert.equal(reviewCommit(commit(relay)), identity('relay') + '\n\n' + identity(relay));
  assert.equal(reviewCommit(commit(other)), commit(other));
  assert.equal(reviewCommit(commit(relay + '.invalid')), commit(relay + '.invalid'));
}
