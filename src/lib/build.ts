// Build-time switches. VITE_PLAY=1 (set by `npm run build:play`, see .env.play) makes the Google Play build:
// no self-update (updates come from the store) and AdMob ads. The web build and the sideload APK leave it unset.
export const PLAY = import.meta.env.VITE_PLAY === '1';
