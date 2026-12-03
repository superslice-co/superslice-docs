import type { ReactNode } from 'react';
import { Frame, INK, T, TEAL, arrow } from './frame';

const TITLE = 'Preset release fallback: the slice runs on the newest release where the preset is ready';

export function PresetFallback({ children }: { children?: ReactNode }) {
  const a = arrow(TITLE);
  return (
    <Frame title={TITLE} viewBox="0 0 360 250" caption={children}>
      <T x={4} y={14}>newest</T>
      <T x={356} y={14} anchor="end">oldest</T>

      <rect x="4" y="26" width="352" height="46" />
      <T x={18} y={54}>release 3</T>
      <path d="M262 42L276 56M276 42L262 56" />
      <T x={290} y={54}>failed</T>

      <path d="M60 72V104" markerEnd={a} />
      <T x={72} y={94}>falls back</T>

      <rect x="4" y="106" width="352" height="46" fill={TEAL} stroke={INK} />
      <T x={18} y={134} ink>release 2</T>
      <T x={104} y={134} ink>slice runs here</T>
      <path d="M270 130L277 137L290 122" stroke={INK} />
      <T x={298} y={134} ink>ready</T>

      <rect x="4" y="164" width="352" height="46" strokeDasharray="5 4" />
      <T x={18} y={192}>release 1</T>
      <T x={290} y={192}>ready</T>

      <T x={4} y={238}>engine_release set: no fallback</T>
    </Frame>
  );
}
