const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');
const { DatabaseSync } = require('node:sqlite');
const root = path.resolve(__dirname, '..');
const originalCwd = process.cwd();
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'vexim-assignee-migration-'));
process.chdir(temp);
const originalResolve = Module._resolveFilename;
Module._resolveFilename = function (name, ...args) { return originalResolve.call(this, name.startsWith('@/') ? path.join(root, name.slice(2)) : name, ...args); };
require.extensions['.ts'] = (mod, filename) => mod._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } }).outputText, filename);

test('SQLite upgrades legacy owners once without overwriting creator or repeating backfill', () => {
  try {
    fs.mkdirSync('data');
    const old = new DatabaseSync('data/vexim.db');
    old.exec(`CREATE TABLE users (id INTEGER PRIMARY KEY, email TEXT NOT NULL UNIQUE, name TEXT NOT NULL, password_hash TEXT NOT NULL, role TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT (datetime('now')));
      INSERT INTO users(id,email,name,password_hash,role) VALUES (1,'legacy@example.test','Legacy','hash','admin');
      CREATE TABLE companies (id INTEGER PRIMARY KEY, company_name TEXT NOT NULL UNIQUE, email TEXT NOT NULL DEFAULT '', phone TEXT NOT NULL DEFAULT '', tax_code TEXT NOT NULL DEFAULT '', address TEXT NOT NULL DEFAULT '', contact_person TEXT NOT NULL DEFAULT '', notes TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL DEFAULT (datetime('now')), updated_at TEXT NOT NULL DEFAULT (datetime('now')), created_by INTEGER REFERENCES users(id));
      INSERT INTO companies(id,company_name,created_by) VALUES(1,'Assigned',1),(2,'Unassigned',NULL);`);
    old.close();
    let db = require('../lib/db-sqlite.ts');
    assert.equal(db.getCompany(1).owner_id, 1);
    assert.equal(db.getCompany(1).created_by, 1);
    assert.equal(db.getCompany(2).owner_id, null);
    db.assignCompanyOwner(1, null);
    db.db().close();
    delete require.cache[require.resolve('../lib/db-sqlite.ts')];
    db = require('../lib/db-sqlite.ts');
    assert.equal(db.getCompany(1).owner_id, null);
    assert.equal(db.getCompany(1).created_by, 1);
    db.db().close();
  } finally {
    process.chdir(originalCwd);
    fs.rmSync(temp, {recursive: true, force: true});
  }
});
