// A small path router: real URLs (the server sends index.html for app routes, see server.mjs).
import {useEffect, useState} from 'react';

const subscribers = new Set();
export function navigate(to, {replace = false} = {}) {
  if (to === location.pathname + location.search) return;
  history[replace ? 'replaceState' : 'pushState'](null, '', to);
  subscribers.forEach(f => f());
  window.scrollTo(0, 0);
}
window.addEventListener('popstate', () => subscribers.forEach(f => f()));

export function usePath() {
  const [path, setPath] = useState(location.pathname);
  useEffect(() => {
    const f = () => setPath(location.pathname);
    subscribers.add(f);
    return () => subscribers.delete(f);
  }, []);
  return path.replace(/\/+$/, '') || '/';
}

export function Link({to, children, ...rest}) {
  const onClick = e => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    navigate(to);
  };
  return <a href={to} onClick={onClick} {...rest}>{children}</a>;
}

// Matches "/modules/:slug" style patterns; returns params or null.
export function match(pattern, path) {
  const p = pattern.split('/'), q = path.split('/');
  if (p.length !== q.length) return null;
  const params = {};
  for (let i = 0; i < p.length; i++) {
    if (p[i].startsWith(':')) params[p[i].slice(1)] = decodeURIComponent(q[i]);
    else if (p[i] !== q[i]) return null;
  }
  return params;
}
