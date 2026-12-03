'use client';
import { useState } from 'react';
import { Frown, Laugh, Meh, Smile } from 'lucide-react';

const FACES = [
  { score: 1, label: 'Not helpful', Icon: Frown },
  { score: 2, label: 'Somewhat helpful', Icon: Meh },
  { score: 3, label: 'Helpful', Icon: Smile },
  { score: 4, label: 'Very helpful', Icon: Laugh },
];

type State = { step: 'ask' } | { step: 'comment'; score: number } | { step: 'sending'; score: number } | { step: 'done' } | { step: 'failed'; score: number };

/** "Was this page helpful?" A face sends the vote; a short note is optional. Stored by the docs Worker. */
export function Feedback({ page }: { page: string }) {
  const [state, setState] = useState<State>({ step: 'ask' });
  const [comment, setComment] = useState('');

  const send = async (score: number, note?: string) => {
    setState({ step: 'sending', score });
    try {
      const res = await fetch('/api/feedback', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ page, score, comment: note || undefined }) });
      setState(res.ok ? { step: 'done' } : { step: 'failed', score });
    } catch {
      setState({ step: 'failed', score });
    }
  };

  if (state.step === 'done') return <p className="feedback feedback-done" role="status">Thanks. We read every one.</p>;

  const picked = state.step === 'ask' ? 0 : state.score;
  return (
    <div className="feedback">
      <div className="feedback-row">
        <span>Was this page helpful?</span>
        <div className="feedback-faces" role="group" aria-label="Rate this page">
          {FACES.map(({ score, label, Icon }) => (
            <button key={score} type="button" aria-label={label} title={label} aria-pressed={picked === score} onClick={() => setState({ step: 'comment', score })}>
              <Icon size={16} aria-hidden="true" />
            </button>
          ))}
        </div>
      </div>
      {state.step !== 'ask' && (
        <form className="feedback-form" onSubmit={(e) => { e.preventDefault(); void send(picked, comment); }}>
          <label htmlFor="feedback-note">{picked <= 2 ? 'What were you looking for?' : 'Anything we should add?'} <span className="sub">Optional</span></label>
          <textarea id="feedback-note" rows={3} maxLength={2000} value={comment} onChange={(e) => setComment(e.target.value)} />
          <div className="feedback-actions">
            {state.step === 'failed' && <span className="feedback-error" role="alert">Couldn&apos;t send that. Try again, or email hello@superslice.co.</span>}
            <button type="submit" className="btn" disabled={state.step === 'sending'}>{state.step === 'sending' ? 'Sending…' : 'Send'}</button>
          </div>
        </form>
      )}
    </div>
  );
}
