import React from 'react';
import ReactDOM from 'react-dom/client';
import DevShell from './ui/DevShell';
import './ui/styles.css';

ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode><DevShell /></React.StrictMode>);

// Offline support: register the service worker when the page is served over http(s).
if ('serviceWorker' in navigator && location.protocol.startsWith('http') && import.meta.env.PROD) {
  window.addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => { /* not allowed here */ }); });
}
