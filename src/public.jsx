import {useState} from 'react';
import {Link} from './router.jsx';
import {CONFIG} from './data.js';
import {MODULES, moduleBySlug, moduleById} from '../content/modules.js';
import {caseById} from '../content/cases.js';
import {FORMATS, ROLES, WORKSHOP_AGENDA, WEEKLY_RHYTHM} from '../content/programmes.js';
import {THEMES, SCALE, recommend} from '../content/assessment.js';
import {DISCLAIMER_EDUCATION, DISCLAIMER_FICTIONAL, DISCLAIMER_ASSESSMENT, DISCLAIMER_NO_CERTIFICATION, LAW_AS_OF} from '../content/legal.js';
import {ModuleLearning} from './learner.jsx';

export const fmtDate = d => new Date(String(d).length === 10 ? d + 'T00:00:00Z' : d).toLocaleDateString('en-GB', {day: 'numeric', month: 'long', year: 'numeric', timeZone: String(d).length === 10 ? 'UTC' : undefined});

function Enquire({label = 'Talk to us about a private cohort'}) {
  return CONFIG.contactEmail
    ? <a className="nx-btn" href={`mailto:${CONFIG.contactEmail}?subject=${encodeURIComponent('NextExecs private programme')}`}>{label}</a>
    : <Link className="nx-btn" to="/programmes">See the formats</Link>;
}

export function Home() {
  return (
    <>
      <section className="nx-hero">
        <div>
          <p className="nx-kicker">Private programmes for executive teams</p>
          <h1 className="nx-h1">Decide where AI earns its keep, and govern it without slowing the business down.</h1>
          <p className="nx-lede">A half-day workshop for the executive committee and board, or a six-week cohort for the leaders who run the work. Six modules, original case studies, and your team leaves with its own governance documents.</p>
          <div className="nx-actions"><Enquire /><Link className="nx-btn nx-btn--ghost" to="/self-assessment">Take the readiness self-assessment</Link></div>
        </div>
        <aside>
          <p className="nx-kicker">How it works</p>
          <p><b>Companies book a private cohort</b> for their own leaders. Every session is live with faculty; pre-work, cases and templates sit on this platform.</p>
          <p><b>Your material stays yours.</b> Teams draft in their own organisation's files; we hold blank templates only.</p>
          <p><b>Law is dated.</b> Every page that states a law shows when it was last checked and where it comes from.</p>
          <p className="nx-law">Law as of {fmtDate(LAW_AS_OF)}</p>
        </aside>
      </section>

      <section className="nx-section">
        <p className="nx-kicker">The curriculum</p>
        <h2 className="nx-h2">Six modules, from portfolio to board roadmap</h2>
        <ModuleLedger />
      </section>

      <section className="nx-section">
        <p className="nx-kicker">Two formats</p>
        <div className="nx-grid nx-grid--2">
          {Object.values(FORMATS).map(f => <FormatCard key={f.id} f={f} />)}
        </div>
      </section>

      <section className="nx-section">
        <p className="nx-kicker">Find your starting point</p>
        <h2 className="nx-h2">Pick your role</h2>
        <RolePicker />
      </section>
    </>
  );
}

function ModuleLedger() {
  return (
    <div className="nx-scroll">
      <table className="nx-ledger">
        <thead><tr><th>Week</th><th>Module</th><th>Case study</th><th>Your team leaves with</th></tr></thead>
        <tbody>
          {MODULES.map(m => (
            <tr key={m.id}>
              <td className="nx-num">{String(m.week).padStart(2, '0')}</td>
              <td><Link to={'/modules/' + m.slug}><b>{m.title}</b></Link><br /><span className="nx-muted">{m.summary}</span>{m.law && <><br /><span className="nx-law">Law as of {fmtDate(m.lawAsOf)}</span></>}</td>
              <td>{m.caseId ? <>{caseById(m.caseId).name}<br /><span className="nx-fine">Fictional</span></> : 'Your own organisation'}</td>
              <td>{m.deliverable.title}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function FormatCard({f}) {
  return (
    <div className={'nx-card nx-card--accent'}>
      <p className="nx-kicker">{f.length}</p>
      <h3 className="nx-h3">{f.name}</h3>
      <dl className="nx-facts">
        <dt>Who</dt><dd>{f.who}</dd>
        <dt>How</dt><dd>{f.delivery}</dd>
        <dt>You leave with</dt><dd>{f.leave}</dd>
      </dl>
      <Link to="/programmes">Agenda and weekly rhythm →</Link>
    </div>
  );
}

function RolePicker() {
  const [role, setRole] = useState(ROLES[0].id);
  const r = ROLES.find(x => x.id === role);
  return (
    <div className="nx-grid nx-grid--2">
      <div className="nx-choices" role="group" aria-label="Your role">
        {ROLES.map(x => <button key={x.id} className="nx-choice" aria-pressed={x.id === role} onClick={() => setRole(x.id)}>{x.name}</button>)}
      </div>
      <div className="nx-card nx-card--navy" aria-live="polite">
        <p className="nx-kicker">Recommended for {r.name.toLowerCase()}</p>
        <h3 className="nx-h3">{FORMATS[r.format].name}</h3>
        <p>{r.why}</p>
        <p>Start with:</p>
        <ul>{r.modules.map(id => { const m = moduleById(id); return <li key={id}><Link to={'/modules/' + m.slug}>{m.title}</Link></li>; })}</ul>
      </div>
    </div>
  );
}

export function Programmes() {
  return (
    <>
      <p className="nx-kicker">Formats</p>
      <h1 className="nx-h1">A half-day workshop or a six-week cohort</h1>
      <p className="nx-lede">Both are delivered live online to one company's leaders at a time. Open cohorts for individuals will follow later.</p>
      <section className="nx-section">
        <div className="nx-grid nx-grid--2">{Object.values(FORMATS).map(f => <FormatCard key={f.id} f={f} />)}</div>
      </section>
      <section className="nx-section">
        <p className="nx-kicker">Half-day workshop · 3.5 hours</p>
        <h2 className="nx-h2">Agenda</h2>
        <p className="nx-muted">Before: 20 minutes on the platform. A short primer on AI risk terms, the readiness self-assessment, and one question: "What is the one AI decision this team keeps postponing?"</p>
        <div className="nx-scroll">
          <table className="nx-ledger">
            <thead><tr><th>Time</th><th>Segment</th><th>What happens</th></tr></thead>
            <tbody>{WORKSHOP_AGENDA.map(([t, s, w]) => <tr key={t}><td className="nx-mono">{t}</td><td><b>{s}</b></td><td>{w}</td></tr>)}</tbody>
          </table>
        </div>
        <p className="nx-muted">After: your 90-day action list as an editable document, the session recording if everyone consented, and an invitation to the six-week cohort.</p>
      </section>
      <section className="nx-section">
        <p className="nx-kicker">Six-week cohort · about 24 hours</p>
        <h2 className="nx-h2">The weekly rhythm</h2>
        <div className="nx-scroll">
          <table className="nx-ledger"><tbody>{WEEKLY_RHYTHM.map(([d, w]) => <tr key={d}><td className="nx-mono" style={{width: 200}}>{d}</td><td>{w}</td></tr>)}</tbody></table>
        </div>
        <ModuleLedger />
        <p className="nx-fine">Participants who attend at least five of six live sessions and whose team submits its deliverables receive a NextExecs certificate of completion. It records completion; it does not certify competence or compliance.</p>
        <div className="nx-actions"><Enquire /></div>
      </section>
    </>
  );
}

export function ModuleList() {
  return (
    <>
      <p className="nx-kicker">Curriculum</p>
      <h1 className="nx-h1">Six modules</h1>
      <p className="nx-lede">One module a week in the cohort. The half-day workshop draws on Modules 1, 2 and 4.</p>
      <div className="nx-grid nx-grid--3">
        {MODULES.map(m => (
          <Link key={m.id} to={'/modules/' + m.slug} className="nx-card nx-card--accent" style={{textDecoration: 'none', color: 'inherit'}}>
            <p className="nx-kicker">Module {m.week}</p>
            <h2 className="nx-h3">{m.title}</h2>
            <p className="nx-muted">{m.summary}</p>
            {m.law && <p className="nx-law">Law as of {fmtDate(m.lawAsOf)}</p>}
          </Link>
        ))}
      </div>
    </>
  );
}

export function ModulePage({slug, me}) {
  const m = moduleBySlug(slug);
  if (!m) return <p>Module not found. <Link to="/modules">All modules</Link></p>;
  const c = m.caseId && caseById(m.caseId);
  return (
    <>
      <p className="nx-kicker">Module {m.week} · {m.session}</p>
      <h1 className="nx-h1">{m.title}</h1>
      <p className="nx-lede">{m.summary}</p>
      <p className="nx-note">{DISCLAIMER_EDUCATION}</p>
      {m.law && <p className="nx-law">Law as of {fmtDate(m.lawAsOf)} · next review {fmtDate(m.nextReview)}</p>}

      <div className="nx-grid nx-grid--2" style={{marginTop: 32}}>
        <div className="nx-card">
          <p className="nx-kicker">By the end, participants can</p>
          <ul>{m.outcomes.map(o => <li key={o}>{o}</li>)}</ul>
        </div>
        <div className="nx-card">
          <p className="nx-kicker">Team deliverable</p>
          <h2 className="nx-h3">{m.deliverable.title}</h2>
          <p className="nx-muted">{m.deliverable.detail}</p>
        </div>
      </div>

      {me ? <ModuleLearning m={m} me={me} /> : (
        <section className="nx-section">
          <p className="nx-kicker">Live session · 2.5 hours</p>
          <ul>{m.live.map(l => <li key={l}>{l}</li>)}</ul>
          <p className="nx-muted">Lessons, readings, the knowledge check and templates open to participants once their cohort starts. <Link to="/sign-in">Participant sign-in</Link></p>
        </section>
      )}

      {c && (
        <section className="nx-section">
          <p className="nx-kicker">Case study · {c.sector}</p>
          <h2 className="nx-h2">{c.name}</h2>
          <p><b>Setting.</b> {c.setting}</p>
          <p><b>The dilemma.</b> {c.dilemma}</p>
          <p><b>Questions.</b></p>
          <ul>{c.questions.map(q => <li key={q}>{q}</li>)}</ul>
          <p className="nx-fine">{DISCLAIMER_FICTIONAL}</p>
        </section>
      )}

      {m.sources.length > 0 && (
        <section className="nx-section">
          <p className="nx-kicker">Sources · checked {fmtDate(m.lawAsOf)}</p>
          <ul>{m.sources.map(s => <li key={s.url}><a href={s.url} rel="noopener noreferrer" target="_blank">{s.label}</a></li>)}</ul>
          {m.id === 'm3' && <p className="nx-fine">{DISCLAIMER_NO_CERTIFICATION}</p>}
        </section>
      )}
    </>
  );
}

export function SelfAssessment() {
  const [answers, setAnswers] = useState({});
  const [done, setDone] = useState(false);
  const total = THEMES.reduce((n, t) => n + t.questions.length, 0);
  const answered = Object.keys(answers).length;
  const rec = done ? recommend(answers) : null;
  return (
    <>
      <p className="nx-kicker">Readiness self-assessment · about 5 minutes</p>
      <h1 className="nx-h1">Where does your organisation stand?</h1>
      <p className="nx-lede">Eighteen statements across the six modules. Your answers stay in this browser: nothing is sent to us or stored.</p>
      <p className="nx-note">{DISCLAIMER_ASSESSMENT} Law as of {fmtDate(LAW_AS_OF)}.</p>
      {!done ? (
        <>
          {THEMES.map((t, ti) => (
            <section key={t.name} className="nx-section">
              <p className="nx-kicker">{ti + 1} · {t.name}</p>
              {t.questions.map((q, qi) => {
                const k = `${ti}.${qi}`;
                return (
                  <fieldset key={k} style={{border: 0, padding: 0, margin: '0 0 18px'}}>
                    <legend style={{marginBottom: 8}}>{q}</legend>
                    <div className="nx-scale">
                      {SCALE.map((label, v) => <button key={v} type="button" aria-pressed={answers[k] === v} onClick={() => setAnswers(a => ({...a, [k]: v}))}>{label}</button>)}
                    </div>
                  </fieldset>
                );
              })}
            </section>
          ))}
          <div className="nx-actions">
            <button className="nx-btn" disabled={answered < total} onClick={() => { setDone(true); window.scrollTo(0, 0); }}>See my summary</button>
            <span className="nx-muted">{answered} of {total} answered</span>
          </div>
        </>
      ) : (
        <>
          <section className="nx-section">
            <h2 className="nx-h2">Your answers by theme</h2>
            <p className="nx-muted">This reflects only your own answers. It is a starting point for discussion, not a score.</p>
            <div className="nx-scroll">
              <table className="nx-ledger">
                <thead><tr><th>Theme</th><th>Your answers</th><th>A question to discuss</th></tr></thead>
                <tbody>{THEMES.map((t, i) => {
                  const l = rec.levels[i].level;
                  return (
                    <tr key={t.name}>
                      <td><Link to={'/modules/' + moduleById(t.module).slug}><b>{t.name}</b></Link></td>
                      <td style={{minWidth: 180}}><span>{SCALE[Math.round(l)]}</span><div className="nx-bar" aria-hidden="true"><i style={{width: `${(l / 3) * 100}%`}} /></div></td>
                      <td>{t.discuss}</td>
                    </tr>
                  );
                })}</tbody>
              </table>
            </div>
          </section>
          <section className="nx-section">
            <p className="nx-kicker">A suggested starting point</p>
            <h2 className="nx-h2">{FORMATS[rec.format].name}</h2>
            <p>Begin with the modules where your answers were least developed:</p>
            <ul>{rec.modules.map(id => { const m = moduleById(id); return <li key={id}><Link to={'/modules/' + m.slug}>{m.title}</Link></li>; })}</ul>
            <div className="nx-actions"><Enquire /><button className="nx-btn nx-btn--ghost" onClick={() => { setAnswers({}); setDone(false); }}>Start again</button><button className="nx-btn nx-btn--ghost" onClick={() => window.print()}>Print or save as PDF</button></div>
          </section>
        </>
      )}
    </>
  );
}
