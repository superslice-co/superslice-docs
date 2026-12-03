'use client';
import { useEffect, useRef } from 'react';

// Same stipple as the dashboard (superslice-dashboard/src/components/DitherField.tsx):
// right-edge blobs only, so dots never sit under page text. Soft blobs of density drawn as dots through a 4x4 Bayer matrix. Static, redrawn on resize.
const BLOBS = [
  { x: 1, y: 0.05, r: 0.16, strength: 0.4 },
  { x: 1, y: 0.55, r: 0.12, strength: 0.3 },
  { x: 1, y: 1, r: 0.18, strength: 0.4 },
];
const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const SCALE = 3;

export function DitherField() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const render = () => {
      const w = Math.ceil(canvas.clientWidth / SCALE);
      const h = Math.ceil(canvas.clientHeight / SCALE);
      const ctx = canvas.getContext('2d');
      if (!w || !h || !ctx) return;
      canvas.width = w;
      canvas.height = h;
      const image = ctx.createImageData(w, h);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          let density = 0;
          for (const b of BLOBS) {
            const dx = x / w - b.x;
            const dy = (y / h - b.y) * (h / w);
            density += b.strength * Math.exp(-(dx * dx + dy * dy) / (b.r * b.r));
          }
          if (Math.min(density, 0.92) > BAYER4[(y & 3) * 4 + (x & 3)] + 0.04) {
            const k = (y * w + x) * 4;
            image.data.set([0x5f, 0xae, 0x93, 255], k);
          }
        }
      }
      ctx.putImageData(image, 0, 0);
    };
    render();
    const ro = new ResizeObserver(render);
    ro.observe(canvas);
    return () => ro.disconnect();
  }, []);
  return <canvas ref={ref} aria-hidden="true" className="page-dither" style={{ imageRendering: 'pixelated' }} />;
}
