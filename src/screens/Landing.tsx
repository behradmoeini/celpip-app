import { useState } from 'react';
import { allListening, allReading, allSpeaking, allWriting, vocab, listeningById, questionCount, readingQuestionCount } from '../lib/content';
import { Link } from '../ui/common';
import { isNative } from '../lib/tts';

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

/** One real question from Test 1, open to everyone: the first section of Listening Part 1. */
function Sample() {
  const [picked, setPicked] = useState<number | null>(null);
  const part = listeningById('L-s1-p1');
  const q = part?.sections[0].questions[0];
  const src = part?.audio?.sections[0];
  if (!part || !q || !src) return null;
  return (
    <section>
      <h2>Try a question now</h2>
      <p>From Listening Part 1 in Test 1. A woman brings her bicycle to a repair shop. Play the conversation, then answer.</p>
      <div className="well">
        <audio controls preload="none" src={src} />
        <p><b>{q.stem}</b></p>
        <div className="opts">
          {q.options.map((o, i) => (
            <button key={o} type="button" disabled={picked !== null} onClick={() => setPicked(i)}
              className={`opt${picked === null ? '' : i === q.answer ? ' right' : i === picked ? ' wrong' : ''}`}>{o}</button>
          ))}
        </div>
        <div aria-live="polite">
          {picked !== null && (
            <>
              <div className="explain"><b>{picked === q.answer ? 'Correct.' : 'Not this one.'}</b> {q.explain}</div>
              <div className="row" style={{ marginTop: 14 }}>
                <Link to="/listening/L-s1-p1" className="btn primary">Do the whole part</Link>
                <button type="button" className="btn" onClick={() => setPicked(null)}>Try again</button>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

/** Home for someone who is not signed in: what the site has, open to look at, before anything is asked. */
export function Landing() {
  const seed = <T extends { set: string }>(xs: T[]) => xs.filter((x) => x.set !== 'gen');
  const L = seed(allListening()), R = seed(allReading());
  const tests = new Set(L.map((p) => p.set)).size;
  const rows: [string, string, string, string][] = [
    ['/listening', 'Listening', `${tests} full tests, ${sum(L.map(questionCount))} questions`, '6 parts, about 47 minutes'],
    ['/reading', 'Reading', `${tests} full tests, ${sum(R.map(readingQuestionCount))} questions`, '4 parts, 43 minutes'],
    ['/writing', 'Writing', `${allWriting().length} emails and survey responses`, '2 tasks, 53 minutes'],
    ['/speaking', 'Speaking', `${allSpeaking().length} prompts over all 8 tasks`, '8 tasks, about 20 minutes'],
    ['/vocab', 'Vocabulary', `${vocab.length} cards in 7 decks`, 'Not a separate section'],
  ];
  return (
    <div className="land">
      <section className="hero">
        <div>
          <h1>Practise for <span style={{ whiteSpace: 'nowrap' }}>CELPIP-General</span> the way the test works</h1>
          <p>{tests} full practice tests with real timers, screens laid out like the computer test, and an answer key that explains every Listening and Reading question.</p>
          <p>Look at everything first. You sign in only when you start a test.</p>
          <div className="row">
            <a className="btn primary big" href="#/exam" onClick={() => window.scrollTo(0, 0)}>See the practice tests</a>
            <Link to="/account" className="btn big">Sign in</Link>
          </div>
        </div>
        <img className="shot" src="tour/reading.webp" width={1200} height={750} alt="A Reading part: the message on the left, questions with drop-down answers on the right, the time remaining at the top" />
      </section>

      <section>
        <h2>What is here</h2>
        <div className="tablewrap">
          <table className="plain">
            <thead><tr><th>Section</th><th>To practise</th><th className="wideonly">In the test</th><th /></tr></thead>
            <tbody>
              {rows.map(([to, name, have, format]) => (
                <tr key={to}>
                  <td><Link to={to}><b style={{ color: 'inherit' }}>{name}</b></Link></td>
                  <td>{have}</td>
                  <td className="wideonly">{format}</td>
                  <td style={{ textAlign: 'right' }}><Link to={to} className="btn small">Open</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p style={{ marginTop: 14 }}><Link to="/playbook">The playbook</Link> explains how each skill is scored and what separates level 9 from level 12. It is free to read without signing in.</p>
      </section>

      <Sample />

      <section>
        <h2>What you get back</h2>
        <div className="pair">
          <figure>
            <img className="shot" loading="lazy" src="tour/answers.webp" width={1200} height={750} alt="An answer key: the score, then each question with the right answer marked and an explanation" />
            <figcaption><b>Listening and Reading.</b> Your score, the right answer to every question, and why the wrong choices are wrong.</figcaption>
          </figure>
          <figure>
            <img className="shot" loading="lazy" src="tour/writing.webp" width={1200} height={750} alt="A Writing task: the situation on the left, the response and its word count on the right" />
            <figcaption><b>Writing and Speaking.</b> A checklist for reviewing your own response. If you add your own Google Gemini key, AI also estimates your level and corrects your work.</figcaption>
          </figure>
        </div>
      </section>

      <section>
        <h2>Before you sign in</h2>
        <dl className="facts">
          <div><dt>Why an account</dt><dd>It keeps your answers, results and progress, and brings them to your other devices.</dd></div>
          <div><dt>What we receive{isNative ? '' : ' from Google'}</dt><dd>We keep your email address{isNative ? '' : ', not your name or picture. We never see your Google password'}. <a href="privacy.html" target="_blank" rel="noreferrer">Read the privacy page</a>.</dd></div>
          <div><dt>Leaving</dt><dd>You can delete your account and everything stored online for it, at any time, on the Account page.</dd></div>
          <div><dt>Who makes this</dt><dd>An independent practice site. It is not run by Paragon Testing Enterprises, which owns CELPIP. All questions here were written for this site and are not official test questions.</dd></div>
        </dl>
      </section>
    </div>
  );
}
