'use client';
import { usePathname } from 'next/navigation';
import { useReportWebVitals } from 'next/web-vitals';
import { useEffect, useSyncExternalStore } from 'react';
import { clickEvent, isAsking, readConsent, reopenBanner, setConsent, start, subscribe, track } from '@/lib/analytics';

// Outside the component: useReportWebVitals reports again if its callback changes.
const reportVital: Parameters<typeof useReportWebVitals>[0] = ({ name, value }) =>
  // CLS is a small fraction, so it's sent as thousandths, as Google suggests.
  track('web_vitals', { label: name, value: Math.round(name === 'CLS' ? value * 1000 : value) });

/** Every click, the scroll steps and page speed. Google adds page views, outbound links and downloads itself. */
export function Analytics() {
  const on = useSyncExternalStore(subscribe, readConsent, () => null) === 'granted';
  const pathname = usePathname();
  useReportWebVitals(reportVital);

  useEffect(() => {
    if (!on) return;
    start();
    const onClick = (e: MouseEvent) => {
      const el = (e.target as Element).closest?.<HTMLElement>('a[href], button, summary, [role=option]');
      // Answering the cookie question is not something to report.
      if (!el || el.closest('[data-untracked]')) return;
      // These elements hold only our own copy, never what a visitor typed.
      const text = (el.getAttribute('aria-label') ?? el.innerText).replace(/\s+/g, ' ').trim().slice(0, 100);
      const place = el.closest('[role=dialog], nav, header, aside, footer, main');
      track(clickEvent(el instanceof HTMLAnchorElement ? el.href : undefined), {
        link_text: text,
        section: place?.getAttribute('aria-label') ?? place?.tagName.toLowerCase() ?? 'page',
      });
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, [on]);

  useEffect(() => {
    if (!on) return;
    let steps = [25, 50, 75];
    const onScroll = () => {
      const seen = ((scrollY + innerHeight) / document.documentElement.scrollHeight) * 100;
      for (const step of steps) if (seen >= step) track('scroll_depth', { percent_scrolled: step });
      steps = steps.filter((step) => seen < step);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [on, pathname]);

  return null;
}

// Both answers look the same: declining has to be as easy as accepting.
export function CookieBanner() {
  const asking = useSyncExternalStore(subscribe, isAsking, () => false);
  if (!asking) return null;
  return (
    <div role="region" aria-label="Cookies" data-untracked className="cookie-bar">
      <svg aria-hidden="true" viewBox="0 0 12 12" shapeRendering="crispEdges"><path d={COOKIE_PATH} /></svg>
      <p>
        Can we use Google Analytics cookies? <span>They stay off unless you accept. </span>
        <a href="https://superslice.co/privacy">Privacy Policy</a>
      </p>
      <div>
        <button type="button" autoFocus={readConsent() !== null} onClick={() => setConsent('denied')}>Decline</button>
        <button type="button" onClick={() => setConsent('granted')}>Accept</button>
      </div>
    </div>
  );
}

export function CookieSettings() {
  return <button data-untracked type="button" className="cookie-settings" onClick={reopenBanner}>Cookie settings</button>;
}

// A cookie with a bite out of it, one character per pixel.
const COOKIE_PATH = [
  '...####.....',
  '..######..#.',
  '.###.####...',
  '.########.#.',
  '####.#####..',
  '###########.',
  '#.######.###',
  '####.#######',
  '.##########.',
  '.###.###.##.',
  '..########..',
  '....####....',
].flatMap((row, y) => [...row].map((c, x) => (c === '#' ? `M${x} ${y}h1v1h-1z` : ''))).join('');
