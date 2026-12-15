const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
require.extensions['.ts'] = (mod, filename) => mod._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {compilerOptions: {module: ts.ModuleKind.CommonJS}}).outputText, filename);
const { groupTodayWork } = require('../lib/today-work.ts');
test('today groups overdue, today and missing action separately without mixing future requests', () => {
  const input = [
    {id: 1, next_action: 'Gọi', next_action_date: '2026-12-13'},
    {id: 2, next_action: 'Gọi', next_action_date: '2026-12-14'},
    {id: 3, next_action: 'Gọi', next_action_date: '2026-12-15'},
    {id: 4, next_action: '', next_action_date: null},
    {id: 5, next_action: 'Chờ', next_action_date: null},
    {id: 6, next_action: '', next_action_date: '2026-12-10'},
  ];
  const groups = groupTodayWork(input, '2026-12-14');
  assert.deepEqual(groups.overdue.map(x => x.id), [6, 1]);
  assert.deepEqual(groups.due.map(x => x.id), [2]);
  assert.deepEqual(groups.unscheduled.map(x => x.id), [4, 5]);
});
