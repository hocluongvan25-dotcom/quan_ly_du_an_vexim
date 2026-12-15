// Real isolated SQLite and route handlers: never connects to production.
const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');
const { NextRequest } = require('next/server');
const root = path.resolve(__dirname, '..');
const cwd = process.cwd();
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'vexim-role-'));
process.chdir(temp);
delete process.env.NEXT_PUBLIC_SUPABASE_URL;
const resolve = Module._resolveFilename;
Module._resolveFilename = function (name, ...args) { return resolve.call(this, name.startsWith('@/') ? path.join(root, name.slice(2)) : name, ...args); };
require.extensions['.ts'] = (mod, filename) => mod._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } }).outputText, filename);
const db = require('../lib/db-sqlite.ts');
const auth = require('../lib/auth.ts');
const a = db.createUser({ email: 'a@example.test', name: 'A', password: 'Password123!', role: 'specialist' });
const b = db.createUser({ email: 'b@example.test', name: 'B', password: 'Password123!', role: 'specialist' });
let user = { id: a, name: 'A', role: 'specialist' };
auth.getSession = () => user;
const session = (id, role = 'specialist') => { user = { id, name: 'Test', role }; };
const req = (url) => new NextRequest(`http://localhost${url}`);
const ctx = (id) => ({ params: { id: String(id) } });
const certApi = require('../app/api/certificates/route.ts');
const certDetail = require('../app/api/certificates/[id]/route.ts');
const quoteApi = require('../app/api/quotes/route.ts');
const quoteDetail = require('../app/api/quotes/[id]/route.ts');
const quotePdf = require('../app/api/quotes/[id]/pdf/route.ts');
const crmApi = require('../app/api/crm/opportunities/route.ts');
const crmDetail = require('../app/api/crm/opportunities/[id]/route.ts');
const crmDashboard = require('../app/api/crm/dashboard/route.ts');
const companies = require('../app/api/companies/route.ts');
const companyDetail = require('../app/api/companies/[id]/route.ts');
const companyStats = require('../app/api/companies/stats/route.ts');
const notifications = require('../app/api/notifications/route.ts');
const expiry = require('../app/api/expiry-notifications/route.ts');
const cron = require('../app/api/cron/expiry-check/route.ts');
const health = require('../app/api/health/route.ts');
const makeCert = (name, by) => db.createCertificate({ standard: 'FDA', registration_code: name, company_name: name, registered_at: '2026-01-01', scope: '', service_price: 0, created_by: by });
const ca = makeCert('Company A', a), cb = makeCert('Company B', b);
const companyA = db.getCompanyByName('Company A').id;
const companyB = db.getCompanyByName('Company B').id;
const unassigned = db.createCompany({ company_name: 'Unassigned' });
const oppA = db.createCrmOpportunity({ pipeline_key: 'FDA', company_name: 'Opportunity A', owner_id: a }, a);
const oppB = db.createCrmOpportunity({ pipeline_key: 'FDA', company_name: 'Opportunity B', owner_id: b }, b);
const q = require('../lib/quotes.ts');
const template = require('../lib/quote-templates.ts');
const createQuote = (name, by) => db.createQuote(q.prepareQuoteInput({ template_key: 'FDA', company_name: name, issue_date: '2026-12-14', valid_until: '2026-12-29', items: template.templateItems('FDA') }), by);
const qa = createQuote('Quote A', a), qb = createQuote('Quote B', b);
after(() => { process.chdir(cwd); fs.rmSync(temp, { recursive: true, force: true }); });

test('certificates and quotes are scoped on list, detail and mutation routes', async () => {
  session(a);
  assert.deepEqual((await (await certApi.GET()).json()).items.map(x => x.id), [ca]);
  assert.equal((await certDetail.GET(req('/'), ctx(cb))).status, 404);
  assert.equal((await certDetail.DELETE(req('/'), ctx(cb))).status, 404);
  assert.equal((await certDetail.PUT(new Request('http://localhost', { method: 'PUT', body: '{}' }), ctx(cb))).status, 404);
  assert.deepEqual((await (await quoteApi.GET(req('/api/quotes'))).json()).items.map(x => x.id), [qa]);
  assert.equal((await quoteDetail.GET(req('/'), ctx(qb))).status, 404);
  assert.equal((await quotePdf.GET(req('/'), ctx(qb))).status, 404);
  session(1, 'admin');
  assert.ok((await (await certApi.GET()).json()).items.some(x => x.id === cb));
  assert.equal((await quoteDetail.GET(req('/'), ctx(qb))).status, 200);
});

test('CRM scope query cannot override ownership; summaries and direct endpoints are scoped', async () => {
  session(a);
  const list = await (await crmApi.GET(req(`/api/crm/opportunities?scope=all&owner=${b}`))).json();
  assert.ok(list.items.some(x => x.id === oppA));
  assert.ok(!list.items.some(x => x.id === oppB));
  assert.equal((await crmDetail.GET(req('/'), ctx(oppB))).status, 404);
  const dashboard = await (await crmDashboard.GET(req('/api/crm/dashboard?pipeline=FDA'))).json();
  assert.equal(dashboard.openCount, 1);
  assert.ok(dashboard.ownerStats.every(x => x.owner_id === a));
  const notice = await (await notifications.GET(req('/api/notifications?scope=all'))).json();
  assert.equal(notice.scope, 'mine');
  session(1, 'admin');
  const all = await (await crmApi.GET(req('/api/crm/opportunities?scope=all'))).json();
  assert.ok(all.items.some(x => x.id === oppA) && all.items.some(x => x.id === oppB));
});

test('company owner and unassigned companies are protected, including aggregate stats', async () => {
  session(a);
  const list = (await (await companies.GET()).json()).items;
  assert.ok(list.some(x => x.id === companyA));
  assert.ok(!list.some(x => x.id === companyB || x.id === unassigned));
  assert.equal((await companyDetail.GET(req('/'), ctx(companyB))).status, 404);
  assert.equal((await companyStats.GET(req('/api/companies/stats?name=Company%20B'))).status, 404);
  const stats = await (await companyStats.GET(req('/api/companies/stats?name=Company%20A'))).json();
  assert.equal(stats.stats.totalCertificates, 1);
  session(1, 'admin');
  assert.equal((await companyDetail.GET(req('/'), ctx(unassigned))).status, 200);
});


test('expiry notification limit applies after ownership filtering', async () => {
  db.createExpiryNotification({ certificate_id: ca, company_name: 'Company A', notification_type: '30_days', recipient_email: 'a@example.test' });
  db.createExpiryNotification({ certificate_id: cb, company_name: 'Company B', notification_type: '30_days', recipient_email: 'b@example.test' });
  session(a);
  const response = await expiry.GET(req('/api/expiry-notifications?limit=1'));
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.deepEqual(body.notifications.map(x => x.certificate_id), [ca]);
  session(1, 'admin');
  const admin = await (await expiry.GET(req('/api/expiry-notifications?limit=10'))).json();
  assert.ok(admin.notifications.some(x => x.certificate_id === cb));
});


test('global scans and diagnostics are not available to specialists or anonymous users', async () => {
  const original = process.env.CRON_SECRET;
  delete process.env.CRON_SECRET;
  try {
    session(a);
    assert.equal((await cron.GET(req('/api/cron/expiry-check'))).status, 403);
    assert.equal((await health.GET()).status, 403);
    user = null;
    assert.equal((await cron.GET(req('/api/cron/expiry-check'))).status, 401);
    assert.equal((await health.GET()).status, 401);
  } finally {
    if (original === undefined) delete process.env.CRON_SECRET;
    else process.env.CRON_SECRET = original;
  }
});

test('Supabase expiry notifications apply owner filter before limit', async () => {
  const cloud = require('../lib/db-supabase.ts');
  const supabase = require('../lib/supabase.ts');
  const previous = supabase.supabaseAdmin;
  const calls = [];
  supabase.supabaseAdmin = () => ({ from(name) {
    assert.equal(name, 'expiry_notifications');
    const query = {
      select(value) { calls.push(['select', value]); return this; },
      eq(key, value) { calls.push(['eq', key, value]); return this; },
      order(key) { calls.push(['order', key]); return this; },
      limit(n) { calls.push(['limit', n]); return Promise.resolve({ data: [], error: null }); },
    };
    return query;
  }});
  try {
    await cloud.listExpiryNotifications(10, a);
    assert.deepEqual(calls, [['select', '*, certificates!inner(created_by)'], ['eq', 'certificates.created_by', a], ['order', 'sent_at'], ['limit', 10]]);
  } finally { supabase.supabaseAdmin = previous; }
});


test('company aggregates hide other users quotes, opportunities, invoices and counts', () => {
  const { scopeCompanyStats } = require('../lib/data-access.ts');
  const stats = {
    certificates: [{ created_by: a, standard: 'FDA' }, { created_by: b, standard: 'GACC' }],
    quotes: [{ created_by: a }, { created_by: b }, { created_by: null }],
    opportunities: [{ owner_id: a }, { owner_id: b }, { owner_id: null }],
    invoices: [{ id: 1 }], services: ['FDA', 'GACC'], totalCertificates: 2, totalQuotes: 3, totalOpportunities: 3,
  };
  const result = scopeCompanyStats({ id: a, role: 'specialist' }, stats);
  assert.equal(result.totalCertificates, 1);
  assert.equal(result.totalQuotes, 1);
  assert.equal(result.totalOpportunities, 1);
  assert.deepEqual(result.services, ['FDA']);
  assert.deepEqual(result.invoices, []);
  assert.deepEqual(scopeCompanyStats({ id: 1, role: 'admin' }, stats), stats);
});

test('chỉ Admin được phân công danh bạ, không chuyển quyền hồ sơ liên quan', async () => {
  const ownerApi = require('../app/api/companies/[id]/owner/route.ts');
  const patch = (owner) => new Request('http://localhost', {method: 'PATCH', headers: {'content-type': 'application/json'}, body: JSON.stringify({owner_id: owner})});
  const target = db.createCompany({company_name: 'Assignment test'});
  const related = makeCert('Assignment test', b);
  db.assignCompanyOwner(target, null);
  user = null;
  assert.equal((await ownerApi.PATCH(patch(a), ctx(target))).status, 401);
  session(a);
  assert.equal((await ownerApi.PATCH(patch(a), ctx(target))).status, 403);
  assert.equal((await companyDetail.GET(req('/'), ctx(target))).status, 404);
  session(1, 'admin');
  assert.equal((await ownerApi.PATCH(patch(999999), ctx(target))).status, 400);
  assert.equal((await ownerApi.PATCH(patch('2'), ctx(target))).status, 400);
  assert.equal((await ownerApi.PATCH(patch(a), ctx(999999))).status, 404);
  assert.equal((await ownerApi.PATCH(patch(a), ctx(target))).status, 200);
  session(a);
  assert.equal((await companyDetail.GET(req('/'), ctx(target))).status, 200);
  assert.equal((await certDetail.GET(req('/'), ctx(related))).status, 404);
  session(1, 'admin');
  assert.equal((await ownerApi.PATCH(patch(null), ctx(target))).status, 200);
  session(a);
  assert.equal((await companyDetail.GET(req('/'), ctx(target))).status, 404);
});

test('Supabase assignment targets only the selected company and preserves creator', async () => {
  const cloud = require('../lib/db-supabase.ts');
  const supabase = require('../lib/supabase.ts');
  const original = supabase.supabaseAdmin;
  const calls = [];
  supabase.supabaseAdmin = () => ({from(table) {
    calls.push(['from', table]);
    return {update(value) {calls.push(['update', value]); return {eq(column, id) {calls.push(['eq', column, id]); return Promise.resolve({error: null});}};}};
  }});
  try {
    await cloud.assignCompanyOwner(123, a);
    assert.equal(calls[0][1], 'companies');
    assert.equal(calls[1][1].owner_id, a);
    assert.equal('created_by' in calls[1][1], false);
    assert.deepEqual(calls[2], ['eq', 'id', 123]);
  } finally { supabase.supabaseAdmin = original; }
});

test('người tạo và người phụ trách xem được CRM đã giao, chưa giao chỉ Admin; sửa vẫn theo phụ trách', async () => {
  const crmActivities = require('../app/api/crm/opportunities/[id]/activities/route.ts');
  const crmMove = require('../app/api/crm/opportunities/[id]/move/route.ts');
  const assigned = db.createCrmOpportunity({pipeline_key: 'FDA', company_name: 'Cross assignment', owner_id: b, next_action: 'Gọi khách', next_action_date: '2020-01-01'}, a);
  const hidden = db.createCrmOpportunity({pipeline_key: 'FDA', company_name: 'Unassigned created by A', owner_id: a, next_action: 'Gọi ẩn', next_action_date: '2020-01-01'}, a);
  db.updateCrmOpportunity(hidden, { owner_id: null });
  const third = db.createUser({email: 'c@example.test', name: 'C', password: 'Password123!', role: 'specialist'});
  session(a);
  const items = (await (await crmApi.GET(req(`/api/crm/opportunities?scope=all&owner=${third}`))).json()).items;
  assert.ok(items.some(o => o.id === assigned));
  assert.ok(!items.some(o => o.id === hidden || o.id === oppB));
  const detail = await crmDetail.GET(req('/'), ctx(assigned));
  assert.equal(detail.status, 200);
  assert.equal((await detail.json()).permissions.canEdit, false);
  assert.equal((await crmActivities.GET(req('/'), ctx(assigned))).status, 200);
  assert.equal((await crmDetail.PATCH(new NextRequest('http://localhost', {method: 'PATCH', body: '{}'}), ctx(assigned))).status, 403);
  assert.equal((await crmMove.POST(new NextRequest('http://localhost', {method: 'POST', body: '{}'}), ctx(assigned))).status, 403);
  assert.equal((await crmDetail.GET(req('/'), ctx(hidden))).status, 404);
  assert.equal((await crmActivities.GET(req('/'), ctx(hidden))).status, 404);
  assert.equal((await crmMove.POST(new NextRequest('http://localhost', {method: 'POST', body: '{}'}), ctx(hidden))).status, 404);
  const dashboard = await (await crmDashboard.GET(req('/api/crm/dashboard?pipeline=FDA'))).json();
  assert.equal(dashboard.openCount, 2);
  assert.ok(dashboard.ownerStats.some(o => o.owner_id === b));
  const notice = await (await notifications.GET(req('/api/notifications?scope=all'))).json();
  assert.ok(notice.followups.some(o => o.id === assigned));
  assert.ok(!notice.followups.some(o => o.id === hidden));
  session(b);
  assert.equal((await crmDetail.GET(req('/'), ctx(assigned))).status, 200);
  assert.equal((await (await crmDetail.GET(req('/'), ctx(assigned))).json()).permissions.canEdit, true);
  session(third);
  assert.equal((await crmDetail.GET(req('/'), ctx(assigned))).status, 404);
  session(1, 'admin');
  assert.equal((await crmDetail.GET(req('/'), ctx(hidden))).status, 200);
});

test('phân công danh bạ bảo toàn người tạo và bỏ phân công chặn cả người tạo', async () => {
  const target = db.createCompany({company_name: 'Company reassigned', created_by: a});
  db.assignCompanyOwner(target, b);
  assert.equal(db.getCompany(target).created_by, a);
  assert.equal(db.getCompany(target).owner_id, b);
  session(a);
  assert.equal((await companyDetail.GET(req('/'), ctx(target))).status, 200);
  session(b);
  assert.equal((await companyDetail.GET(req('/'), ctx(target))).status, 200);
  db.assignCompanyOwner(target, null);
  assert.equal(db.getCompany(target).created_by, a);
  for (const id of [a, b]) {
    session(id);
    assert.equal((await companyDetail.GET(req('/'), ctx(target))).status, 404);
    assert.equal((await companyStats.GET(req('/api/companies/stats?name=Company%20reassigned'))).status, 404);
  }
  session(1, 'admin');
  assert.equal((await companyDetail.GET(req('/'), ctx(target))).status, 200);
});

test('Supabase CRM filter excludes unassigned and other users even if database returns extra rows', async () => {
  const cloud = require('../lib/db-supabase.ts');
  const supabase = require('../lib/supabase.ts');
  const original = supabase.supabaseAdmin;
  const calls = [];
  const rows = [
    {id: 1, pipeline_id: 1, stage_id: 1, owner_id: b, created_by: a},
    {id: 2, pipeline_id: 1, stage_id: 1, owner_id: a, created_by: b},
    {id: 3, pipeline_id: 1, stage_id: 1, owner_id: null, created_by: a},
    {id: 4, pipeline_id: 1, stage_id: 1, owner_id: b, created_by: b},
  ];
  supabase.supabaseAdmin = () => ({from(table) {
    const builder = {
      upsert() {return this;}, select() {return this;}, eq() {return this;}, order() {return this;},
      not(...args) {if (table === 'crm_opportunities') calls.push(['not', ...args]); return this;},
      or(...args) {if (table === 'crm_opportunities') calls.push(['or', ...args]); return this;},
      single() {return Promise.resolve({data: {id: 1}, error: null});},
      then(resolve) {
        const data = table === 'crm_pipelines' ? [{id: 1, key: 'FDA', name: 'FDA', is_active: true}] :
          table === 'crm_stages' ? [{id: 1, pipeline_id: 1, key: 'new', name: 'New'}] :
          table === 'crm_opportunities' ? rows : [];
        return Promise.resolve({data, count: 1, error: null}).then(resolve);
      },
    };
    return builder;
  }});
  try {
    const result = await cloud.listCrmOpportunities({visible_user_id: a});
    assert.deepEqual(result.map(o => o.id), [1, 2]);
    assert.ok(calls.some(c => c[0] === 'not' && c[1] === 'owner_id' && c[2] === 'is' && c[3] === null));
    assert.ok(calls.some(c => c[0] === 'or' && c[1] === `owner_id.eq.${a},created_by.eq.${a}`));
  } finally { supabase.supabaseAdmin = original; }
});

test('danh bạ chưa phân công không bị lộ hoặc tự đồng bộ khi người tạo sở hữu chứng nhận cùng tên', async () => {
  const target = db.createCompany({company_name: 'Unassigned certificate company', created_by: a, email: 'original@example.test'});
  db.assignCompanyOwner(target, null);
  const cert = db.createCertificate({ standard: 'FDA', registration_code: 'ASSIGN-LOCK', company_name: 'Unassigned certificate company', company_email: 'new@example.test', registered_at: '2026-01-01', scope: '', service_price: 0, created_by: a });
  assert.equal(db.getCompany(target).email, 'original@example.test');
  session(a);
  assert.equal((await certDetail.GET(req('/'), ctx(cert))).status, 200);
  assert.equal((await companyDetail.GET(req('/'), ctx(target))).status, 404);
  assert.equal((await companyStats.GET(req('/api/companies/stats?name=Unassigned%20certificate%20company'))).status, 404);
  assert.equal((await companyStats.GET(req('/api/companies/stats?name=UNASSIGNED%20CERTIFICATE%20COMPANY'))).status, 404);
  const list = await (await companies.GET()).json();
  assert.ok(!list.items.some(row => row.company_name === 'Unassigned certificate company'));
});

test('báo giá liên kết theo ID, kiểm tra quyền và không gộp các yêu cầu cùng tên', async () => {
  const linkedApi = require('../app/api/crm/opportunities/[id]/quotes/route.ts');
  const own = db.createCrmOpportunity({ pipeline_key: 'FDA', company_name: 'Linked company', owner_id: a }, a);
  const other = db.createCrmOpportunity({ pipeline_key: 'FDA', company_name: 'Linked company', owner_id: b }, b);
  const createReq = (body) => new NextRequest('http://localhost/api/quotes', {method:'POST', headers:{'content-type':'application/json'}, body:JSON.stringify(body)});
  session(a);
  const input = {template_key:'FDA', company_name:'Linked company', opportunity_id:own};
  assert.equal((await quoteApi.POST(createReq({...input, opportunity_id:other}))).status, 404);
  assert.equal((await quoteApi.POST(createReq({...input, opportunity_id:'bad'}))).status, 400);
  assert.equal((await quoteApi.POST(createReq({...input, template_key:'GACC'}))).status, 409);
  assert.equal((await quoteApi.POST(createReq({...input, company_name:'Other company'}))).status, 409);
  const created = await quoteApi.POST(createReq(input));
  assert.equal(created.status, 200);
  const quoteId = (await created.json()).id;
  assert.equal(db.getQuote(quoteId).opportunity_id, own);
  let listed = (await (await linkedApi.GET(req('/'), ctx(own))).json()).items;
  assert.deepEqual(listed.map(x => x.id), [quoteId]);
  session(1, 'admin');
  const privateQuote = await quoteApi.POST(createReq(input));
  assert.equal(privateQuote.status, 200);
  const privateId = (await privateQuote.json()).id;
  session(a);
  listed = (await (await linkedApi.GET(req('/'), ctx(own))).json()).items;
  assert.deepEqual(listed.map(x => x.id), [quoteId]);
  assert.ok(!listed.some(x => x.id === privateId));
  assert.equal((await linkedApi.GET(req('/'), ctx(other))).status, 404);
  const patch = new NextRequest('http://localhost', {method:'PATCH', headers:{'content-type':'application/json'}, body:JSON.stringify({opportunity_id: other})});
  assert.equal((await quoteDetail.PATCH(patch, ctx(quoteId))).status, 404);
  session(b);
  assert.equal((await linkedApi.GET(req('/'), ctx(own))).status, 404);
  session(1, 'admin');
  assert.deepEqual((await (await linkedApi.GET(req('/'), ctx(other))).json()).items, []);
  assert.ok((await (await linkedApi.GET(req('/'), ctx(own))).json()).items.some(x => x.id === quoteId));
});
