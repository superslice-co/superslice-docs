// The same file as superslice-landing/src/lib/analytics.ts, so one answer and one
// Google Analytics property cover both sites. Change them together.
// Google Analytics, loaded only after the visitor accepts cookies. Until then
// nothing is requested from Google and track() does nothing.
const GA_ID = 'G-RQTFZNG7CD';
const CONSENT_COOKIE = 'superslice_consent';
const CONSENT_SECONDS = 180 * 86_400;

export type Consent = 'granted' | 'denied' | null;
type Params = Record<string, unknown>;

declare global {
  interface Window {
    dataLayer?: unknown[];
  }
}

// Kept in memory too, so the banner closes where cookies are blocked.
let answer: Consent = null;
let reopened = false;
let loaded = false;
const listeners = new Set<() => void>();

export const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};
const emit = () => listeners.forEach((fn) => fn());

export function readConsent(): Consent {
  if (answer) return answer;
  const saved = document.cookie.match(/(?:^|; )superslice_consent=(\w+)/)?.[1];
  return saved === 'granted' || saved === 'denied' ? saved : null;
}

export const isAsking = () => reopened || readConsent() === null;

export function reopenBanner() {
  reopened = true;
  emit();
}

// One answer covers every superslice.co subdomain.
const onSite = () => /(^|\.)superslice\.co$/.test(location.hostname);
const domain = () => (onSite() ? '; domain=.superslice.co' : '');

export function setConsent(value: 'granted' | 'denied') {
  answer = value;
  reopened = false;
  document.cookie = `${CONSENT_COOKIE}=${value}; path=/; max-age=${CONSENT_SECONDS}; samesite=lax${domain()}`;
  if (value === 'granted') start();
  else stop();
  emit();
}

// gtag.js reads the `arguments` object, not an array.
const gtag: (...args: unknown[]) => void = function () {
  // eslint-disable-next-line prefer-rest-params
  (window.dataLayer ??= []).push(arguments);
};

const setDisabled = (off: boolean) =>
  Object.assign(window, { [`ga-disable-${GA_ID}`]: off });

export function start() {
  setDisabled(false);
  // Dev and preview hosts never report to the real property.
  if (loaded || !onSite()) return;
  loaded = true;
  gtag('consent', 'default', {
    analytics_storage: 'granted',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
  });
  gtag('js', new Date());
  gtag('config', GA_ID, {
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
  });
  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
  document.head.append(script);
}

function stop() {
  setDisabled(true);
  for (const name of ['_ga', `_ga_${GA_ID.slice(2)}`])
    document.cookie = `${name}=; path=/; max-age=0${domain()}`;
}

// Never pass anything a visitor typed.
export function track(event: string, params: Params = {}) {
  if (readConsent() !== 'granted') return;
  if (process.env.NODE_ENV === 'development')
    console.debug('[analytics]', event, params);
  if (loaded) gtag('event', event, params);
}

export function clickEvent(href: string | undefined): string {
  if (!href) return 'ui_click';
  const url = new URL(href);
  if (url.protocol === 'mailto:') return 'email_click';
  if (url.hostname === 'app.superslice.co') return 'console_click';
  if (url.hostname === 'apps.shopify.com') return 'shopify_click';
  return 'ui_click';
}
