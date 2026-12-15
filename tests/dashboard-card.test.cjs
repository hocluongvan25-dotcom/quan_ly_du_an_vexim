const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

test('dashboard keeps the business records table without the flexible rules card', () => {
  const page = fs.readFileSync('app/dashboard/page.tsx', 'utf8');
  assert.match(page, /dashboard\.needsAttention/);
  assert.match(page, /sort\(\(a, b\) => remainingDays\(a.expires_at\) - remainingDays\(b.expires_at\)\)/);
  assert.match(page, /slice\(0, 8\)/);
  assert.doesNotMatch(page, /dashboard\.flexibleRules/);
  assert.doesNotMatch(page, /validityStats/);
});
