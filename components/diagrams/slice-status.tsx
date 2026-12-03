import type { ReactNode } from 'react';
import { Frame, INK, T, TEAL, arrow } from './frame';

const TITLE = 'Slice status lifecycle: queued, processing, then succeeded or failed';

export function SliceStatus({ children }: { children?: ReactNode }) {
  const a = arrow(TITLE);
  return (
    <Frame title={TITLE} viewBox="0 0 360 330" caption={children}>
      <rect x="20" y="8" width="170" height="40" strokeDasharray="5 4" />
      <T x={105} y={33} anchor="middle">awaiting_model</T>
      <path d="M105 48V82" markerEnd={a} />

      <rect x="20" y="84" width="170" height="40" />
      <T x={105} y={109} anchor="middle">queued</T>
      <path d="M105 124V158" markerEnd={a} />

      <rect x="20" y="160" width="170" height="40" />
      <T x={105} y={185} anchor="middle">processing</T>

      <path d="M70 200V240" stroke={TEAL} strokeWidth={8} strokeLinecap="butt" />
      <path d="M70 200V258" markerEnd={a} />
      <path d="M140 200V230H250V258" markerEnd={a} />

      <rect x="10" y="260" width="120" height="40" fill={TEAL} stroke={INK} />
      <T x={70} y={285} anchor="middle" ink>succeeded</T>
      <rect x="190" y="260" width="120" height="40" />
      <T x={250} y={285} anchor="middle">failed</T>

      <path d="M190 28H340V280H312" strokeDasharray="5 4" markerEnd={a} />
      <T x={330} y={150} anchor="end">download_failed</T>
    </Frame>
  );
}
