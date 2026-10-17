const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

const source = fs.readFileSync(path.join(__dirname, '../src/lib/site-origin.ts'), 'utf8');
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } });
const exportsObject = {};
vm.runInNewContext(compiled.outputText, { exports: exportsObject, URL });
const { normalizeSiteOrigin, resolveSiteOrigin } = exportsObject;

test('configured canonical origin wins and strips path, query and slash', () => {
  assert.equal(resolveSiteOrigin('https://example.org/some/path?q=1', 'internal:3000', 'http'), 'https://example.org');
});
test('derives HTTPS origin for the deployed domain', () => {
  assert.equal(resolveSiteOrigin(undefined, 'www.example.org', null), 'https://www.example.org');
});
test('preserves local development port and HTTP', () => {
  assert.equal(resolveSiteOrigin(undefined, 'localhost:3000', null), 'http://localhost:3000');
  assert.equal(resolveSiteOrigin(undefined, '[::1]:4000', null), 'http://[::1]:4000');
});
test('uses an explicitly supplied proxy protocol', () => {
  assert.equal(resolveSiteOrigin(undefined, 'example.org:8080', 'http'), 'http://example.org:8080');
});
test('rejects credentials and non-HTTP canonical URLs', () => {
  for (const value of ['javascript:alert(1)', 'ftp://example.org', 'https://user:pass@example.org']) assert.equal(normalizeSiteOrigin(value), null);
});
test('rejects malformed hosts, paths and userinfo', () => {
  for (const host of ['example.org/path', 'user@example.org', 'example.org,evil.org', 'example.org\r\nX: value']) {
    assert.equal(resolveSiteOrigin(undefined, host, null), 'http://localhost:3000');
  }
});
test('falls back to request domain when configured URL is malformed', () => {
  assert.equal(resolveSiteOrigin('not-a-url', 'example.org', null), 'https://example.org');
});
