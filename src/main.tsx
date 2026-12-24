import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { initStore } from './lib/store';
import { startSync } from './lib/account';
import { isNative } from './lib/tts';
import { goBack } from './ui/common';
import { confirmBuildWorks, startUpdateChecks } from './lib/update';
import { PLAY } from './lib/build';
import { startSync as startEvents } from './lib/sync';
import { initAds } from '@ads';
import { checkWhatsNew } from './lib/whatsNew';
import '@fontsource/fira-sans/latin-400.css';
import '@fontsource/fira-sans/latin-400-italic.css';
import '@fontsource/fira-sans/latin-500.css';
import '@fontsource/fira-sans/latin-700.css';
import './styles.css';

checkWhatsNew();
// Sync starts once the device copy is loaded, so a merge never runs against an empty list.
initStore().then(startSync);
startEvents();
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
if (PLAY) {
  // Google Play build: updates come from the store; ads instead of self-update.
  if (isNative) initAds().catch(() => undefined);
} else {
  void confirmBuildWorks();
  if (import.meta.env.PROD) startUpdateChecks();
}

// Offline support for the web version. The Android app ships its files inside the package.
if (!isNative && 'serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => undefined); });
}

// Android back button or gesture: go to the previous screen; on the home screen, send the app to the background.
if (isNative) {
  import('@capacitor/app').then(({ App }) => {
    App.addListener('backButton', () => {
      const open = document.querySelector<HTMLDialogElement>('dialog[open]');
      if (open) { open.close(); return; }
      const atHome = (window.location.hash.slice(1) || '/') === '/';
      if (atHome && !document.documentElement.classList.contains('focus')) App.minimizeApp();
      else goBack('/');
    });
  });
}
