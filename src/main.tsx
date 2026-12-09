import React from 'react';
import ReactDOM from 'react-dom/client';
import DevShell from './ui/DevShell';
import App from './ui/game/App';
import './ui/styles.css';
import './ui/game/game.css';

// The real game is the default; the engine debug shell stays reachable at #dev.
const Root = location.hash === '#dev' ? DevShell : App;
ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode><Root /></React.StrictMode>);
window.addEventListener('hashchange', () => location.reload());

// Offline support: register the service worker when the page is served over http(s).
if ('serviceWorker' in navigator && location.protocol.startsWith('http') && import.meta.env.PROD) {
  window.addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => { /* not allowed here */ }); });
}
