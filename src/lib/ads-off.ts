// Stands in for ads.ts outside the Google Play build (vite.config.ts aliases "@ads" here), so the web build and the
// sideload APK contain no ad code at all.
export async function initAds(): Promise<void> { /* no ads */ }
export async function showPrivacyOptions(): Promise<void> { /* no ads */ }
