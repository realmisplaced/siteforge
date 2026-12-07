import { StrictMode, useCallback, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { api, type Meta } from './api';
import { Editor } from './Editor';
import { Home } from './Home';
import { Interview } from './Interview';
import './styles.css';
import { MetaContext, Toasts } from './ui';

type Route = { name: 'home' } | { name: 'new' } | { name: 'site'; id: string };

function parseRoute(): Route {
  const hash = location.hash.replace(/^#\/?/, '');
  if (hash === 'new') return { name: 'new' };
  const site = /^site\/([a-z0-9-]+)$/.exec(hash);
  if (site) return { name: 'site', id: site[1]! };
  return { name: 'home' };
}

function App() {
  const [meta, setMeta] = useState<Meta | null>(null);
  const [error, setError] = useState('');
  const [route, setRoute] = useState<Route>(parseRoute);

  useEffect(() => {
    api.meta().then(setMeta, (e) => setError(e.message));
    const onHash = () => setRoute(parseRoute());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const go = useCallback((to: string) => {
    location.hash = to;
  }, []);

  if (error) {
    return (
      <div className="empty">
        <h1>Siteforge could not start</h1>
        <p className="muted">{error}</p>
        <button className="btn primary big" onClick={() => location.reload()}>
          Try again
        </button>
      </div>
    );
  }
  if (!meta) return <div className="building"><div className="spinner" /></div>;

  return (
    <MetaContext.Provider value={meta}>
      {route.name === 'home' && <Home go={go} />}
      {route.name === 'new' && <Interview go={go} />}
      {route.name === 'site' && <Editor key={route.id} id={route.id} go={go} />}
    </MetaContext.Provider>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Toasts>
      <App />
    </Toasts>
  </StrictMode>,
);
