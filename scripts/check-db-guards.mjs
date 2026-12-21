#!/usr/bin/env node
// Static checks over supabase/migrations for security protections that a later
// migration could quietly undo. Reads the files in the order Supabase applies
// them (filename order) and judges the final state each protection ends in.
//
//   node scripts/check-db-guards.mjs [migrations-dir]
//
// Exits 1 and prints every failure when a protection is undone.

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const dir = process.argv[2] ?? "supabase/migrations";
const files = readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();
const migrations = files.map((name) => ({ name, sql: readFileSync(join(dir, name), "utf8") }));

const failures = [];
const passes = [];
const fail = (msg) => failures.push(msg);
const pass = (msg) => passes.push(msg);

// Strip -- comments so prose that mentions SECURITY DEFINER doesn't count.
const code = (sql) => sql.replace(/--[^\n]*/g, "");

// 1. Profile guard triggers must run as the caller. As SECURITY DEFINER their
//    "current_user IN ('postgres', ...)" bypass is true for everyone, so they
//    stop guarding beta_access and billing fields (fixed 2026-12-12).
//    CREATE OR REPLACE without a SECURITY clause means INVOKER.
for (const fn of [
  "prevent_profile_subscription_field_changes",
  "force_profile_privileged_defaults_on_insert",
]) {
  let state = null;
  let where = null;
  const createRe = new RegExp(
    `CREATE\\s+(?:OR\\s+REPLACE\\s+)?FUNCTION\\s+(?:public\\.)?${fn}\\s*\\([^)]*\\)([\\s\\S]*?)AS\\s+\\$`,
    "gi",
  );
  const alterRe = new RegExp(
    `ALTER\\s+FUNCTION\\s+(?:public\\.)?${fn}\\s*\\([^)]*\\)[^;]*?SECURITY\\s+(DEFINER|INVOKER)`,
    "gi",
  );
  for (const m of migrations) {
    const sql = code(m.sql);
    const events = [];
    for (const c of sql.matchAll(createRe)) {
      events.push([c.index, /SECURITY\s+DEFINER/i.test(c[1]) ? "DEFINER" : "INVOKER"]);
    }
    for (const a of sql.matchAll(alterRe)) events.push([a.index, a[1].toUpperCase()]);
    for (const [, s] of events.sort((x, y) => x[0] - y[0])) {
      state = s;
      where = m.name;
    }
  }
  if (state === null) fail(`${fn}: no migration defines it`);
  else if (state === "DEFINER") fail(`${fn}: ends up SECURITY DEFINER (last set in ${where}); its trusted-caller check then lets every user through`);
  else pass(`${fn}: SECURITY INVOKER (last set in ${where})`);
}

// 2. Signed-in users must not be able to insert or delete profiles rows
//    themselves: delete + re-insert bypasses the UPDATE guard (fixed 2026-11-28).
{
  const fixed = migrations.findIndex((m) =>
    /DROP\s+POLICY\s+IF\s+EXISTS\s+"Users can insert their own profile"/i.test(m.sql),
  );
  if (fixed < 0) fail("profiles: the migration dropping the self-insert/self-delete policies is missing");
  else {
    let found = false;
    for (const m of migrations.slice(fixed + 1)) {
      const re = /CREATE\s+POLICY\s+"([^"]+)"\s+ON\s+(?:public\.)?profiles\b([\s\S]*?);/gi;
      for (const p of code(m.sql).matchAll(re)) {
        const body = p[2];
        if (/FOR\s+(INSERT|DELETE|ALL)\b/i.test(body) && !/TO\s+anon\b/i.test(body) && !/USING\s*\(\s*false\s*\)|WITH\s+CHECK\s*\(\s*false\s*\)/i.test(body)) {
          fail(`profiles: ${m.name} creates policy "${p[1]}" that lets users insert or delete profiles rows`);
          found = true;
        }
      }
    }
    if (!found) pass("profiles: no self-insert or self-delete policy added after the fix");
  }
}

// 3. check_rate_limit is SECURITY DEFINER and writes the shared counter table;
//    only the service role may call it.
{
  let bad = null;
  for (const m of migrations) {
    const re = /GRANT\s+(?:ALL|EXECUTE)[^;]*ON\s+FUNCTION\s+(?:public\.)?check_rate_limit\b[^;]*TO\s+([^;]+);/gi;
    for (const g of code(m.sql).matchAll(re)) {
      if (/\b(anon|authenticated|public)\b/i.test(g[1])) bad = `${m.name} grants it to ${g[1].trim()}`;
    }
  }
  if (bad) fail(`check_rate_limit: ${bad}`);
  else pass("check_rate_limit: never granted to anon, authenticated or PUBLIC");
}

// 4. profiles.email is managed by the server.
{
  const re = /CREATE\s+(?:OR\s+REPLACE\s+)?FUNCTION\s+(?:public\.)?prevent_profile_subscription_field_changes\s*\([^)]*\)[\s\S]*?AS\s+(\$\w*\$)([\s\S]*?)\1/gi;
  let body = "";
  for (const m of migrations) for (const d of code(m.sql).matchAll(re)) body = d[2];
  if (/NEW\.email\s+IS\s+DISTINCT\s+FROM\s+OLD\.email/i.test(body)) pass("profiles: email is protected from user changes");
  else fail("profiles: the latest update guard no longer protects email");
}

// 5. People join households only through accept_invitation, and users can
//    change only the role column.
{
  const fixed = migrations.findIndex((m) =>
    /REVOKE\s+INSERT\s+ON\s+public\.household_members\s+FROM\s+authenticated/i.test(code(m.sql)),
  );
  if (fixed < 0) fail("household_members: the migration removing direct inserts is missing");
  else {
    let bad = null;
    for (const m of migrations.slice(fixed)) {
      const sql = code(m.sql);
      for (const p of sql.matchAll(/CREATE\s+POLICY\s+"([^"]+)"\s+ON\s+(?:public\.)?household_members\b([\s\S]*?);/gi)) {
        if (/FOR\s+(INSERT|ALL)\b/i.test(p[2]) || !/FOR\s+\w+/i.test(p[2])) bad = `${m.name} policy "${p[1]}" allows inserts`;
      }
      for (const g of sql.matchAll(/GRANT\s+([^;]*?)\s+ON\s+(?:TABLE\s+)?([^;]*?)\s+TO\s+([^;]+);/gi)) {
        if (!/\bhousehold_members\b|ALL\s+TABLES/i.test(g[2]) || !/\b(authenticated|anon|public)\b/i.test(g[3])) continue;
        if (/\b(INSERT|ALL)\b/i.test(g[1]) || /\bUPDATE\b(?!\s*\(\s*role\s*\))/i.test(g[1])) bad = `${m.name} grants ${g[1].trim()} to ${g[3].trim()}`;
      }
    }
    if (bad) fail(`household_members: ${bad}`);
    else pass("household_members: no direct inserts, and only role can be updated");
  }
}

for (const p of passes) console.log(`ok    ${p}`);
for (const f of failures) console.log(`FAIL  ${f}`);
console.log(`\n${migrations.length} migrations read, ${passes.length} passed, ${failures.length} failed`);
process.exit(failures.length ? 1 : 0);
