import { useEffect, useRef, useState } from 'react';
import { NOTES, whatsNewPending, whatsNewSeen } from '../lib/whatsNew';
import { Instruction, Points, inTask } from './common';

/** After an update: what changed, once, with one button. `allowed` is false over sign-in and the first-run questions. */
export function WhatsNew({ allowed, path }: { allowed: boolean; path: string }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDialogElement>(null);
  // Looked at again on every change of page, never in the middle of a timed part.
  useEffect(() => { if (allowed && whatsNewPending() && !inTask()) setOpen(true); }, [allowed, path]);
  useEffect(() => { if (open && !box.current?.open) box.current?.showModal(); }, [open]);
  if (!open) return null;
  const done = () => { whatsNewSeen(); setOpen(false); };
  return (
    <dialog ref={box} className="whatsnew" aria-labelledby="whatsnew-title" onClose={done}>
      <div className="main">
        <div className="head"><h1 id="whatsnew-title">CELPIP Coach was updated</h1></div>
        <Instruction>What changed:</Instruction>
        <Points items={NOTES} />
      </div>
      <div className="foot"><span /><button type="button" className="btn primary next" onClick={done}>OK</button></div>
    </dialog>
  );
}
