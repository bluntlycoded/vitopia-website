// Loads the data of the Supabase website into the AWS database. Used by scripts/aws-load.mjs and tried out in tests/unit/aws-load.test.ts.
const q = (s) => `"${s.replaceAll('"', '""')}"`, full = (t) => t.split(".").map(q).join(".");
/** What stays behind: sign-in secrets are made for the old server and worthless here, and this database keeps a permanent record of its own. */
const LEAVE = /^(app\..*|auth\.identities|public\.google_sessions|public\.roles)$/;
/** run(sql, params) gives rows. Runs inside the caller's transaction and needs no superuser, because on RDS nobody is one. */
export async function load(run, data) {
  const here = new Map((await run("select n.nspname || '.' || c.relname as t, (select array_agg(a.attname::text order by a.attnum) from pg_attribute a where a.attrelid = c.oid and a.attnum > 0 and not a.attisdropped and a.attgenerated = '') as cols from pg_class c join pg_namespace n on n.oid = c.relnamespace where c.relkind = 'r' and (n.nspname = 'public' or (n.nspname = 'auth' and c.relname = 'users'))")).map((r) => [r.t, r.cols]));
  const names = Object.keys(data.tables).filter((t) => !LEAVE.test(t)), odd = names.filter((t) => !here.has(t)); if (odd.length) throw new Error(`Missing here: ${odd.join(", ")}. Run scripts/aws-database.mjs first.`);
  for (const t of ["public.shirt_voters", "public.sport_entries"]) if (Number((await run(`select count(*)::int as n from ${full(t)}`))[0].n)) throw new Error(`${t} already has rows here. Loading would delete them, so nothing was changed.`);
  const rows = Object.fromEntries(names.map((t) => [t, data.tables[t].rows.map((r) => JSON.parse(r))]));
  // People: an account that is here already stays as it is, and what the same person did on the old site is put under it. The others come without a password and without a role.
  const mine = new Map((await run("select id::text as id, lower(email) as email from auth.users")).map((u) => [u.email, u.id])), ids = new Set(mine.values()), swap = new Map(), people = rows["auth.users"] ?? [], profiles = rows["public.profiles"] ?? [];
  for (const u of people) { const has = mine.get(u.email?.toLowerCase()); if (has) swap.set(u.id, has); else if (ids.has(u.id)) throw new Error("Two different people have the same account number"); }
  if (people.length) rows["auth.users"] = people.filter((u) => u.email && !swap.has(u.id)).map((u) => ({ id: u.id, email: u.email.toLowerCase(), encrypted_password: null, raw_user_meta_data: u.raw_user_meta_data ?? {}, last_sign_in_at: null, created_at: u.created_at }));
  if (profiles.length) rows["public.profiles"] = profiles.filter((p) => !swap.has(p.id)).map((p) => ({ ...p, role_id: null, first_password_until: null }));
  const keep = new Set(["auth.users", "public.profiles"]);
  const links = await run("select conrelid::regclass::oid::int as c, cn.nspname || '.' || c.relname as a, fn.nspname || '.' || f.relname as b, (select attname::text from pg_attribute where attrelid = k.conrelid and attnum = k.conkey[1]) as col, k.condeferrable as later from pg_constraint k join pg_class c on c.oid = k.conrelid join pg_namespace cn on cn.oid = c.relnamespace join pg_class f on f.oid = k.confrelid join pg_namespace fn on fn.oid = f.relnamespace where k.contype = 'f'");
  for (const l of links) if (l.b === "public.profiles" || l.b === "auth.users") for (const r of rows[l.a] ?? []) if (swap.has(r[l.col])) r[l.col] = swap.get(r[l.col]);
  const order = [], see = (t, path = []) => { if (order.includes(t)) return; if (path.includes(t)) throw new Error(`Tables point at each other: ${[...path, t].join(" > ")}`); for (const l of links) if (l.a === t && l.b !== t && !l.later && names.includes(l.b)) see(l.b, [...path, t]); order.push(t); }; for (const t of names) see(t);
  // Our own triggers rest while the rows go in, each one afterwards back to exactly what it was.
  const triggers = await run("select n.nspname || '.' || c.relname as t, g.tgname::text as name, g.tgenabled::text as was from pg_trigger g join pg_class c on c.oid = g.tgrelid join pg_namespace n on n.oid = c.relnamespace where not g.tgisinternal and g.tgenabled <> 'D' and n.nspname in ('public','auth')");
  for (const g of triggers) await run(`alter table ${full(g.t)} disable trigger ${q(g.name)}`);
  await run("set constraints all deferred");
  for (const t of [...order].reverse()) if (!keep.has(t)) await run(`delete from ${full(t)}`);
  for (const t of order) { if (!rows[t].length) continue; const list = here.get(t).filter((c) => c in rows[t][0]).map(q).join(", "); for (let i = 0; i < rows[t].length; i += 500) await run(`insert into ${full(t)}(${list}) overriding system value select ${list} from jsonb_populate_recordset(null::${full(t)}, $1::text::jsonb)`, [JSON.stringify(rows[t].slice(i, i + 500))]); }
  await run("set constraints all immediate");
  for (const s of await run("select s.oid::regclass::text as seq, d.refobjid::regclass::text as t, a.attname as c from pg_class s join pg_depend d on d.objid = s.oid and d.deptype in ('a','i') join pg_attribute a on a.attrelid = d.refobjid and a.attnum = d.refobjsubid where s.relkind = 'S' and s.relnamespace = 'public'::regnamespace")) await run(`select setval('${s.seq}', greatest((select max(${q(s.c)}) from ${s.t}), 1))`);
  if (rows["public.site_state"]) await run("update public.site_state set content_version = content_version + 1, theme_version = theme_version + 1"); // open pages and kept pages notice
  for (const g of triggers) await run(`alter table ${full(g.t)} enable ${{ O: "", A: "always ", R: "replica " }[g.was]}trigger ${q(g.name)}`);
  const out = {}; for (const t of order) { out[t] = rows[t].length; if (keep.has(t)) continue; const n = Number((await run(`select count(*)::int as n from ${full(t)}`))[0].n); if (n !== rows[t].length) throw new Error(`${t}: ${n} rows instead of ${rows[t].length}`); }
  return { tables: out, kept: swap.size, private: names.some((t) => PRIVATE.has(t) && rows[t].length) };
}
export const PRIVATE = new Set(["auth.users", "public.profiles", "public.shirt_voters", "public.shirt_ballots", "public.sign_ins", "public.activity_logs", "public.sport_members"]);
export const holdsPeople = (data) => Object.entries(data.tables).some(([t, { rows }]) => PRIVATE.has(t) && rows.length);
