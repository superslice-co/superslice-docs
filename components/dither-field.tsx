'use client';
import { useEffect, useRef } from 'react';

// Ported from the dashboard (superslice-dashboard/src/components/DitherField.tsx):
// soft blobs of density drawn as dots through a 4x4 Bayer matrix. Static, redrawn on resize.
export type Blob = { x: number; y: number; r: number; strength: number };
const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const rgb = (hex: string) => { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };

export function DitherField({ blobs, scale = 3, color = '#5fae93', className }: { blobs: Blob[]; scale?: number; color?: string; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ink = rgb(color);
    const render = () => {
      const w = Math.ceil(canvas.clientWidth / scale);
      const h = Math.ceil(canvas.clientHeight / scale);
      const ctx = canvas.getContext('2d');
      if (!w || !h || !ctx) return;
      canvas.width = w;
      canvas.height = h;
      const image = ctx.createImageData(w, h);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          let density = 0;
          for (const b of blobs) {
            const dx = x / w - b.x;
            const dy = (y / h - b.y) * (h / w);
            density += b.strength * Math.exp(-(dx * dx + dy * dy) / (b.r * b.r));
          }
          if (Math.min(density, 0.92) > BAYER4[(y & 3) * 4 + (x & 3)] + 0.04) image.data.set([...ink, 255], (y * w + x) * 4);
        }
      }
      ctx.putImageData(image, 0, 0);
    };
    render();
    const ro = new ResizeObserver(render);
    ro.observe(canvas);
    return () => ro.disconnect();
  }, [blobs, scale, color]);
  return <canvas ref={ref} aria-hidden="true" className={className} style={{ imageRendering: 'pixelated' }} />;
}
