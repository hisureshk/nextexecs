// Demo mode: sample data in memory, used when no Supabase project is configured. Lets reviewers
// click through the participant, faculty and admin screens. Nothing is saved or sent anywhere.
// The completion rule mirrors public.completion_status() in the migration.
const PEOPLE = {
  admin: {id: 'u-admin', email: 'admin@example.com', full_name: 'Demo Administrator', job_title: 'NextExecs staff', is_admin: true, is_faculty: true},
  faculty: {id: 'u-fac', email: 'faculty@example.com', full_name: 'Demo Faculty', job_title: 'Programme lead', is_admin: false, is_faculty: true},
  participant: {id: 'u-p1', email: 'jordan@example.com', full_name: 'Jordan Reyes', job_title: 'General Counsel', is_admin: false, is_faculty: false},
};
const OTHERS = [
  {id: 'u-p2', email: 'morgan@example.com', full_name: 'Morgan Lee', job_title: 'Chief Risk Officer'},
  {id: 'u-p3', email: 'casey@example.com', full_name: 'Casey Patel', job_title: 'HR Director'},
  {id: 'u-s1', email: 'sponsor@example.com', full_name: 'Alex Kim', job_title: 'COO (sponsor)'},
];

const day = 86400000;
const iso = d => new Date(d).toISOString();
const dateOnly = d => iso(d).slice(0, 10);

function seed() {
  const now = Date.now();
  const start = Math.floor(now / day) * day - 17 * day;  // midnight UTC, so sessions fall at 15:00 UTC
  const org = {id: 'o1', name: 'Example Co (demo)'};
  const cohort = {id: 'c1', organisation_id: 'o1', name: 'Example Co leadership cohort', format: 'cohort', starts_on: dateOnly(start), ends_on: dateOnly(start + 35 * day), law_as_of: '2026-12-13', status: 'running', organisation: {name: org.name}};
  const profiles = [PEOPLE.admin, PEOPLE.faculty, PEOPLE.participant, ...OTHERS];
  const members = [
    {cohort_id: 'c1', person_id: 'u-fac', role: 'faculty', team: '', share_checks: false},
    {cohort_id: 'c1', person_id: 'u-p1', role: 'participant', team: 'Team Harbour', share_checks: true},
    {cohort_id: 'c1', person_id: 'u-p2', role: 'participant', team: 'Team Harbour', share_checks: false},
    {cohort_id: 'c1', person_id: 'u-p3', role: 'participant', team: 'Team Summit', share_checks: false},
    {cohort_id: 'c1', person_id: 'u-s1', role: 'sponsor', team: '', share_checks: false},
  ];
  const sessions = [1, 2, 3, 4, 5, 6].map(i => ({id: 's' + i, cohort_id: 'c1', module_id: 'm' + i, title: `Week ${i} live session`, starts_at: iso(start + (i - 1) * 7 * day + 2 * day + 15 * 3600000), duration_min: 150, join_url: 'https://zoom.us/j/0000000000'}));
  const attendance = [
    ...['s1', 's2', 's3'].map(s => ({session_id: s, person_id: 'u-p1', present: true})),
    {session_id: 's1', person_id: 'u-p2', present: true}, {session_id: 's2', person_id: 'u-p2', present: false},
    {session_id: 's1', person_id: 'u-p3', present: true}, {session_id: 's2', person_id: 'u-p3', present: true},
  ];
  const deliverables = [
    {id: 'd1', cohort_id: 'c1', module_id: 'm1', team: 'Team Harbour', url: 'https://example.sharepoint.com/sites/ai/funding-matrix', status: 'accepted', faculty_comment: 'Clear exit tests. Add the run cost of human review to use 3.', updated_at: iso(now - 9 * day)},
    {id: 'd2', cohort_id: 'c1', module_id: 'm2', team: 'Team Harbour', url: 'https://example.sharepoint.com/sites/ai/risk-tiers', status: 'submitted', faculty_comment: '', updated_at: iso(now - 2 * day)},
    {id: 'd3', cohort_id: 'c1', module_id: 'm1', team: 'Team Summit', url: 'https://docs.google.com/document/d/example', status: 'commented', faculty_comment: 'Which pilots would you stop?', updated_at: iso(now - 8 * day)},
  ];
  return {
    orgs: [org], cohorts: [cohort], profiles, members, sessions, attendance, deliverables, certificates: [],
    lessons: new Set(['m1-video', 'm1-reading', 'm2-video']), checks: {m1: {module_id: 'm1', score: 3, total: 3}},
  };
}

export function makeDemo() {
  let s = seed();
  let me = null;
  let listener = () => {};
  const delay = v => new Promise(r => setTimeout(() => r(v), 60));
  const prof = id => s.profiles.find(p => p.id === id);
  const withOrg = c => ({...c, organisation: {name: s.orgs.find(o => o.id === c.organisation_id)?.name || ''}});
  const teaches = cid => me?.is_admin || s.members.some(m => m.cohort_id === cid && m.person_id === me?.id && m.role === 'faculty');
  const fail = msg => { throw new Error(msg); };

  function completion(cid, pid) {
    const c = s.cohorts.find(x => x.id === cid);
    const m = s.members.find(x => x.cohort_id === cid && x.person_id === pid && x.role === 'participant');
    const past = s.sessions.filter(x => x.cohort_id === cid && new Date(x.starts_at) < new Date());
    const attended = s.attendance.filter(a => a.person_id === pid && a.present && s.sessions.find(x => x.id === a.session_id)?.cohort_id === cid).length;
    if (c.format !== 'cohort') return {sessions_total: past.length, sessions_attended: attended, deliverables_due: 0, deliverables_in: 0, eligible: !!m && attended >= 1};
    const mods = [...new Set(s.sessions.filter(x => x.cohort_id === cid && x.module_id).map(x => x.module_id))];
    const delivered = s.deliverables.filter(d => d.cohort_id === cid && d.team === (m?.team ?? '') && mods.includes(d.module_id)).length;
    return {sessions_total: past.length, sessions_attended: attended, deliverables_due: mods.length, deliverables_in: delivered,
      eligible: !!m && past.length > 0 && attended >= Math.max(past.length - 1, 1) && delivered >= mods.length};
  }

  return {
    demo: true,
    personas: Object.keys(PEOPLE),
    async init(onChange) { listener = onChange; return false; },
    signedIn: () => !!me,
    signInAs(persona) { s = seed(); me = PEOPLE[persona]; listener(); },
    sendSignInLink: async () => fail('Demo mode: choose a demo person instead.'),
    signOut: async () => { me = null; listener(); },
    me: async () => delay({...me}),
    updateMe: async fields => { Object.assign(me, fields); Object.assign(prof(me.id), fields); return delay(); },

    myMemberships: async () => delay(s.members.filter(m => m.person_id === me.id).map(m => ({...m, cohort: withOrg(s.cohorts.find(c => c.id === m.cohort_id))}))),
    cohort: async id => {
      const c = s.cohorts.find(x => x.id === id);
      if (!c || !(me.is_admin || s.members.some(m => m.cohort_id === id && m.person_id === me.id))) fail('Not found');
      return delay({
        cohort: withOrg(c),
        members: s.members.filter(m => m.cohort_id === id).map(m => ({...m, person: prof(m.person_id)})),
        sessions: s.sessions.filter(x => x.cohort_id === id).sort((a, b) => a.starts_at.localeCompare(b.starts_at)),
        deliverables: s.deliverables.filter(d => d.cohort_id === id),
      });
    },
    myAttendance: async () => delay(s.attendance.filter(a => a.person_id === me.id)),
    progress: async () => delay({lessons: new Set(s.lessons), checks: {...s.checks}}),
    setLessonDone: async (id, done) => { done ? s.lessons.add(id) : s.lessons.delete(id); return delay(); },
    saveCheck: async (mid, score, total) => { s.checks[mid] = {module_id: mid, score, total}; return delay(); },
    setShareChecks: async (cid, share) => { s.members.find(m => m.cohort_id === cid && m.person_id === me.id).share_checks = share; return delay(); },
    submitDeliverable: async (cid, mid, url) => {
      const m = s.members.find(x => x.cohort_id === cid && x.person_id === me.id && x.role === 'participant');
      if (!m) fail('Only participants of this cohort can submit');
      if (!/^https:\/\//.test(url)) fail('Use an https:// link to your own organisation\'s file');
      const d = s.deliverables.find(x => x.cohort_id === cid && x.module_id === mid && x.team === m.team);
      if (d) Object.assign(d, {url, status: d.status === 'accepted' ? 'accepted' : 'submitted', updated_at: iso(Date.now())});
      else s.deliverables.push({id: 'd' + Date.now(), cohort_id: cid, module_id: mid, team: m.team, url, status: 'submitted', faculty_comment: '', updated_at: iso(Date.now())});
      return delay();
    },
    myCertificates: async () => delay(s.certificates.filter(c => c.person_id === me.id && !c.revoked_at)),
    certificate: async code => delay(s.certificates.find(c => c.id === code && (c.person_id === me.id || teaches(c.cohort_id))) || null),

    teaching: async () => delay(s.cohorts.filter(c => teaches(c.id)).map(withOrg)),
    organisations: async () => delay([...s.orgs]),
    createOrganisation: async name => { if (!me.is_admin) fail('Not allowed'); const o = {id: 'o' + Date.now(), name}; s.orgs.push(o); return delay(o); },
    createCohort: async c => { if (!me.is_admin) fail('Not allowed'); const n = {...c, id: 'c' + Date.now(), status: 'planned'}; s.cohorts.push(n); return delay(n); },
    updateCohort: async (id, f) => { Object.assign(s.cohorts.find(c => c.id === id), f); return delay(); },
    saveSession: async x => {
      if (!teaches(x.cohort_id)) fail('Not allowed');
      if (x.join_url && !/^https:\/\//.test(x.join_url)) fail('The join link must start with https://');
      if (x.id) Object.assign(s.sessions.find(y => y.id === x.id), x); else s.sessions.push({...x, id: 's' + Date.now()});
      return delay();
    },
    deleteSession: async id => { s.sessions = s.sessions.filter(x => x.id !== id); return delay(); },
    attendance: async ids => delay(s.attendance.filter(a => ids.includes(a.session_id))),
    markAttendance: async (sid, pid, present) => {
      const a = s.attendance.find(x => x.session_id === sid && x.person_id === pid);
      if (a) a.present = present; else s.attendance.push({session_id: sid, person_id: pid, present});
      return delay();
    },
    reviewDeliverable: async (id, status, comment) => { Object.assign(s.deliverables.find(d => d.id === id), {status, faculty_comment: comment}); return delay(); },
    completion: async (cid, pid) => delay(completion(cid, pid)),
    issueCertificate: async (cid, pid, name) => {
      if (!completion(cid, pid).eligible) fail('Completion rule not met yet');
      const c = s.cohorts.find(x => x.id === cid);
      const fmt = d => new Date(d + 'T00:00:00Z').toLocaleDateString('en-GB', {day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC'});
      const code = 'NX-' + Math.random().toString(36).slice(2, 7).toUpperCase().padEnd(5, 'X') + '-' + Math.random().toString(36).slice(2, 7).toUpperCase().padEnd(5, 'X');
      const cert = {id: code, person_id: pid, cohort_id: cid, name_shown: name, programme: c.format, dates_text: c.starts_on === c.ends_on ? fmt(c.starts_on) : `${fmt(c.starts_on)} to ${fmt(c.ends_on)}`, issued_at: iso(Date.now()), revoked_at: null};
      s.certificates = s.certificates.filter(x => !(x.person_id === pid && x.cohort_id === cid)).concat(cert);
      return delay(cert);
    },
    cohortCertificates: async cid => delay(s.certificates.filter(c => c.cohort_id === cid)),
    sharedChecks: async ids => delay(ids.includes('u-p1') && s.members.find(m => m.person_id === 'u-p1')?.share_checks ? Object.values(s.checks).map(c => ({...c, person_id: 'u-p1'})) : []),
    invite: async (cid, people) => {
      const out = [];
      for (const p of people) {
        let pr = s.profiles.find(x => x.email === p.email);
        if (!pr) { pr = {id: 'u' + Math.random().toString(36).slice(2), email: p.email, full_name: p.name, job_title: ''}; s.profiles.push(pr); }
        s.members = s.members.filter(m => !(m.cohort_id === cid && m.person_id === pr.id)).concat({cohort_id: cid, person_id: pr.id, role: p.role, team: p.team || '', share_checks: false});
        out.push({email: p.email, ok: true, invited: true});
      }
      return delay(out);
    },
  };
}
