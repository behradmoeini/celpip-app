// Writes answer-free copies of the listening and reading seed sets for a blind-solver check,
// and compares a solver's answers with the keys.
//   node scripts/blind-export.mjs export <outDir>
//   node scripts/blind-export.mjs check <answers.json> [...]
import fs from 'node:fs';
import path from 'node:path';

const seedDir = new URL('../src/content/seed/', import.meta.url).pathname;
const load = () => fs.readdirSync(seedDir).filter((f) => /^(listening|reading)-.*\.json$/.test(f))
  .map((f) => ({ f, data: JSON.parse(fs.readFileSync(path.join(seedDir, f), 'utf8')) }));
const strip = (q) => ({ id: q.id, stem: q.stem, options: q.options.map((o, i) => `${i}) ${o}`) });

const [cmd, ...args] = process.argv.slice(2);
if (cmd === 'export') {
  const out = args[0];
  fs.mkdirSync(out, { recursive: true });
  for (const { f, data } of load()) {
    const lines = [];
    for (const p of data.listening || []) {
      lines.push(`\n===== ${p.id}: Listening Part ${p.part}. ${p.context}`);
      const who = Object.fromEntries(p.speakers.map((s) => [s.id, s.tag ? `${s.name} [${s.tag}]` : s.name]));
      p.sections.forEach((s, i) => {
        lines.push(`\n--- transcript, section ${i + 1}`);
        s.turns.forEach((t) => lines.push(`${who[t.s]}: ${t.text}`));
        lines.push('\n--- questions');
        s.questions.forEach((q) => lines.push(JSON.stringify(strip(q))));
      });
    }
    for (const p of data.reading || []) {
      lines.push(`\n===== ${p.id}: Reading Part ${p.part}. ${p.title}`);
      if (p.diagram) lines.push(`DIAGRAM: ${p.diagram.title}\n${p.diagram.header || ''}\n${p.diagram.columns.join(' | ')}\n${p.diagram.rows.map((r) => r.join(' | ')).join('\n')}\nFOOTER: ${p.diagram.footer || ''}`);
      if (p.passage) lines.push(`\n${p.passage}`);
      if (p.cloze) {
        lines.push(`\n--- second text with blanks\n${p.cloze.text}\n--- blanks (blank n fills {{n}})`);
        p.cloze.blanks.forEach((q) => lines.push(JSON.stringify(strip(q))));
      }
      lines.push('\n--- questions' + (p.part === 3 ? ' (choose the paragraph that supports the whole statement; 4 = E = not given in any paragraph)' : ''));
      p.questions.forEach((q) => lines.push(JSON.stringify(strip(q))));
    }
    fs.writeFileSync(path.join(out, f.replace('.json', '.txt')), lines.join('\n'));
  }
  console.log('exported to', out);
} else if (cmd === 'check') {
  const key = {};
  for (const { data } of load()) {
    for (const p of data.listening || []) for (const s of p.sections) for (const q of s.questions) key[q.id] = q;
    for (const p of data.reading || []) for (const q of [...p.questions, ...(p.cloze?.blanks || [])]) key[q.id] = q;
  }
  let n = 0, bad = 0;
  for (const file of args) {
    const ans = JSON.parse(fs.readFileSync(file, 'utf8'));
    for (const [id, v] of Object.entries(ans.answers || ans)) {
      if (!key[id]) { console.log('unknown id', id); continue; }
      n++;
      if (key[id].answer !== v) { bad++; console.log(`MISMATCH ${id}: solver ${v} "${key[id].options[v]}" | key ${key[id].answer} "${key[id].options[key[id].answer]}"`); }
    }
  }
  console.log(`${n} answers checked, ${bad} mismatches`);
} else console.log('usage: export <dir> | check <answers.json>...');
