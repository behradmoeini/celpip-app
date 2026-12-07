// Checks the bundled listening audio against its script with speech recognition (Whisper, on this machine).
// Each section is cut at its cue times and every turn is transcribed on its own; each question clip is transcribed whole.
// The score is the share of the script's words that appear, in order, in what was heard. Spelling variants and
// numbers written as digits lower it slightly, so read 90%+ as a pass and inspect anything printed below 80%.
// Usage: node verify-audio.mjs [setFilter]     e.g. node verify-audio.mjs s2
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { pipeline } from '@huggingface/transformers';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const filter = process.argv[2];
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'src/content/audio-manifest.json'), 'utf8'));
const parts = fs.readdirSync(path.join(root, 'src/content/seed')).filter((f) => f.startsWith('listening-'))
  .flatMap((f) => JSON.parse(fs.readFileSync(path.join(root, 'src/content/seed', f), 'utf8')).listening)
  .filter((p) => !filter || p.set === filter);
const words = (t) => t.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter(Boolean);
function recall(a, b) {
  let prev = new Uint16Array(b.length + 1);
  for (let i = 1; i <= a.length; i++) {
    const cur = new Uint16Array(b.length + 1);
    for (let j = 1; j <= b.length; j++) cur[j] = a[i - 1] === b[j - 1] ? prev[j - 1] + 1 : Math.max(prev[j], cur[j - 1]);
    prev = cur;
  }
  return a.length ? prev[b.length] / a.length : 1;
}
const load = (file) => {
  const buf = execFileSync('ffmpeg', ['-v', 'error', '-i', file, '-f', 'f32le', '-ac', '1', '-ar', '16000', '-'], { maxBuffer: 1 << 30 });
  return new Float32Array(buf.buffer, buf.byteOffset, buf.byteLength / 4);
};
const asr = await pipeline('automatic-speech-recognition', 'Xenova/whisper-base.en', { dtype: 'q8' });
const hear = async (pcm) => (await asr(pcm, { chunk_length_s: 30, stride_length_s: 5 })).text.trim();

let files = 0, total = 0, matched = 0, turnsLow = 0, missing = 0;
const lowFiles = [];
for (const p of parts) {
  const a = manifest[p.id];
  if (!a) { console.log(`${p.id}: no audio in the manifest`); missing++; continue; }
  for (let si = 0; si < p.sections.length; si++) {
    const sec = p.sections[si], pcm = load(path.join(root, 'public', a.sections[si])), cues = a.cues[si];
    let got = 0, want = 0;
    for (let t = 0; t < sec.turns.length; t++) {
      const from = Math.max(0, Math.floor((cues[t] - 0.1) * 16000)), to = t + 1 < cues.length ? Math.floor((cues[t + 1] - 0.05) * 16000) : pcm.length;
      const heard = await hear(pcm.slice(from, to));
      const w = words(sec.turns[t].text), r = recall(w, words(heard));
      got += r * w.length; want += w.length;
      if (r < 0.8) { turnsLow++; console.log(`  ${p.id}-s${si + 1} turn ${t + 1} (${((to - from) / 16000).toFixed(1)} s) ${(r * 100).toFixed(0)}%\n    script: ${sec.turns[t].text.slice(0, 220)}\n    heard:  ${heard.slice(0, 220)}`); }
    }
    files++; total += want; matched += got;
    const name = path.basename(a.sections[si]);
    console.log(`${name.padEnd(22)} ${String(sec.turns.length).padStart(3)} turns ${String(want).padStart(4)} words  ${(100 * got / want).toFixed(1)}%  ${(pcm.length / 16000).toFixed(0)} s`);
    if (got / want < 0.9) lowFiles.push(name);
    for (let qi = 0; qi < (a.questions[si] || []).length; qi++) {
      const stem = sec.questions[qi].stem, heard = await hear(load(path.join(root, 'public', a.questions[si][qi])));
      const w = words(stem), r = recall(w, words(heard));
      files++; total += w.length; matched += r * w.length;
      if (r < 0.8) { turnsLow++; console.log(`  ${path.basename(a.questions[si][qi])} ${(r * 100).toFixed(0)}%\n    script: ${stem}\n    heard:  ${heard}`); }
    }
  }
}
console.log(`\n${parts.length} parts, ${files} files, ${total} script words, ${(100 * matched / total).toFixed(1)}% heard in order`);
console.log(`${turnsLow} turns or question clips under 80%, ${lowFiles.length} sections under 90%${lowFiles.length ? ': ' + lowFiles.join(', ') : ''}, ${missing} parts without audio`);
