const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const root = path.resolve(__dirname, '..');
const resolve = Module._resolveFilename;
Module._resolveFilename = function (name, ...args) { return resolve.call(this, name.startsWith('@/') ? path.join(root, name.slice(2)) : name, ...args); };
const load = Module._load;
Module._load = function (name, ...args) {
  if (name === 'next/link') return {__esModule:true, default: ({href, children, ...props}) => React.createElement('a', {...props, href: String(href)}, children)};
  return load.call(this, name, ...args);
};
for (const ext of ['.ts', '.tsx']) require.extensions[ext] = (mod, filename) => mod._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } }).outputText, filename);
const RequestJourney = require('../components/journey/RequestJourney.tsx').default;
const opp = {id: 12, pipeline_key:'FDA', company_name:'Khách A', stage_name:'Đã tư vấn', next_action:'Gửi báo giá', next_action_date:'2026-12-20', owner_name:'Lan', is_lost:false};

test('per-request screen has six ordered steps without claiming payment or delivery', () => {
  const html = renderToStaticMarkup(React.createElement(RequestJourney, {opp, canEdit:true, isAdmin:false}));
  const titles = ['Tiếp nhận &amp; tư vấn', 'Báo giá', 'Thanh toán', 'Hồ sơ thực hiện', 'Duyệt &amp; bàn giao', 'Duy trì &amp; quay lại'];
  const offsets = titles.map(t => html.indexOf(t));
  assert.ok(offsets.every(x => x >= 0));
  assert.deepEqual(offsets, [...offsets].sort((a,b) => a-b));
  assert.match(html, /Chưa liên kết thanh toán với yêu cầu/);
  assert.match(html, /Chưa có bước xác nhận bàn giao riêng/);
  assert.match(html, /opportunity=12/);
  assert.doesNotMatch(html, /href="\/dashboard\/ke-toan/);
});

test('readonly access does not offer editing or new quote', () => {
  const html = renderToStaticMarkup(React.createElement(RequestJourney, {opp, canEdit:false, isAdmin:false}));
  assert.doesNotMatch(html, /Tạo báo giá cho yêu cầu/);
  assert.match(html, /Xem hoạt động/);
  assert.match(html, /Tạo yêu cầu mới cho khách/);
});
