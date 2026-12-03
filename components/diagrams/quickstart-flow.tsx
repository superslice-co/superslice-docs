import type { ReactNode } from 'react';
import { Frame, INK, T, TEAL, arrow } from './frame';

const TITLE = 'Quickstart flow: create a slice, then get the result by callback or by polling';

export function QuickstartFlow({ children }: { children?: ReactNode }) {
  const a = arrow(TITLE);
  return (
    <Frame title={TITLE} viewBox="0 0 420 392" caption={children}>
      <rect x="4" y="6" width="120" height="34" />
      <T x={64} y={28} anchor="middle">Your server</T>
      <rect x="280" y="6" width="136" height="34" />
      <T x={348} y={28} anchor="middle">Superslice</T>
      <path d="M64 40V388M348 40V388" strokeDasharray="2 5" strokeWidth={1} />

      <T x={206} y={82} anchor="middle">POST /v1/slices</T>
      <path d="M64 92H346" markerEnd={a} />
      <T x={206} y={126} anchor="middle">202 queued</T>
      <path d="M346 136H66" strokeDasharray="5 4" markerEnd={a} />

      <rect x="258" y="154" width="152" height="46" fill={TEAL} stroke={INK} />
      <T x={334} y={174} anchor="middle" ink>slices on the</T>
      <T x={334} y={191} anchor="middle" ink>real engine</T>

      <T x={206} y={232} anchor="middle">POST callback_url</T>
      <path d="M346 246H66" stroke={TEAL} strokeWidth={8} strokeLinecap="butt" />
      <path d="M346 246H66" markerEnd={a} />
      <T x={206} y={268} anchor="middle">slice.completed</T>

      <path d="M4 298H416" strokeWidth={1} strokeDasharray="2 5" />
      <rect x="166" y="288" width="80" height="20" fill="var(--color-fd-background)" stroke="none" />
      <T x={206} y={303} anchor="middle">or poll</T>

      <T x={206} y={334} anchor="middle">GET /v1/slices/{'{id}'}</T>
      <path d="M64 344H346" markerEnd={a} />
      <T x={206} y={368} anchor="middle">status: succeeded</T>
      <path d="M346 378H66" strokeDasharray="5 4" markerEnd={a} />
    </Frame>
  );
}
