// What scripts/watch.mjs looks for. Tried out in tests/unit/backup.test.ts.
/** Tries in one window, by what they were for, that ordinary use does not reach. These counts live for some minutes only, so this sees what happens right now. */
const MANY = { "login-ip": 60, "login-name": 30, login: 9, step: 9, setup: 9, verify: 11, "verify-ip": 250, shirt: 11, "cast-ip": 2500, google: 2500, view: 1400, click: 550 };
const POWER = { set_access: "access changed", reset_second_step: "authenticator app reset", setup_code: "setup code given", first_password: "first password given", clear: "log cleared" };
export async function look(run, minutes) {
  const out = [], add = (alarm, says) => out.push({ alarm, says }), num = async (q, p = []) => Number((await run(q, p))[0].n), since = `now() - make_interval(mins => ${Number(minutes)})`;
  const wrong = await num(`select count(*)::int as n from public.sign_ins where at > ${since} and outcome = 'wrong'`), shut = await num(`select count(*)::int as n from public.sign_ins where at > ${since} and outcome = 'blocked'`), no = await num(`select count(*)::int as n from public.sign_ins where at > ${since} and outcome = 'refused'`);
  if (wrong >= 20) add(true, `${wrong} sign-ins with wrong details`); if (shut) add(true, `Password guessing was stopped ${shut} times`); if (no >= 20) add(true, `${no} Google accounts were refused at the staff doors`);
  for (const r of await run(`select action, count(*)::int as n from app.audit_trail where at > ${since} and source = 'activity' and action = any($1::text::text[]) group by 1 order by 1`, [`{${Object.keys(POWER).join()}}`])) add(true, `${POWER[r.action]}: ${r.n}. Check that a Super Admin meant it`); // from the permanent record, which clearing the log does not touch
  const votes = await num(`select count(*)::int as n from app.audit_trail where at > ${since} and source = 'activity' and action = 'delete' and entity = 'shirt_votes'`); if (votes) add(true, `${votes} votes deleted by a Super Admin`);
  const [c] = await run("with x as (select t.seq, t.hash, t.prev, app.audit_hash(t) as should, lag(t.hash) over (order by t.seq) as before from app.audit_trail t) select (min(seq) filter (where hash <> should or prev <> coalesce(before, 'start')))::text as broken from x"); if (c.broken) add(true, `THE PERMANENT RECORD DOES NOT FIT from entry ${c.broken}`);
  for (const r of await run("select split_part(key, ':', 1) as k, max(n)::int as n, count(*)::int as who from app.rate_hits where until > now() - interval '10 minutes' group by 1")) if (MANY[r.k] && r.n >= MANY[r.k]) add(true, `Unusually many tries (${r.k}): up to ${r.n} from one source`);
  if ((await run("select to_regclass('app.media_removals') is not null as y"))[0].y) {
    const open = await num("select count(*)::int as n from app.media_removals where done_at is null and bucket = 'media' and queued_at < now() - interval '15 minutes'"), slow = await num("select count(*)::int as n from app.media_removals where done_at is null and bucket = 'vault' and queued_at < now() - interval '2 days'");
    if (open) add(true, `${open} pictures that should be private still have a public copy`); if (slow) add(false, `${slow} deleted private files are still waiting to be removed`);
  }
  return out;
}
