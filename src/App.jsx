import {useCallback, useEffect, useState} from 'react';
import {usePath, Link, match, navigate} from './router.jsx';
import {db, DEMO, CONFIG} from './data.js';
import {PREVIEW_BANNER, DISCLAIMER_EDUCATION, DISCLAIMER_NO_CERTIFICATION} from '../content/legal.js';
import {Home, Programmes, ModuleList, ModulePage, SelfAssessment} from './public.jsx';
import {SignIn, Dashboard, CohortView, CertificateView} from './learner.jsx';
import {FacultyHome, FacultyCohort} from './faculty.jsx';

const NAV = [
  ['/', 'The programme'],
  ['/programmes', 'Formats'],
  ['/modules', 'Six modules'],
  ['/self-assessment', 'Readiness self-assessment'],
];

function Masthead({path, me}) {
  const current = to => (to === '/' ? path === '/' : path.startsWith(to)) ? 'page' : undefined;
  return (
    <header className="nx-mast">
      <div className="nx-wrap">
        <div className="nx-mast__top"><span>Executive programmes · AI strategy, governance and change</span><span className="nx-hide-sm">For executive teams, general counsel and boards</span></div>
        <div className="nx-mast__main">
          <div>
            <Link to="/" className="nx-wordmark">NEXTEXECS</Link>
            <p className="nx-tagline">The executive academy for AI strategy, governance and organisational change</p>
          </div>
          <div className="nx-actions">
            {me ? <>
              {(me.is_admin || me.is_faculty) && <Link className="nx-btn nx-btn--ghost" to="/faculty">Faculty console</Link>}
              <Link className="nx-btn" to="/app">My programme</Link>
            </> : <Link className="nx-btn" to="/sign-in">Participant sign-in</Link>}
          </div>
        </div>
        <nav className="nx-nav" aria-label="Main">
          {NAV.map(([to, label]) => <Link key={to} to={to} aria-current={current(to)}>{label}</Link>)}
        </nav>
      </div>
    </header>
  );
}

function Footer() {
  return (
    <footer className="nx-foot">
      <div className="nx-wrap">
        <p>{DISCLAIMER_EDUCATION}</p>
        <p>{DISCLAIMER_NO_CERTIFICATION}</p>
        <p>© {new Date().getFullYear()} NextExecs · <a href="/privacy">Privacy</a> · <a href="/terms">Terms</a>{CONFIG.contactEmail && <> · <a href={'mailto:' + CONFIG.contactEmail}>{CONFIG.contactEmail}</a></>}</p>
      </div>
    </footer>
  );
}

export default function App() {
  const path = usePath();
  const [me, setMe] = useState(null);
  const [ready, setReady] = useState(false);

  const refresh = useCallback(async () => {
    try { setMe(db.signedIn() ? await db.me() : null); }
    catch { setMe(null); }
    setReady(true);
  }, []);
  useEffect(() => { db.init(refresh).then(refresh); }, [refresh]);

  const needSignIn = /^\/(app|faculty)/.test(path);
  useEffect(() => { if (ready && needSignIn && !me) navigate('/sign-in?next=' + encodeURIComponent(path), {replace: true}); }, [ready, needSignIn, me, path]);

  let page, p;
  if (path === '/') page = <Home />;
  else if (path === '/programmes') page = <Programmes />;
  else if (path === '/modules') page = <ModuleList />;
  else if ((p = match('/modules/:slug', path))) page = <ModulePage slug={p.slug} me={me} />;
  else if (path === '/self-assessment') page = <SelfAssessment />;
  else if (path === '/sign-in') page = <SignIn me={me} />;
  else if (needSignIn && !me) page = <p className="nx-muted">Loading…</p>;
  else if (path === '/app') page = <Dashboard me={me} onProfile={refresh} />;
  else if ((p = match('/app/cohort/:id', path))) page = <CohortView id={p.id} me={me} />;
  else if ((p = match('/app/certificate/:code', path))) page = <CertificateView code={p.code} />;
  else if (path === '/faculty') page = <FacultyHome me={me} />;
  else if ((p = match('/faculty/cohort/:id', path))) page = <FacultyCohort id={p.id} me={me} />;
  else page = <><p className="nx-kicker">Not found</p><h1 className="nx-h1">This page does not exist</h1><p><Link to="/">Back to the programme</Link></p></>;

  return (
    <>
      {!CONFIG.public && <div className="nx-preview" role="note">{PREVIEW_BANNER}{DEMO && ' Demo mode: sample data only.'}</div>}
      <Masthead path={path} me={me} />
      <main className="nx-wrap nx-page">{ready ? page : <p className="nx-muted">Loading…</p>}</main>
      <Footer />
    </>
  );
}
