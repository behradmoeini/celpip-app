// Everything can be looked at without an account. Signing in is asked for at the moment a test, a task or a card round
// starts: the real screen is shown blurred, with the sign-in card on top of it.
import { useState, type ReactNode } from 'react';
import { getAccount } from '../lib/account';
import { isNative } from '../lib/tts';
import { wasAsked, markAsked } from '../lib/firstRun';
import { RecoveryCode, SignedOut } from '../screens/Account';

/** The Android app can also be used without an account, because Google sign-in does not work inside it. */
export const mayStart = () => !!getAccount().session || (isNative && wasAsked('account'));

/** `behind` is only a picture of what comes next: it is blurred, cannot be clicked and is hidden from screen readers.
 *  Starting takes one more click after signing in, so no timer or audio begins while the person is still in Google's window. */
export function Locked({ behind, onStart, onCancel }: { behind: ReactNode; onStart: () => void; onCancel: () => void }) {
  const [step, setStep] = useState<'ask' | 'code' | 'ready'>('ask');
  const [code, setCode] = useState('');
  return (
    <div className="locked">
      <div className="behind" inert aria-hidden="true">{behind}</div>
      <div className="over">
        {step === 'code' ? <RecoveryCode code={code} onDone={() => setStep('ready')} />
          : step === 'ready' ? (
            <div className="card signin center">
              <h2>You are signed in</h2>
              <p>Your results are now saved to your account.</p>
              <button type="button" className="btn primary big" autoFocus onClick={onStart}>Start now</button>
            </div>
          ) : (
            <>
              <SignedOut title="Sign in to start" lead="It is free, and your answers and results are saved to your account."
                onSignedIn={() => setStep('ready')} onRecovery={(c) => { setCode(c); setStep('code'); }}
                onSkip={isNative ? () => { markAsked('account'); onStart(); } : undefined} />
              <p className="center"><button type="button" className="link" onClick={onCancel}>Not now, go back</button></p>
            </>
          )}
      </div>
    </div>
  );
}

/** `guard(start)` runs `start` at once for someone who may start; otherwise `asking` is true and `gate(behind)` draws the
 *  sign-in over `behind`, then runs `start`. */
export function useGate() {
  const [want, setWant] = useState<{ start: () => void } | null>(null);
  return {
    asking: !!want,
    guard: (start: () => void) => { if (mayStart()) start(); else { setWant({ start }); window.scrollTo(0, 0); } },
    gate: (behind: ReactNode) => want && (
      <Locked behind={behind} onStart={() => { setWant(null); want.start(); }} onCancel={() => setWant(null)} />
    ),
  };
}
