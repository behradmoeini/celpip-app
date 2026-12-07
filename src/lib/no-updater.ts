// Stands in for @capgo/capacitor-updater in the Google Play build (vite.config.ts aliases it there), so no
// self-update code ships to Play. update.ts never calls it in that build.
const off = () => Promise.reject(new Error('Self-update is not part of the Google Play build'));
export const CapacitorUpdater = { notifyAppReady: off, download: off, next: off, set: off };
