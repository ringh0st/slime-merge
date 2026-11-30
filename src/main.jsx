import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/fredoka/400.css';
import '@fontsource/fredoka/500.css';
import '@fontsource/fredoka/600.css';
import '@fontsource/fredoka/700.css';
import '@fontsource/dm-sans/400.css';
import '@fontsource/dm-sans/500.css';
import '@fontsource/dm-sans/700.css';
import './styles.css';
import App from './App.jsx';
import { isNative, setupNative } from './native.js';
import { applyTheme, currentTheme } from './theme.js';
import { wearLook } from './looks.js';
import { loadNewerVersion } from './update.js';
import { startInsights } from './insights.js';
import { isStaging } from './stage.js';

// Before the first paint, so a night-mode player never sees a flash of light.
applyTheme(currentTheme());
// The slime look bought in the shop (palette and face extra), before anything is drawn.
wearLook();
setupNative();
// The staging copy says so on every screen, and keeps out of search results.
if (isStaging) {
  document.body.classList.add('staging');
  document.title = `TEST · ${document.title}`;
  document.head.insertAdjacentHTML('beforeend', '<meta name="robots" content="noindex" />');
}
// Anonymous counts for the owner's Insights (no names, accounts or ids; see insights.js).
startInsights();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);

// A phone may still hold an old copy of the page: load the published one if it is newer.
if (import.meta.env.PROD && !isNative) loadNewerVersion();

// Installable app: register the offline service worker in production builds.
// (Not needed inside the native app, which already ships its files.)
if (import.meta.env.PROD && !isNative && !isStaging && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
