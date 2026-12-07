// Checks the bundled listening audio against its script.
// Each file is transcribed with Whisper and compared, word by word and in order, with the text it was built from.
// Usage: node verify-audio.mjs [setFilter]     e.g. node verify-audio.mjs s2
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { pipeline } from '@huggingface/transformers';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const filter = process.argv[2];
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'src/content/audio-manifest.json'), 'utf8'));
const NUM = { zero: '0', one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8', nine: '9', ten: '10', eleven: '11', twelve: '12',
  thirteen: '13', fourteen: '14', fifteen: '15', sixteen: '16', seventeen: '17', eighteen: '18', nineteen: '19', twenty: '20', thirty: '30', forty: '40', fifty: '50',
  sixty: '60', seventy: '70', eighty: '80', ninety: '90', hundred: '100', first: '1st', second: '2nd', third: '3rd', percent: '%', dollars: '$', dollar: '$' };
const words = (t) => t.toLowerCase().replace(/[’']/g, '').replace(/([$%])/g, ' $1 ').replace(/[^a-z0-9$% ]+/g, ' ').split(/\s+/).filter(Boolean).map((w) => NUM[w] || w);
/** share of the script's words found, in order, in the transcript (longest common subsequence) */
function recall(a, b) {
  let prev = new Uint16Array(b.length + 1);
  for (let i = 1; i <= a.length; i++) {
    const cur = new Uint16Array(b.length + 1);
    for (let j = 1; j <= b.length; j++) cur[j] = a[i - 1] === b[j - 1] ? prev[j - 1] + 1 : Math.max(prev[j], cur[j - 1]);
    prev = cur;
  }
  return a.length ? prev[b.length] / a.length : 1;
}
const pcm = (file) => {
  const buf = execFileSync('ffmpeg', ['-v', 'error', '-i', file, '-f', 'f32le', '-ac', '1', '-ar', '16000', '-'], { maxBuffer: 1 << 30 });
  return new Float32Array(buf.buffer, buf.byteOffset, buf.byteLength / 4);
};

const asr = await pipeline('automatic-speech-recognition', 'Xenova/whisper-base.en', { dtype: 'q8' });
const seeds = fs.readdirSync(path.join(root, 'src/content/seed')).filter((f) => f.startsWith('listening-'));
const rows = [];
for (const f of seeds) {
  for (const p of JSON.parse(fs.readFileSync(path.join(root, 'src/content/seed', f), 'utf8')).listening) {
    if (filter && p.set !== filter) continue;
    const a = manifest[p.id];
    if (!a) { console.log(`${p.id}: no audio in the manifest`); continue; }
    const jobs = [];
    p.sections.forEach((sec, si) => {
      jobs.push([a.sections[si], sec.turns.map((t) => t.text).join(' ')]);
      (a.questions[si] || []).forEach((q, qi) => jobs.push([q, sec.questions[qi].stem]));
    });
    for (const [file, text] of jobs) {
      const out = await asr(pcm(path.join(root, 'public', file)), { chunk_length_s: 30, stride_length_s: 5 });
      const want = words(text), got = words(out.text);
      const r = recall(want, got);
      rows.push({ file: path.basename(file), words: want.length, recall: r, ratio: got.length / Math.max(1, want.length) });
      console.log(`${path.basename(file).padEnd(22)} ${String(want.length).padStart(4)} words  recall ${(r * 100).toFixed(1)}%  length ${(got.length / Math.max(1, want.length)).toFixed(2)}`);
      if (r < 0.85) console.log(`   script: ${text.slice(0, 160)}\n   heard:  ${out.text.trim().slice(0, 160)}`);
    }
  }
}
const total = rows.reduce((s, r) => s + r.words, 0);
const mean = rows.reduce((s, r) => s + r.recall * r.words, 0) / Math.max(1, total);
const low = rows.filter((r) => r.recall < 0.9);
console.log(`\n${rows.length} files, ${total} script words, weighted recall ${(mean * 100).toFixed(1)}%, ${low.length} files under 90%`);
low.forEach((r) => console.log(`  ${r.file}  ${(r.recall * 100).toFixed(1)}%`));
