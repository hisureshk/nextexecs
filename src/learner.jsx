import {useEffect, useState} from 'react';
import {Link, navigate} from './router.jsx';
import {db, DEMO, CONFIG} from './data.js';
import {isPublicEmail, WORK_EMAIL_MESSAGE} from '../content/email-policy.js';
import {MODULES, moduleById} from '../content/modules.js';
import {DISCLAIMER_CERTIFICATE, DISCLAIMER_CLIENT_FILES, CERTIFICATE_TEXT} from '../content/legal.js';
import {fmtDate} from './public.jsx';

export const fmtWhen = iso => new Date(iso).toLocaleString('en-GB', {weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZoneName: 'short'});

// Loads data with an async function; returns [data, error, reload].
export function useLoad(fn, deps) {
  const [state, setState] = useState({data: null, error: ''});
  const [n, setN] = useState(0);
  useEffect(() => {
    let alive = true;
    fn().then(data => alive && setState({data, error: ''}), e => alive && setState({data: null, error: e.message || String(e)}));
    return () => { alive = false; };
  }, [...deps, n]);
  return [state.data, state.error, () => setN(x => x + 1)];
}

export function SignIn({me}) {
  const next = new URLSearchParams(location.search).get('next') || '/app';
  const [email, setEmail] = useState('');
  const [state, setState] = useState({sent: false, error: '', busy: false});
  useEffect(() => { if (me) navigate(next.startsWith('/') ? next : '/app', {replace: true}); }, [me]);
  if (DEMO) {
    return (
      <>
        <p className="nx-kicker">Demo mode</p>
        <h1 className="nx-h1">Choose a demo person</h1>
        <p className="nx-lede">No database is connected, so sign-in uses sample people and a sample cohort. Nothing you do here is saved.</p>
        <div className="nx-actions">
          <button className="nx-btn" onClick={() => db.signInAs('participant')}>Participant (Jordan Reyes)</button>
          <button className="nx-btn nx-btn--ghost" onClick={() => db.signInAs('faculty')}>Faculty</button>
          <button className="nx-btn nx-btn--ghost" onClick={() => db.signInAs('admin')}>Administrator</button>
        </div>
      </>
    );
  }
  const send = async e => {
    e.preventDefault();
    if (!CONFIG.allowPublicEmails && isPublicEmail(email)) { setState({sent: false, error: WORK_EMAIL_MESSAGE, busy: false}); return; }
    setState({sent: false, error: '', busy: true});
    try { await db.sendSignInLink(email.trim()); setState({sent: true, error: '', busy: false}); }
    catch (err) {
      const msg = CONFIG.allowPublicEmails
        ? 'We could not send a link: ' + (err?.message || 'unknown error') + '. If this says sign-ups are not allowed, turn on new sign-ups in Supabase.'
        : 'We could not send a link to that address. Use the email your organisation registered for the programme.';
      setState({sent: false, error: msg, busy: false});
    }
  };
  return (
    <>
      <p className="nx-kicker">Participants and faculty</p>
      <h1 className="nx-h1">Sign in</h1>
      <p className="nx-lede">Enter the work email your organisation registered. We will email you a one-time sign-in link.</p>
      {state.sent ? <p className="nx-ok">Check your inbox for a link from NextExecs. It works once and expires soon.</p> : (
        <form className="nx-form" onSubmit={send}>
          <label className="nx-field"><span>Work email</span><input className="nx-input" type="email" required autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} /></label>
          {state.error && <p className="nx-error">{state.error}</p>}
          <div className="nx-actions"><button className="nx-btn" disabled={state.busy}>Email me a sign-in link</button></div>
        </form>
      )}
      <p className="nx-fine">{CONFIG.allowPublicEmails
        ? 'Testing mode: any email address can sign in and create an account. You will see a cohort once faculty add you to it.'
        : 'Accounts are created when your organisation\'s programme is set up; there is no public sign-up.'} See the <a href="/privacy">privacy notice</a>.</p>
    </>
  );
}

function Profile({me, onSaved}) {
  const [f, setF] = useState({full_name: me.full_name || '', job_title: me.job_title || ''});
  const [msg, setMsg] = useState('');
  const save = async e => {
    e.preventDefault();
    try { await db.updateMe({full_name: f.full_name.trim().slice(0, 120), job_title: f.job_title.trim().slice(0, 120)}); setMsg('Saved.'); onSaved(); }
    catch (err) { setMsg(err.message); }
  };
  return (
    <form className="nx-form nx-form--row" onSubmit={save}>
      <label className="nx-field"><span>Name (as on your certificate)</span><input className="nx-input" value={f.full_name} maxLength={120} onChange={e => setF({...f, full_name: e.target.value})} /></label>
      <label className="nx-field"><span>Job title</span><input className="nx-input" value={f.job_title} maxLength={120} onChange={e => setF({...f, job_title: e.target.value})} /></label>
      <div className="nx-actions"><button className="nx-btn nx-btn--ghost">Save</button>{msg && <span className="nx-muted">{msg}</span>}</div>
    </form>
  );
}

export function Dashboard({me, onProfile}) {
  const [data, error] = useLoad(async () => {
    const [memberships, progress, certs] = await Promise.all([db.myMemberships(), db.progress(), db.myCertificates()]);
    return {memberships, progress, certs};
  }, []);
  if (error) return <p className="nx-error">{error}</p>;
  if (!data) return <p className="nx-muted">Loading…</p>;
  const {memberships, progress, certs} = data;
  return (
    <>
      <p className="nx-kicker">My programme</p>
      <h1 className="nx-h1">Welcome{me.full_name ? ', ' + me.full_name.split(' ')[0] : ''}</h1>
      <div className="nx-actions"><button className="nx-btn nx-btn--ghost nx-btn--small" onClick={() => db.signOut().then(() => navigate('/'))}>Sign out</button></div>

      <section className="nx-section">
        <h2 className="nx-h2">Your cohorts</h2>
        {memberships.length === 0 && <p className="nx-muted">You have not been added to a cohort yet. Your programme coordinator will add you.</p>}
        <div className="nx-grid nx-grid--2">
          {memberships.map(m => (
            <Link key={m.cohort.id} to={'/app/cohort/' + m.cohort.id} className="nx-card nx-card--accent" style={{textDecoration: 'none', color: 'inherit'}}>
              <p className="nx-kicker">{m.cohort.organisation?.name} · {m.cohort.format === 'cohort' ? 'Six-week cohort' : 'Half-day workshop'}</p>
              <h3 className="nx-h3">{m.cohort.name}</h3>
              <p className="nx-muted">{fmtDate(m.cohort.starts_on)} to {fmtDate(m.cohort.ends_on)} · {m.role}{m.team ? ' · ' + m.team : ''}</p>
              <span>Schedule, join links and deliverables →</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="nx-section">
        <h2 className="nx-h2">Modules</h2>
        <div className="nx-scroll">
          <table className="nx-ledger">
            <thead><tr><th>Week</th><th>Module</th><th>Lessons</th><th>Knowledge check</th></tr></thead>
            <tbody>{MODULES.map(m => {
              const done = m.lessons.filter(l => progress.lessons.has(l.id)).length;
              const c = progress.checks[m.id];
              return (
                <tr key={m.id}>
                  <td className="nx-num">{String(m.week).padStart(2, '0')}</td>
                  <td><Link to={'/modules/' + m.slug}><b>{m.title}</b></Link></td>
                  <td style={{minWidth: 140}}>{done} of {m.lessons.length}<div className="nx-bar"><i style={{width: `${(done / m.lessons.length) * 100}%`}} /></div></td>
                  <td>{c ? `${c.score} of ${c.total}` : <span className="nx-muted">Not taken</span>}</td>
                </tr>
              );
            })}</tbody>
          </table>
        </div>
      </section>

      <section className="nx-section">
        <h2 className="nx-h2">Certificates</h2>
        {certs.length === 0 ? <p className="nx-muted">Certificates of completion are issued by faculty at the end of your programme.</p> :
          <ul>{certs.map(c => <li key={c.id}><Link to={'/app/certificate/' + c.id}>{c.programme === 'cohort' ? 'Six-week cohort' : 'Half-day workshop'}, {c.dates_text}</Link> · <span className="nx-mono">{c.id}</span></li>)}</ul>}
      </section>

      <section className="nx-section">
        <h2 className="nx-h2">Your details</h2>
        <Profile me={me} onSaved={onProfile} />
      </section>
    </>
  );
}

export function CohortView({id, me}) {
  const [data, error, reload] = useLoad(async () => {
    const [c, att] = await Promise.all([db.cohort(id), db.myAttendance()]);
    return {...c, att: Object.fromEntries(att.map(a => [a.session_id, a.present]))};
  }, [id]);
  if (error) return <p className="nx-error">{error}</p>;
  if (!data) return <p className="nx-muted">Loading…</p>;
  const {cohort, members, sessions, deliverables, att} = data;
  const mine = members.find(m => m.person_id === me.id);
  const isParticipant = mine?.role === 'participant';
  const mods = cohort.format === 'cohort' ? MODULES : MODULES.filter(m => ['m1', 'm2', 'm4'].includes(m.id));
  const teams = [...new Set(members.filter(m => m.role === 'participant').map(m => m.team))];
  return (
    <>
      <p className="nx-kicker"><Link to="/app">My programme</Link> · {cohort.organisation?.name}</p>
      <h1 className="nx-h1">{cohort.name}</h1>
      <p className="nx-muted">{fmtDate(cohort.starts_on)} to {fmtDate(cohort.ends_on)} · material: law as of {fmtDate(cohort.law_as_of)}</p>
      {(me.is_admin || mine?.role === 'faculty') && <p><Link to={'/faculty/cohort/' + id}>Open in the faculty console →</Link></p>}

      <section className="nx-section">
        <h2 className="nx-h2">Live sessions</h2>
        <div className="nx-scroll">
          <table className="nx-ledger">
            <thead><tr><th>When</th><th>Session</th><th>Join</th>{isParticipant && <th>Your attendance</th>}</tr></thead>
            <tbody>{sessions.map(s => {
              const past = new Date(s.starts_at).getTime() + s.duration_min * 60000 < Date.now();
              return (
                <tr key={s.id}>
                  <td className="nx-mono">{fmtWhen(s.starts_at)}<br /><span className="nx-muted">{s.duration_min} min</span></td>
                  <td><b>{s.title}</b>{s.module_id && <><br /><Link to={'/modules/' + moduleById(s.module_id).slug}>{moduleById(s.module_id).title}</Link></>}</td>
                  <td>{!past && s.join_url ? <a className="nx-btn nx-btn--small" href={s.join_url} target="_blank" rel="noopener noreferrer">Join</a> : <span className="nx-muted">{past ? 'Finished' : 'Link to follow'}</span>}</td>
                  {isParticipant && <td>{att[s.id] === true ? <span className="nx-pill nx-pill--ok">Present</span> : att[s.id] === false ? <span className="nx-pill">Absent</span> : <span className="nx-muted">–</span>}</td>}
                </tr>
              );
            })}</tbody>
          </table>
        </div>
      </section>

      <section className="nx-section">
        <h2 className="nx-h2">Team deliverables</h2>
        <p className="nx-note">{DISCLAIMER_CLIENT_FILES}</p>
        {(isParticipant ? [mine.team] : teams).map(team => (
          <div key={team} style={{marginTop: 20}}>
            <p className="nx-kicker">{team || 'Your team'}</p>
            <div className="nx-scroll">
              <table className="nx-ledger">
                <thead><tr><th>Module</th><th>Deliverable</th><th>Link and status</th><th>Faculty comment</th></tr></thead>
                <tbody>{mods.map(m => {
                  const d = deliverables.find(x => x.module_id === m.id && x.team === team);
                  return (
                    <tr key={m.id}>
                      <td className="nx-num">{String(m.week).padStart(2, '0')}</td>
                      <td>{m.deliverable.title}</td>
                      <td style={{minWidth: 260}}>
                        {d && <p><a href={d.url} target="_blank" rel="noopener noreferrer">Open your file</a> <StatusPill status={d.status} /></p>}
                        {isParticipant && <DeliverableForm cohortId={id} moduleId={m.id} current={d?.url} onSaved={reload} />}
                        {!d && !isParticipant && <span className="nx-muted">Not yet submitted</span>}
                      </td>
                      <td>{d?.faculty_comment || <span className="nx-muted">–</span>}</td>
                    </tr>
                  );
                })}</tbody>
              </table>
            </div>
          </div>
        ))}
      </section>

      {isParticipant && (
        <section className="nx-section">
          <h2 className="nx-h2">Sharing</h2>
          <label className="nx-choice" style={{maxWidth: 720}}>
            <input type="checkbox" checked={!!mine.share_checks} onChange={e => db.setShareChecks(id, e.target.checked).then(reload)} />
            <span>Let this cohort's faculty see my knowledge-check results. Sponsors never see individual results. You can change this at any time.</span>
          </label>
        </section>
      )}

      <section className="nx-section">
        <h2 className="nx-h2">Who is in this cohort</h2>
        <div className="nx-scroll">
          <table className="nx-ledger">
            <thead><tr><th>Name</th><th>Job title</th><th>Role</th><th>Team</th></tr></thead>
            <tbody>{members.map(m => <tr key={m.person_id}><td>{m.person?.full_name || m.person?.email}</td><td>{m.person?.job_title}</td><td>{m.role}</td><td>{m.team}</td></tr>)}</tbody>
          </table>
        </div>
      </section>
    </>
  );
}

export const StatusPill = ({status}) => <span className={'nx-pill ' + (status === 'accepted' ? 'nx-pill--ok' : status === 'commented' ? 'nx-pill--claret' : '')}>{status === 'commented' ? 'Faculty commented' : status}</span>;

function DeliverableForm({cohortId, moduleId, current, onSaved}) {
  const [url, setUrl] = useState(current || '');
  const [msg, setMsg] = useState('');
  const save = async e => {
    e.preventDefault();
    try { await db.submitDeliverable(cohortId, moduleId, url.trim()); setMsg(''); onSaved(); }
    catch (err) { setMsg(err.message); }
  };
  return (
    <form onSubmit={save} style={{display: 'flex', gap: 6, flexWrap: 'wrap'}}>
      <input className="nx-input" style={{flex: '1 1 180px'}} type="url" required pattern="https://.*" placeholder="https:// link to your file" value={url} onChange={e => setUrl(e.target.value)} aria-label="Link to your team's file" />
      <button className="nx-btn nx-btn--small">{current ? 'Update' : 'Submit'}</button>
      {msg && <p className="nx-error" style={{flexBasis: '100%'}}>{msg}</p>}
    </form>
  );
}

// Lessons, knowledge check and template for a signed-in participant (inside the module page).
export function ModuleLearning({m}) {
  const [progress, error, reload] = useLoad(() => db.progress(), [m.id]);
  const [tab, setTab] = useState(m.lessons[0].id);
  if (error) return <p className="nx-error">{error}</p>;
  if (!progress) return <p className="nx-muted">Loading…</p>;
  const lesson = m.lessons.find(l => l.id === tab);
  return (
    <section className="nx-section">
      <p className="nx-kicker">Pre-work</p>
      <div className="nx-tabs" role="tablist">
        {m.lessons.map(l => <button key={l.id} role="tab" aria-selected={tab === l.id} onClick={() => setTab(l.id)}>{progress.lessons.has(l.id) ? '✓ ' : ''}{l.title}</button>)}
        <button role="tab" aria-selected={tab === 'check'} onClick={() => setTab('check')}>{progress.checks[m.id] ? '✓ ' : ''}Knowledge check</button>
        <button role="tab" aria-selected={tab === 'template'} onClick={() => setTab('template')}>Template</button>
        <button role="tab" aria-selected={tab === 'live'} onClick={() => setTab('live')}>Live session</button>
      </div>
      {lesson && (
        <div className="nx-lesson">
          <p className="nx-kicker">{lesson.kind === 'video' ? 'Video lesson' : 'Reading'} · {lesson.minutes} min</p>
          <h2 className="nx-h2">{lesson.title}</h2>
          {lesson.kind === 'video' && <div className="nx-video" style={{margin: '16px 0'}}>Video lesson to be recorded. The notes below cover the same ground.</div>}
          <div className="nx-prose" dangerouslySetInnerHTML={{__html: lesson.body}} />
          <div className="nx-actions" style={{marginTop: 20}}>
            {progress.lessons.has(lesson.id)
              ? <button className="nx-btn nx-btn--ghost" onClick={() => db.setLessonDone(lesson.id, false).then(reload)}>Mark as not done</button>
              : <button className="nx-btn" onClick={() => db.setLessonDone(lesson.id, true).then(reload)}>Mark as done</button>}
          </div>
        </div>
      )}
      {tab === 'check' && <Check m={m} previous={progress.checks[m.id]} onSaved={reload} />}
      {tab === 'template' && (
        <div className="nx-lesson">
          <p className="nx-kicker">Blank template</p>
          <h2 className="nx-h2">{m.deliverable.title}</h2>
          <p className="nx-muted">{m.deliverable.detail} Copy these headings into a document in your organisation's own workspace, then link it from your cohort page.</p>
          <ol>{m.deliverable.sections.map(s => <li key={s}>{s}</li>)}</ol>
          <p className="nx-fine">{DISCLAIMER_CLIENT_FILES}</p>
        </div>
      )}
      {tab === 'live' && <div className="nx-lesson"><p className="nx-kicker">Live session · 2.5 hours</p><ul>{m.live.map(l => <li key={l}>{l}</li>)}</ul></div>}
    </section>
  );
}

function Check({m, previous, onSaved}) {
  const [picked, setPicked] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const score = m.check.filter((q, i) => picked[i] === q.answer).length;
  const submit = async () => { setSubmitted(true); await db.saveCheck(m.id, score, m.check.length); onSaved(); };
  return (
    <div className="nx-lesson">
      <p className="nx-kicker">Knowledge check · {m.check.length} questions</p>
      {previous && !submitted && <p className="nx-muted">Last result: {previous.score} of {previous.total}. You can take it again.</p>}
      {m.check.map((q, i) => (
        <fieldset key={i} style={{border: 0, padding: 0, margin: '18px 0'}}>
          <legend><b>{i + 1}. {q.q}</b></legend>
          <div className="nx-choices" style={{marginTop: 8}}>
            {q.options.map((o, j) => (
              <label key={j} className="nx-choice">
                <input type="radio" name={`q${i}`} checked={picked[i] === j} disabled={submitted} onChange={() => setPicked(p => ({...p, [i]: j}))} />
                <span>{o}{submitted && j === q.answer && <b> ✓</b>}</span>
              </label>
            ))}
          </div>
          {submitted && <p className={picked[i] === q.answer ? 'nx-ok' : 'nx-note'} style={{marginTop: 8}}>{q.why}</p>}
        </fieldset>
      ))}
      {!submitted
        ? <button className="nx-btn" disabled={Object.keys(picked).length < m.check.length} onClick={submit}>Check my answers</button>
        : <div className="nx-actions"><b>{score} of {m.check.length}</b><button className="nx-btn nx-btn--ghost" onClick={() => { setPicked({}); setSubmitted(false); }}>Try again</button></div>}
    </div>
  );
}

export function CertificateView({code}) {
  const [c, error] = useLoad(() => db.certificate(code), [code]);
  if (error) return <p className="nx-error">{error}</p>;
  if (c === null) return <p className="nx-muted">Loading…</p>;
  if (!c) return <p>Certificate not found.</p>;
  const text = CERTIFICATE_TEXT[c.programme].replace('{name}', '').replace('{dates}', c.dates_text).trim();
  const verify = location.origin + '/verify/' + c.id;
  return (
    <>
      <div className="nx-actions nx-noprint" style={{marginBottom: 20}}>
        <button className="nx-btn" onClick={() => window.print()}>Print or save as PDF</button>
        <a className="nx-btn nx-btn--ghost" href={'/verify/' + c.id} target="_blank" rel="noopener">Public verification page</a>
      </div>
      <div className="nx-cert">
        <p className="nx-kicker">Certificate of completion</p>
        <p className="nx-wordmark" style={{fontSize: 28}}>NEXTEXECS</p>
        <p className="nx-cert__name">{c.name_shown}</p>
        <p style={{fontSize: 18}}>{text}</p>
        <p className="nx-fine" style={{margin: '0 auto'}}>{DISCLAIMER_CERTIFICATE}</p>
        <p className="nx-mono" style={{fontSize: 12}}>Certificate {c.id} · verify at {verify}</p>
      </div>
    </>
  );
}
