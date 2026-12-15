const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
require.extensions['.ts'] = (mod, filename) => mod._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: {module: ts.ModuleKind.CommonJS} }).outputText, filename);
const { buildCompanyJourney } = require('../lib/company-journey.ts');

test('các cơ hội cùng dịch vụ vẫn riêng biệt; hồ sơ khác không quyết định giai đoạn', () => {
  const data = {opportunities: [
    {id: 1, pipeline_key: 'FDA', stage_name: 'Tư vấn', updated_at: '2026-01-01'},
    {id: 2, pipeline_key: 'FDA', stage_name: 'Đã chốt', updated_at: '2026-02-01'},
    {id: 3, pipeline_key: 'GACC', stage_name: 'Mới', updated_at: '2026-01-01'},
  ], quotes: [{id: 4, template_key: 'FDA', status: 'accepted'}], certificates: [{id: 5, standard: 'FDA', status: 'published'}]};
  const fda = buildCompanyJourney('FDA', data);
  assert.deepEqual(fda.opportunities.map(o => [o.id, o.stage_name]), [[2, 'Đã chốt'], [1, 'Tư vấn']]);
  assert.equal(fda.quotes.length, 1);
  assert.equal(fda.certificates.length, 1);
  assert.deepEqual(buildCompanyJourney('GACC', data).opportunities.map(o => o.id), [3]);
  assert.equal(buildCompanyJourney('GACC', data).quotes.length, 0);
  assert.equal(data.opportunities[0].id, 1); // no mutation
});
