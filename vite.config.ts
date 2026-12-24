import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { releaseInfo } from './scripts/release-notes.mjs';

/**
 * Writes the files the in-app updater reads:
 *   build.json    {web}: identifies this build; shipped inside the app
 *   version.json  {web, native, nativeName, apk, notes[], code, files[]}: the update index the app fetches from the website.
 * `files` lists every file of the app with its SHA-256, so an update downloads only files that changed.
 * `notes` are the lines of release-notes.md, shown before updating; `code` is a hash of the app's source, with which the
 * next release checks that the lines were rewritten (scripts/release-notes.mjs). Older apps ignore both.
 * `native` is the Android versionCode this build was made with; a newer one means a new APK is needed.
 */
function updateIndex(play: boolean) {
  const walk = (dir: string, base = dir): string[] => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name);
    return e.isDirectory() ? walk(full, base) : [path.relative(base, full).split(path.sep).join('/')];
  });
  const sha = (f: string) => createHash('sha256').update(fs.readFileSync(f)).digest('hex');
  return {
    name: 'update-index',
    apply: 'build' as const,
    closeBundle() {
      const out = path.resolve('dist');
      const skip = (f: string) => f === 'version.json' || f === 'build.json' || f === 'sw.js' || f.startsWith('workbox-') || f.endsWith('.apk');
      const files = walk(out).filter((f) => !skip(f)).sort().map((f) => ({ file_name: f, file_hash: sha(path.join(out, f)) }));
      const web = createHash('sha256').update(files.map((f) => `${f.file_name}:${f.file_hash}`).join('\n')).digest('hex').slice(0, 12);
      fs.writeFileSync(path.join(out, 'build.json'), JSON.stringify({ web }) + '\n');
      if (play) return; // the Play build is updated by the store: no update index
      files.push({ file_name: 'build.json', file_hash: sha(path.join(out, 'build.json')) });
      const gradle = fs.readFileSync(path.resolve('android/app/build.gradle'), 'utf8');
      const native = Number(/versionCode\s+(\d+)/.exec(gradle)?.[1] || 0);
      const nativeName = /versionName\s+"([^"]+)"/.exec(gradle)?.[1] || '';
      fs.writeFileSync(path.join(out, 'version.json'), JSON.stringify({ web, native, nativeName, apk: 'CELPIP-Coach.apk', built: new Date().toISOString(), ...releaseInfo(), files }) + '\n');
    },
  };
}

export default defineConfig(({ mode }) => ({
  base: './',
  // Google Play build: no self-update code at all (see src/lib/no-updater.ts).
  // "@ads" is the AdMob module in the Play build and a no-op everywhere else (see src/lib/ads.ts, ads-off.ts).
  resolve: {
    alias: mode === 'play'
      ? { '@ads': path.resolve('src/lib/ads.ts'), '@capgo/capacitor-updater': path.resolve('src/lib/no-updater.ts') }
      : { '@ads': path.resolve('src/lib/ads-off.ts') },
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: null, // registered manually in main.tsx (skipped inside the Android app)
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'CELPIP Coach',
        short_name: 'CELPIP Coach',
        description: 'Practice for CELPIP-General aimed at level 12',
        theme_color: '#0f1720',
        background_color: '#0f1720',
        display: 'standalone',
        start_url: './',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.includes('/audio/'),
            handler: 'CacheFirst',
            options: { cacheName: 'listening-audio', rangeRequests: true, expiration: { maxEntries: 600 } },
          },
        ],
      },
    }),
    updateIndex(mode === 'play'),
  ],
  build: { target: 'es2022', chunkSizeWarningLimit: 1500 },
}));
