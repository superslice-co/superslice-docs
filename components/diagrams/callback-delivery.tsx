import type { ReactNode } from 'react';
import { Frame, INK, T, TEAL, arrow } from './frame';

const TITLE = 'Callback delivery: reply 2xx within 10 seconds, or retry three times, then mark failed';

export function CallbackDelivery({ children }: { children?: ReactNode }) {
  const a = arrow(TITLE);
  return (
    <Frame title={TITLE} viewBox="0 0 360 420" caption={children}>
      <rect x="40" y="8" width="200" height="40" />
      <T x={140} y={33} anchor="middle">POST callback_url</T>
      <path d="M140 48V88" markerEnd={a} />

      <rect x="40" y="90" width="200" height="52" />
      <T x={140} y={113} anchor="middle">2xx within 10 s?</T>
      <T x={140} y={131} anchor="middle">redirect counts as no</T>

      <path d="M240 116H274" stroke={TEAL} strokeWidth={8} strokeLinecap="butt" />
      <path d="M240 116H272" markerEnd={a} />
      <T x={257} y={100} anchor="middle">yes</T>
      <rect x="276" y="96" width="80" height="40" fill={TEAL} stroke={INK} />
      <T x={316} y={121} anchor="middle" ink>delivered</T>

      <path d="M140 142V186" markerEnd={a} />
      <T x={152} y={170}>no</T>
      <rect x="40" y="188" width="200" height="52" />
      <T x={140} y={211} anchor="middle">wait 5 s, send again</T>
      <T x={140} y={229} anchor="middle">3 retries at most</T>
      <path d="M40 214H20V28H38" strokeDasharray="5 4" markerEnd={a} />

      <path d="M140 240V282" markerEnd={a} />
      <T x={152} y={266}>4th failure</T>
      <rect x="4" y="284" width="352" height="124" />
      <T x={18} y={310}>delivery marked failed</T>
      <T x={18} y={340}>email: once an hour at most</T>
      <T x={18} y={362}>result: GET /v1/slices/{'{id}'}</T>
      <T x={18} y={384}>resend: console, owners, admins</T>
    </Frame>
  );
}
