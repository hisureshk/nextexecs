// Faculty console: cohorts, sessions and join links, invitations, attendance, deliverable review,
// completion and certificates. Admins also create organisations and cohorts.
import {useState} from 'react';
import {Link} from './router.jsx';
import {db, DEMO, CONFIG} from './data.js';
import {MODULES, moduleById} from '../content/modules.js';
import {LAW_AS_OF} from '../content/legal.js';
import {useLoad, fmtWhen, StatusPill} from './learner.jsx';
import {fmtDate} from './public.jsx';
import {parsePeople} from './people.js';

export function FacultyHome({me}) {
  const [cohorts, error, reload] = useLoad(() => db.teaching(me), [me.id]);
  if (!me.is_admin && !me.is_faculty) return <p>This area is for NextExecs faculty and staff.</p>;
  if (error) return <p className="nx-error">{error}</p>;
  if (!cohorts) return <p className="nx-muted">Loading…</p>;
  return (
    <>
      <p className="nx-kicker">Faculty console</p>
      <h1 className="nx-h1">Cohorts</h1>
      {cohorts.length === 0 && <p className="nx-muted">{me.is_admin ? 'No cohorts yet. Create the first one below.' : 'You are not teaching a cohort yet. An administrator adds faculty to cohorts.'}</p>}
      <div className="nx-scroll">
        <table className="nx-ledger">
          <thead><tr><th>Cohort</th><th>Client</th><th>Format</th><th>Dates</th><th>Status</th></tr></thead>
          <tbody>{cohorts.map(c => (
            <tr key={c.id}><td><Link to={'/faculty/cohort/' + c.id}><b>{c.name}</b></Link></td><td>{c.organisation?.name}</td><td>{c.format === 'cohort' ? 'Six-week cohort' : 'Workshop'}</td><td>{fmtDate(c.starts_on)} to {fmtDate(c.ends_on)}</td><td><span className="nx-pill">{c.status}</span></td></tr>
          ))}</tbody>
        </table>
      </div>
      {me.is_admin && <NewCohort onCreated={reload} />}
    </>
  );
}

function NewCohort({onCreated}) {
  const [orgs, , reloadOrgs] = useLoad(() => db.organisations(), []);
  const [f, setF] = useState({org: '', newOrg: '', name: '', format: 'cohort', starts_on: '', ends_on: '', law_as_of: LAW_AS_OF});
  const [msg, setMsg] = useState({});
  const set = k => e => setF({...f, [k]: e.target.value});
  const create = async e => {
    e.preventDefault();
    try {
      let orgId = f.org;
      if (orgId === 'new') { orgId = (await db.createOrganisation(f.newOrg.trim())).id; reloadOrgs(); }
      if (!orgId) throw new Error('Choose or add the client organisation.');
      await db.createCohort({organisation_id: orgId, name: f.name.trim(), format: f.format, starts_on: f.starts_on, ends_on: f.format === 'workshop' ? f.starts_on : f.ends_on, law_as_of: f.law_as_of});
      setMsg({ok: 'Cohort created. Open it to add sessions and invite people.'});
      setF({...f, name: '', starts_on: '', ends_on: ''});
      onCreated();
    } catch (err) { setMsg({error: err.message}); }
  };
  return (
    <section className="nx-section">
      <h2 className="nx-h2">New cohort or workshop</h2>
      <p className="nx-muted">Create it once the client's statement of work is signed.</p>
      <form className="nx-form nx-form--row" onSubmit={create}>
        <label className="nx-field"><span>Client organisation</span>
          <select className="nx-select" value={f.org} onChange={set('org')} required>
            <option value="">Choose…</option>
            {(orgs || []).map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
            <option value="new">Add a new organisation…</option>
          </select>
        </label>
        {f.org === 'new' && <label className="nx-field"><span>New organisation name</span><input className="nx-input" required maxLength={160} value={f.newOrg} onChange={set('newOrg')} /></label>}
        <label className="nx-field"><span>Name</span><input className="nx-input" required maxLength={160} value={f.name} onChange={set('name')} placeholder="Client leadership cohort, spring 2027" /></label>
        <label className="nx-field"><span>Format</span><select className="nx-select" value={f.format} onChange={set('format')}><option value="cohort">Six-week cohort</option><option value="workshop">Half-day workshop</option></select></label>
        <label className="nx-field"><span>{f.format === 'workshop' ? 'Date' : 'Starts'}</span><input className="nx-input" type="date" required value={f.starts_on} onChange={set('starts_on')} /></label>
        {f.format === 'cohort' && <label className="nx-field"><span>Ends</span><input className="nx-input" type="date" required min={f.starts_on} value={f.ends_on} onChange={set('ends_on')} /></label>}
        <label className="nx-field"><span>Material: law as of</span><input className="nx-input" type="date" required value={f.law_as_of} onChange={set('law_as_of')} /></label>
        <div className="nx-actions"><button className="nx-btn">Create</button></div>
      </form>
      {msg.error && <p className="nx-error">{msg.error}</p>}
      {msg.ok && <p className="nx-ok">{msg.ok}</p>}
    </section>
  );
}

const TABS = [['sessions', 'Sessions'], ['people', 'People'], ['attendance', 'Attendance'], ['deliverables', 'Deliverables'], ['completion', 'Completion and certificates']];

export function FacultyCohort({id, me}) {
  const [tab, setTab] = useState('sessions');
  const [data, error, reload] = useLoad(async () => {
    const c = await db.cohort(id);
    const [att, certs, checks] = await Promise.all([
      db.attendance(c.sessions.map(s => s.id)), db.cohortCertificates(id),
      db.sharedChecks(c.members.filter(m => m.role === 'participant' && m.share_checks).map(m => m.person_id)),
    ]);
    return {...c, att, certs, checks};
  }, [id]);
  if (error) return <p className="nx-error">{error}</p>;
  if (!data) return <p className="nx-muted">Loading…</p>;
  const {cohort} = data;
  return (
    <>
      <p className="nx-kicker"><Link to="/faculty">Faculty console</Link> · {cohort.organisation?.name}</p>
      <h1 className="nx-h1">{cohort.name}</h1>
      <p className="nx-muted">{cohort.format === 'cohort' ? 'Six-week cohort' : 'Half-day workshop'} · {fmtDate(cohort.starts_on)} to {fmtDate(cohort.ends_on)} · law as of {fmtDate(cohort.law_as_of)} · <Link to={'/app/cohort/' + id}>participant view</Link></p>
      <div className="nx-tabs" role="tablist" style={{marginTop: 24}}>
        {TABS.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{l}</button>)}
      </div>
      <div style={{marginTop: 24}}>
        {tab === 'sessions' && <Sessions data={data} reload={reload} />}
        {tab === 'people' && <People data={data} me={me} reload={reload} />}
        {tab === 'attendance' && <Attendance data={data} reload={reload} />}
        {tab === 'deliverables' && <Deliverables data={data} reload={reload} />}
        {tab === 'completion' && <Completion data={data} reload={reload} />}
      </div>
    </>
  );
}

const participants = members => members.filter(m => m.role === 'participant').sort((a, b) => (a.team + a.person?.full_name).localeCompare(b.team + b.person?.full_name));

// datetime-local value in the browser's own time zone, and back.
const toLocalInput = iso => { const d = new Date(iso); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };

function Sessions({data, reload}) {
  const {cohort, sessions} = data;
  const blank = {title: '', module_id: '', starts_at: '', duration_min: cohort.format === 'cohort' ? 150 : 210, join_url: ''};
  const [f, setF] = useState(blank);
  const [msg, setMsg] = useState('');
  const set = k => e => setF({...f, [k]: e.target.value});
  const save = async e => {
    e.preventDefault();
    try {
      await db.saveSession({...(f.id ? {id: f.id} : {}), cohort_id: cohort.id, title: f.title.trim(), module_id: f.module_id || null,
        starts_at: new Date(f.starts_at).toISOString(), duration_min: Number(f.duration_min), join_url: f.join_url.trim() || null});
      setF(blank); setMsg(''); reload();
    } catch (err) { setMsg(err.message); }
  };
  const addWeekly = async () => {
    if (!f.starts_at) { setMsg('Set the date and time of the first session, then press this again.'); return; }
    try {
      const first = new Date(f.starts_at);
      for (const m of MODULES) await db.saveSession({cohort_id: cohort.id, title: `Week ${m.week}: ${m.session}`, module_id: m.id, starts_at: new Date(first.getTime() + (m.week - 1) * 7 * 86400000).toISOString(), duration_min: 150, join_url: f.join_url.trim() || null});
      setF(blank); setMsg(''); reload();
    } catch (err) { setMsg(err.message); }
  };
  return (
    <>
      <div className="nx-scroll">
        <table className="nx-ledger">
          <thead><tr><th>When</th><th>Session</th><th>Join link</th><th></th></tr></thead>
          <tbody>
            {sessions.length === 0 && <tr><td colSpan={4} className="nx-muted">No sessions yet.</td></tr>}
            {sessions.map(s => (
              <tr key={s.id}>
                <td className="nx-mono">{fmtWhen(s.starts_at)}<br /><span className="nx-muted">{s.duration_min} min</span></td>
                <td><b>{s.title}</b>{s.module_id && <><br /><span className="nx-muted">{moduleById(s.module_id).title}</span></>}</td>
                <td style={{wordBreak: 'break-all'}}>{s.join_url ? <a href={s.join_url} target="_blank" rel="noopener noreferrer">{s.join_url}</a> : <span className="nx-muted">None yet</span>}</td>
                <td><div className="nx-actions">
                  <button className="nx-btn nx-btn--ghost nx-btn--small" onClick={() => setF({id: s.id, title: s.title, module_id: s.module_id || '', starts_at: toLocalInput(s.starts_at), duration_min: s.duration_min, join_url: s.join_url || ''})}>Edit</button>
                  <button className="nx-btn nx-btn--ghost nx-btn--small" onClick={() => confirm('Delete this session and its attendance records?') && db.deleteSession(s.id).then(reload)}>Delete</button>
                </div></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <h2 className="nx-h3" style={{marginTop: 32}}>{f.id ? 'Edit session' : 'Add a session'}</h2>
      <p className="nx-muted">Times are in your time zone ({Intl.DateTimeFormat().resolvedOptions().timeZone}); participants see them in theirs. Create the meeting in Zoom and paste its link.</p>
      <form className="nx-form nx-form--row" onSubmit={save} style={{marginTop: 12}}>
        <label className="nx-field"><span>Title</span><input className="nx-input" required maxLength={160} value={f.title} onChange={set('title')} /></label>
        <label className="nx-field"><span>Module</span><select className="nx-select" value={f.module_id} onChange={set('module_id')}><option value="">None</option>{MODULES.map(m => <option key={m.id} value={m.id}>{m.week}. {m.title}</option>)}</select></label>
        <label className="nx-field"><span>Starts</span><input className="nx-input" type="datetime-local" required value={f.starts_at} onChange={set('starts_at')} /></label>
        <label className="nx-field"><span>Minutes</span><input className="nx-input" type="number" min={15} max={480} required value={f.duration_min} onChange={set('duration_min')} /></label>
        <label className="nx-field"><span>Zoom link</span><input className="nx-input" type="url" pattern="https://.*" placeholder="https://…" value={f.join_url} onChange={set('join_url')} /></label>
        <div className="nx-actions">
          <button className="nx-btn">{f.id ? 'Save' : 'Add'}</button>
          {f.id && <button type="button" className="nx-btn nx-btn--ghost" onClick={() => setF(blank)}>Cancel</button>}
        </div>
      </form>
      {cohort.format === 'cohort' && !f.id && sessions.length === 0 && (
        <p style={{marginTop: 12}}><button className="nx-btn nx-btn--ghost nx-btn--small" onClick={addWeekly}>Add all six weekly sessions from the start time above</button></p>
      )}
      {msg && <p className="nx-error">{msg}</p>}
    </>
  );
}

function People({data, me, reload}) {
  const {cohort, members} = data;
  const [text, setText] = useState('');
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const send = async e => {
    e.preventDefault();
    setBusy(true);
    try { setResult({rows: await db.invite(cohort.id, parsePeople(text))}); setText(''); reload(); }
    catch (err) { setResult({error: err.message}); }
    setBusy(false);
  };
  return (
    <>
      <div className="nx-scroll">
        <table className="nx-ledger">
          <thead><tr><th>Name</th><th>Email</th><th>Job title</th><th>Role</th><th>Team</th><th>Shares checks</th></tr></thead>
          <tbody>{members.map(m => <tr key={m.person_id}><td>{m.person?.full_name}</td><td>{m.person?.email}</td><td>{m.person?.job_title}</td><td>{m.role}</td><td>{m.team}</td><td>{m.role === 'participant' ? (m.share_checks ? 'Yes' : 'No') : ''}</td></tr>)}</tbody>
        </table>
      </div>
      <h2 className="nx-h3" style={{marginTop: 32}}>Invite people</h2>
      <p className="nx-muted">Paste one person per line: <span className="nx-mono">email, name, role, team</span>. Role is participant (the default) or sponsor{me.is_admin ? ', or faculty' : ''}. You can paste straight from a spreadsheet. New people get an email with a sign-in link{DEMO ? ' (not in demo mode)' : ''}. {CONFIG.allowPublicEmails ? 'Testing mode: personal addresses such as Gmail and Yahoo are accepted.' : 'Use work addresses; personal ones such as Gmail and Yahoo are refused.'}</p>
      <form className="nx-form" onSubmit={send} style={{maxWidth: 760}}>
        <textarea className="nx-textarea" required value={text} onChange={e => setText(e.target.value)} placeholder={'jo@client.com, Jo Smith, participant, Team A\nsam@client.com, Sam Jones, sponsor'} />
        <div className="nx-actions"><button className="nx-btn" disabled={busy}>Add to cohort</button></div>
      </form>
      {result?.error && <p className="nx-error">{result.error}</p>}
      {result?.rows && <ul>{result.rows.map(r => <li key={r.email}>{r.email}: {r.ok ? (r.invited ? 'invited' : 'added') : 'failed, ' + r.error}</li>)}</ul>}
    </>
  );
}

function Attendance({data, reload}) {
  const {sessions, members, att} = data;
  const people = participants(members);
  const val = (s, p) => att.find(a => a.session_id === s && a.person_id === p)?.present;
  const [err, setErr] = useState('');
  const mark = (s, p, present) => db.markAttendance(s, p, present).then(reload, e => setErr(e.message));
  if (!sessions.length) return <p className="nx-muted">Add sessions first.</p>;
  return (
    <>
      <p className="nx-muted">Tap a cell to cycle present, absent. Attendance counts towards the certificate of completion.</p>
      {err && <p className="nx-error">{err}</p>}
      <div className="nx-scroll">
        <table className="nx-ledger">
          <thead><tr><th>Participant</th>{sessions.map((s, i) => <th key={s.id} title={s.title}>{s.module_id ? 'Wk ' + moduleById(s.module_id).week : 'S' + (i + 1)}</th>)}</tr></thead>
          <tbody>{people.map(p => (
            <tr key={p.person_id}>
              <td>{p.person?.full_name || p.person?.email}<br /><span className="nx-muted">{p.team}</span></td>
              {sessions.map(s => {
                const v = val(s.id, p.person_id);
                return <td key={s.id}><button className={'nx-btn nx-btn--small ' + (v === true ? '' : 'nx-btn--ghost')} aria-label={`${p.person?.full_name}, ${s.title}: ${v === true ? 'present' : v === false ? 'absent' : 'not marked'}`} onClick={() => mark(s.id, p.person_id, v !== true)}>{v === true ? 'Present' : v === false ? 'Absent' : 'Mark'}</button></td>;
              })}
            </tr>
          ))}</tbody>
        </table>
      </div>
    </>
  );
}

function Deliverables({data, reload}) {
  const {deliverables} = data;
  const [drafts, setDrafts] = useState({});
  const [err, setErr] = useState('');
  const review = (d, status) => db.reviewDeliverable(d.id, status, drafts[d.id] ?? d.faculty_comment).then(reload, e => setErr(e.message));
  if (!deliverables.length) return <p className="nx-muted">No deliverables submitted yet.</p>;
  return (
    <>
      <p className="nx-muted">Links open the team's own files; their content is never stored here.</p>
      {err && <p className="nx-error">{err}</p>}
      <div className="nx-scroll">
        <table className="nx-ledger">
          <thead><tr><th>Team</th><th>Module</th><th>Link</th><th>Comment</th><th></th></tr></thead>
          <tbody>{[...deliverables].sort((a, b) => (a.team + a.module_id).localeCompare(b.team + b.module_id)).map(d => (
            <tr key={d.id}>
              <td>{d.team}</td>
              <td>{moduleById(d.module_id).deliverable.title}<br /><StatusPill status={d.status} /></td>
              <td><a href={d.url} target="_blank" rel="noopener noreferrer">Open</a></td>
              <td style={{minWidth: 240}}><textarea className="nx-input" rows={3} maxLength={4000} value={drafts[d.id] ?? d.faculty_comment} onChange={e => setDrafts({...drafts, [d.id]: e.target.value})} aria-label={`Comment for ${d.team}`} /></td>
              <td><div className="nx-actions"><button className="nx-btn nx-btn--ghost nx-btn--small" onClick={() => review(d, 'commented')}>Send comment</button><button className="nx-btn nx-btn--small" onClick={() => review(d, 'accepted')}>Accept</button></div></td>
            </tr>
          ))}</tbody>
        </table>
      </div>
    </>
  );
}

function Completion({data, reload}) {
  const {cohort, members, certs, checks} = data;
  const people = participants(members);
  const [status, error] = useLoad(async () => Object.fromEntries(await Promise.all(people.map(async p => [p.person_id, await db.completion(cohort.id, p.person_id)]))), [data]);
  const [err, setErr] = useState('');
  const issue = p => db.issueCertificate(cohort.id, p.person_id, p.person?.full_name || p.person?.email).then(reload, e => setErr(e.message));
  if (error) return <p className="nx-error">{error}</p>;
  if (!status) return <p className="nx-muted">Loading…</p>;
  return (
    <>
      <p className="nx-muted">{cohort.format === 'cohort'
        ? 'Rule: attend all but at most one of the live sessions held so far, and the team has submitted a deliverable for every module with a session.'
        : 'Rule: attended the workshop.'} The certificate shows the name in the participant's profile; ask them to check it first.</p>
      {err && <p className="nx-error">{err}</p>}
      <div className="nx-scroll">
        <table className="nx-ledger">
          <thead><tr><th>Participant</th><th>Sessions</th>{cohort.format === 'cohort' && <th>Team deliverables</th>}<th>Checks (if shared)</th><th>Certificate</th></tr></thead>
          <tbody>{people.map(p => {
            const s = status[p.person_id] || {};
            const cert = certs.find(c => c.person_id === p.person_id && !c.revoked_at);
            const mine = checks.filter(c => c.person_id === p.person_id);
            return (
              <tr key={p.person_id}>
                <td>{p.person?.full_name || p.person?.email}<br /><span className="nx-muted">{p.team}</span></td>
                <td>{s.sessions_attended} of {s.sessions_total}</td>
                {cohort.format === 'cohort' && <td>{s.deliverables_in} of {s.deliverables_due}</td>}
                <td>{p.share_checks ? (mine.length ? mine.map(c => `M${c.module_id.slice(1)} ${c.score}/${c.total}`).join(', ') : 'None yet') : <span className="nx-muted">Not shared</span>}</td>
                <td>{cert
                  ? <><span className="nx-mono">{cert.id}</span><br /><Link to={'/app/certificate/' + cert.id}>View</Link></>
                  : s.eligible ? <button className="nx-btn nx-btn--small" onClick={() => issue(p)}>Issue certificate</button> : <span className="nx-muted">Not yet eligible</span>}</td>
              </tr>
            );
          })}</tbody>
        </table>
      </div>
    </>
  );
}
