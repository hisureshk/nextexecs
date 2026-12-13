// Server tests: the pre-launch gate, staging lock, verification page and invite route checks.
// Needs a build (npm run build) for the static files.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createApp} from '../server.mjs';
import {makeInvite, cleanPeople} from '../api/invite.js';

async function serve(opts, fn) {
  const server = createApp(opts).listen(0);
  await new Promise(r => server.once('listening', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  try { await fn(base); } finally { server.close(); }
}

const fakeDb = rows => () => ({rpc: async (name, {p_code}) => ({data: rows.filter(r => r.code === p_code)})});

test('before legal sign-off nothing is indexable', () => serve({env: {}, db: () => null}, async base => {
  const r = await fetch(base + '/robots.txt');
  assert.equal(await r.text(), 'User-agent: *\nDisallow: /\n');
  assert.equal(r.headers.get('x-robots-tag'), 'noindex, nofollow');
  const home = await fetch(base + '/');
  assert.equal(home.status, 200);
  assert.equal(home.headers.get('x-robots-tag'), 'noindex, nofollow');
  assert.match(home.headers.get('content-security-policy'), /default-src 'self'/);
  const privacy = await (await fetch(base + '/privacy')).text();
  assert.match(privacy, /Draft awaiting legal review/);
  assert.match(privacy, /Private preview/);
}));

test('after sign-off (SITE_PUBLIC=1, LEGAL_REVIEWED=1) pages may be indexed', () => serve({env: {SITE_PUBLIC: '1', LEGAL_REVIEWED: '1', SITE_URL: 'https://nextexecs.io'}, db: () => null}, async base => {
  const r = await fetch(base + '/robots.txt');
  assert.match(await r.text(), /Allow: \/\nDisallow: \/api\//);
  assert.equal(r.headers.get('x-robots-tag'), null);
  assert.doesNotMatch(await (await fetch(base + '/privacy')).text(), /Draft awaiting/);
}));

test('app routes load the app shell; unknown paths 404', () => serve({env: {}, db: () => null}, async base => {
  for (const p of ['/programmes', '/modules/ai-strategy-portfolio-economics', '/self-assessment', '/app', '/app/cohort/abc', '/faculty/cohort/x']) {
    const r = await fetch(base + p);
    assert.equal(r.status, 200, p);
    assert.match(await r.text(), /<div id="root">/);
  }
  assert.equal((await fetch(base + '/nope')).status, 404);
  assert.equal((await fetch(base + '/api/nope')).status, 404);
}));

test('staging password locks the site but not the health check', () => serve({env: {STAGING_PASSWORD: 's3cret'}, db: () => null}, async base => {
  assert.equal((await fetch(base + '/')).status, 401);
  assert.equal((await fetch(base + '/healthz')).status, 200);
  const ok = await fetch(base + '/', {headers: {Authorization: 'Basic ' + Buffer.from('x:s3cret').toString('base64')}});
  assert.equal(ok.status, 200);
}));

test('verify page shows a valid certificate, escapes its fields, and reports withdrawn or unknown codes', () => serve({env: {}, db: fakeDb([
  {code: 'NX-ABCDE-23456', name_shown: '<script>x</script> Pat', programme: 'cohort', dates_text: '1 October 2026 to 5 November 2026', issued_at: '2026-11-06T00:00:00Z', revoked: false},
  {code: 'NX-ZZZZZ-22222', name_shown: 'Old', programme: 'workshop', dates_text: '1 May 2027', issued_at: '2027-05-01T00:00:00Z', revoked: true},
])}, async base => {
  const ok = await fetch(base + '/verify/nx-abcde-23456');
  const html = await ok.text();
  assert.equal(ok.status, 200);
  assert.match(html, /Valid certificate of completion/);
  assert.match(html, /&lt;script&gt;x&lt;\/script&gt; Pat/);
  assert.match(html, /does not certify competence or compliance/);
  assert.match(await (await fetch(base + '/verify/NX-ZZZZZ-22222')).text(), /withdrawn/);
  assert.equal((await fetch(base + '/verify/NX-NOPE0-00000')).status, 404);
  assert.equal((await fetch(base + '/verify/garbage')).status, 404);
}));

test('invite input is validated', () => {
  assert.match(cleanPeople([]).error, /at least one/);
  assert.match(cleanPeople([{email: 'not-an-email'}]).error, /not an email/);
  assert.match(cleanPeople([{email: 'a@b.co', role: 'owner'}]).error, /role/);
  assert.deepEqual(cleanPeople([{email: ' A@B.co ', name: 'A', team: 'T'}, {email: 'a@b.co'}]).people, [{email: 'a@b.co', role: 'participant', name: 'A', team: 'T'}]);
  assert.equal(cleanPeople([{email: 'a@b.co', role: 'sponsor', team: 'T'}]).people[0].team, '');
});

// A tiny stand-in for the Supabase service client, enough for the invite route's checks.
function inviteDb({caller, isAdmin = false, role = null, existing = {}}) {
  const writes = [];
  const q = table => {
    const filters = {};
    const api = {
      select: () => api, eq: (k, v) => { filters[k] = v; return api; },
      maybeSingle: async () => {
        if (table === 'profiles' && filters.id) return {data: {is_admin: isAdmin}};
        if (table === 'profiles' && filters.email) return {data: existing[filters.email] || null};
        if (table === 'cohort_members') return {data: role ? {role} : null};
        if (table === 'cohorts') return {data: {id: filters.id, name: 'C'}};
        return {data: null};
      },
      upsert: async row => { writes.push([table, row]); return {error: null}; },
      update: () => ({eq: async () => ({error: null})}),
      insert: async row => { writes.push([table, row]); return {error: null}; },
    };
    return api;
  };
  return {
    writes,
    from: q,
    auth: {
      getUser: async token => token === 'good' ? {data: {user: {id: caller}}} : {data: null, error: {message: 'bad'}},
      admin: {inviteUserByEmail: async email => ({data: {user: {id: 'new-' + email}}})},
    },
  };
}
const call = async (handler, {token, body}) => {
  const res = {code: 0, body: null, headers: {}, setHeader(k, v) { this.headers[k] = v; }, status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; }};
  await handler({method: 'POST', headers: token ? {authorization: 'Bearer ' + token} : {}, body}, res);
  return res;
};
const COHORT = '20000000-0000-0000-0000-000000000001';

test('invite route: needs sign-in, and faculty of that cohort or an admin', async () => {
  assert.equal((await call(makeInvite(() => inviteDb({caller: 'u'})), {body: {}})).code, 401);
  assert.equal((await call(makeInvite(() => inviteDb({caller: 'u'})), {token: 'bad', body: {}})).code, 401);
  const participant = await call(makeInvite(() => inviteDb({caller: 'u', role: 'participant'})), {token: 'good', body: {cohortId: COHORT, people: [{email: 'x@y.co'}]}});
  assert.equal(participant.code, 403);
  const facultyAddsFaculty = await call(makeInvite(() => inviteDb({caller: 'u', role: 'faculty'})), {token: 'good', body: {cohortId: COHORT, people: [{email: 'x@y.co', role: 'faculty'}]}});
  assert.equal(facultyAddsFaculty.code, 403);
});

test('invite route: faculty invite new people and add existing ones', async () => {
  const db = inviteDb({caller: 'u', role: 'faculty', existing: {'old@y.co': {id: 'old', full_name: 'Old'}}});
  const r = await call(makeInvite(() => db), {token: 'good', body: {cohortId: COHORT, people: [{email: 'new@y.co', name: 'New', team: 'A'}, {email: 'old@y.co', role: 'sponsor'}]}});
  assert.equal(r.code, 200);
  assert.deepEqual(r.body.results, [{email: 'new@y.co', ok: true, invited: true}, {email: 'old@y.co', ok: true, invited: false}]);
  const members = db.writes.filter(([t]) => t === 'cohort_members').map(([, row]) => row);
  assert.deepEqual(members, [
    {cohort_id: COHORT, person_id: 'new-new@y.co', role: 'participant', team: 'A'},
    {cohort_id: COHORT, person_id: 'old', role: 'sponsor', team: ''},
  ]);
  assert.ok(db.writes.some(([t, row]) => t === 'audit_log' && row.action === 'cohort.invite'));
});

test('personal email addresses are refused unless ALLOW_PUBLIC_EMAILS is on', () => {
  assert.match(cleanPeople([{email: 'jo@gmail.com'}], {allowPublic: false}).error, /work email/);
  assert.match(cleanPeople([{email: 'Jo@Yahoo.co.uk'}], {allowPublic: false}).error, /work email/);
  assert.equal(cleanPeople([{email: 'jo@gmail.com'}], {allowPublic: true}).people[0].email, 'jo@gmail.com');
  assert.equal(cleanPeople([{email: 'jo@client.com'}], {allowPublic: false}).people.length, 1);
});

test('the invite route follows the flag', async () => {
  const body = {cohortId: COHORT, people: [{email: 'tester@gmail.com'}]};
  const before = process.env.ALLOW_PUBLIC_EMAILS;
  try {
    delete process.env.ALLOW_PUBLIC_EMAILS;
    assert.equal((await call(makeInvite(() => inviteDb({caller: 'u', role: 'faculty'})), {token: 'good', body})).code, 400);
    process.env.ALLOW_PUBLIC_EMAILS = '1';
    assert.equal((await call(makeInvite(() => inviteDb({caller: 'u', role: 'faculty'})), {token: 'good', body})).code, 200);
  } finally {
    if (before === undefined) delete process.env.ALLOW_PUBLIC_EMAILS; else process.env.ALLOW_PUBLIC_EMAILS = before;
  }
});

test('site address falls back to the Vercel production address', async () => {
  const {siteUrl} = await import('../api/_lib/html.js');
  assert.equal(siteUrl({SITE_URL: 'https://x.test/'}), 'https://x.test');
  assert.equal(siteUrl({VERCEL_PROJECT_PRODUCTION_URL: 'nextexecs.vercel.app'}), 'https://nextexecs.vercel.app');
  assert.equal(siteUrl({}), 'https://nextexecs.io');
});
