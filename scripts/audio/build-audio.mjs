// Synthesises the bundled listening tests with Kokoro (open model, runs on CPU) and writes
//   public/audio/<part>-s<n>.mp3            one file per section
//   public/audio/<part>-s<n>-q<m>.mp3       spoken questions (Parts 1-3)
//   src/content/audio-manifest.json         URLs and per-turn cue times
// Unchanged sections are skipped (content hash), so the script can be re-run after edits.
//   node build-audio.mjs [setFilter]        e.g. node build-audio.mjs s2
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { KokoroTTS } from 'kokoro-js';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const seedDir = path.join(root, 'src/content/seed');
const outDir = path.join(root, 'public/audio');
const manifestPath = path.join(root, 'src/content/audio-manifest.json');
const filter = process.argv[2];
const cachePath = path.join(outDir, filter ? `hashes-${filter}.json` : 'hashes.json');
fs.mkdirSync(outDir, { recursive: true });

const RATE = 24000;
const FEMALE = ['af_heart', 'af_nicole', 'af_aoede', 'af_kore', 'af_sarah'];
const MALE = ['am_michael', 'am_fenrir', 'am_puck'];
const NARRATOR = 'af_bella';

const hash = (s) => crypto.createHash('sha1').update(s).digest('hex').slice(0, 16);
const seedOf = (s) => parseInt(hash(s).slice(0, 6), 16);

function clean(text) {
  return text.replace(/[—–]/g, ', ').replace(/…/g, '...').replace(/\s+/g, ' ').replace(/ ,/g, ',').trim();
}
function sentences(text) {
  const parts = clean(text).match(/[^.!?]+[.!?]+["')]*\s*|[^.!?]+$/g) || [text];
  const out = [];
  for (const p of parts) {
    if (out.length && (out[out.length - 1] + p).length < 220) out[out.length - 1] += p; else out.push(p);
  }
  return out.map((s) => s.trim()).filter(Boolean);
}
const silence = (sec) => new Float32Array(Math.round(sec * RATE));
function concat(chunks) {
  const out = new Float32Array(chunks.reduce((n, c) => n + c.length, 0));
  let o = 0;
  for (const c of chunks) { out.set(c, o); o += c.length; }
  return out;
}
function trim(a) {
  let s = 0, e = a.length;
  while (s < e && Math.abs(a[s]) < 0.004) s++;
  while (e > s && Math.abs(a[e - 1]) < 0.004) e--;
  return a.subarray(Math.max(0, s - 480), Math.min(a.length, e + 720));
}
function writeMp3(samples, file) {
  let peak = 0;
  for (let i = 0; i < samples.length; i++) peak = Math.max(peak, Math.abs(samples[i]));
  const gain = peak > 0 ? 0.89 / peak : 1;
  const pcm = Buffer.alloc(samples.length * 2);
  for (let i = 0; i < samples.length; i++) pcm.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(samples[i] * gain * 32767))), i * 2);
  const tmp = file + '.raw';
  fs.writeFileSync(tmp, pcm);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 's16le', '-ar', String(RATE), '-ac', '1', '-i', tmp, '-codec:a', 'libmp3lame', '-b:a', '40k', file]);
  fs.unlinkSync(tmp);
}

const tts = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', { dtype: 'q8', device: 'cpu' });
async function speak(text, voice, speed = 1) {
  const parts = [];
  for (const s of sentences(text)) {
    const a = await tts.generate(s, { voice, speed });
    parts.push(trim(a.audio), silence(0.16));
  }
  parts.pop();
  return concat(parts);
}

const cache = fs.existsSync(cachePath) ? JSON.parse(fs.readFileSync(cachePath, 'utf8')) : {};
const manifest = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, 'utf8')) : {};
const save = () => {
  fs.writeFileSync(cachePath, JSON.stringify(cache, null, 1));
  if (!filter) fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 1));
  else fs.writeFileSync(path.join(outDir, `manifest-${filter}.json`), JSON.stringify(manifest, null, 1));
};

const files = fs.readdirSync(seedDir).filter((f) => f.startsWith('listening-') && (!filter || f.includes(`-${filter}.`)));
const t0 = Date.now();
let made = 0, kept = 0, seconds = 0;
for (const f of files) {
  const { listening } = JSON.parse(fs.readFileSync(path.join(seedDir, f), 'utf8'));
  for (const p of listening) {
    // voices: distinct within a part, rotated per part so the tests do not all sound alike
    const voice = {};
    let fi = seedOf(p.id) % FEMALE.length, mi = seedOf(p.id + 'm') % MALE.length;
    for (const s of p.speakers) voice[s.id] = s.gender === 'f' ? FEMALE[fi++ % FEMALE.length] : MALE[mi++ % MALE.length];
    const dialogue = p.speakers.length > 1;
    const entry = { sections: [], cues: [], questions: [] };
    for (let si = 0; si < p.sections.length; si++) {
      const sec = p.sections[si];
      const name = `${p.id}-s${si + 1}.mp3`;
      const h = hash(JSON.stringify([sec.turns, voice, 'v2']));
      if (cache[name]?.h === h && fs.existsSync(path.join(outDir, name))) { kept++; entry.cues.push(cache[name].cues); }
      else {
        const chunks = [silence(0.4)], cues = [];
        let pos = 0.4;
        for (const t of sec.turns) {
          const a = await speak(t.text, voice[t.s], dialogue ? 1.0 : 0.97);
          cues.push(+pos.toFixed(2));
          const gap = silence(dialogue ? 0.32 : 0.5);
          chunks.push(a, gap);
          pos += (a.length + gap.length) / RATE;
        }
        const all = concat(chunks);
        writeMp3(all, path.join(outDir, name));
        cache[name] = { h, cues };
        entry.cues.push(cues);
        made++; seconds += all.length / RATE;
        console.log(`${name}  ${(all.length / RATE).toFixed(0)} s  [${((Date.now() - t0) / 1000).toFixed(0)} s elapsed]`);
      }
      entry.sections.push(`audio/${name}`);
      const qs = [];
      if (p.part <= 3) {
        for (let qi = 0; qi < sec.questions.length; qi++) {
          const qn = `${p.id}-s${si + 1}-q${qi + 1}.mp3`;
          const qh = hash(sec.questions[qi].stem + NARRATOR);
          if (!(cache[qn]?.h === qh && fs.existsSync(path.join(outDir, qn)))) {
            writeMp3(concat([silence(0.25), await speak(sec.questions[qi].stem, NARRATOR, 0.97), silence(0.2)]), path.join(outDir, qn));
            cache[qn] = { h: qh };
            made++;
          } else kept++;
          qs.push(`audio/${qn}`);
        }
      }
      entry.questions.push(qs);
      save();
    }
    manifest[p.id] = entry;
    save();
  }
}
console.log(`done: ${made} files written (${(seconds / 60).toFixed(1)} min of passages), ${kept} unchanged, ${((Date.now() - t0) / 60000).toFixed(1)} min`);
