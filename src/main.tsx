import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { initStore } from './lib/store';
import { isNative } from './lib/tts';
import './styles.css';

initStore();
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);

// Offline support for the web version. The Android app ships its files inside the package.
if (!isNative && 'serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => undefined); });
}
