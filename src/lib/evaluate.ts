// Runs the AI pipeline on a saved attempt and writes the result back to it.
import { getState, loadRecording, updateAttempt, type Attempt } from './store';
import { speakingById, writingById } from './content';
import { transcribe, rateSpeaking, rateWriting, AiError, hasGemini, hasTextModel } from './ai';
import { withTranscript, analyse } from './audio';

export type Step = (msg: string) => void;

export async function evaluateSpeaking(id: string, step: Step = () => undefined): Promise<Attempt> {
  const a = getState().attempts.find((x) => x.id === id);
  if (!a || a.kind !== 'speaking') throw new AiError('Attempt not found.');
  if (!hasGemini()) throw new AiError('Add a Gemini API key in Settings to get feedback on recordings.');
  const prompt = speakingById(a.ref);
  if (!prompt) throw new AiError('The prompt for this attempt no longer exists.');
  const audio = await loadRecording(id);
  if (!audio) throw new AiError('The recording for this attempt is not stored on this device.');
  let transcript = a.transcript;
  let metrics = a.metrics;
  if (!metrics) {
    step('Measuring the recording…');
    metrics = await analyse(audio);
    await updateAttempt(id, { metrics });
  }
  if (!transcript) {
    step('Transcribing word for word…');
    transcript = await transcribe(audio);
    metrics = withTranscript(metrics, transcript);
    await updateAttempt(id, { transcript, metrics });
  }
  step('Listening and rating against the four dimensions…');
  const feedback = await rateSpeaking({ prompt, audio, metrics, transcript, redoTarget: a.redoTarget, lowConfidence: a.lowConfidence });
  await updateAttempt(id, { feedback });
  return getState().attempts.find((x) => x.id === id)!;
}

export async function evaluateWriting(id: string, step: Step = () => undefined): Promise<Attempt> {
  const a = getState().attempts.find((x) => x.id === id);
  if (!a || a.kind !== 'writing' || !a.text) throw new AiError('Attempt not found.');
  if (!hasTextModel()) throw new AiError('Add an Anthropic or Gemini API key in Settings to get feedback on writing.');
  const prompt = writingById(a.ref);
  if (!prompt) throw new AiError('The prompt for this attempt no longer exists.');
  step('Rating against the four dimensions…');
  const wfeedback = await rateWriting({ prompt, text: a.text, secs: a.secs, micro: a.micro, redoTarget: a.redoTarget });
  await updateAttempt(id, { wfeedback });
  return getState().attempts.find((x) => x.id === id)!;
}

export const unratedSpeaking = (attempts: Attempt[]) => attempts.filter((a) => a.kind === 'speaking' && a.hasAudio && !a.feedback);
