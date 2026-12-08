export const dynamic = "force-static";

// Search engines and AI search/assistant crawlers are welcome: the docs are
// meant to be found and cited. Crawlers that only collect model-training data
// are not. Each AI company runs these as separate bots, so blocking training
// doesn't stop ChatGPT, Claude, Perplexity or Google from citing the site.
// Google-Extended is left open on purpose: Google has one token for Gemini
// training and Gemini grounding, and we want Gemini citations (2026-12-08).
//
// This is a route rather than robots.ts because Next's robots metadata can't
// write the Content-Signal line (https://contentsignals.org), which says the
// same thing to every bot: search and AI answers yes, training no.
const TRAINING_ONLY = [
  "GPTBot", // OpenAI training (ChatGPT search uses OAI-SearchBot)
  "ClaudeBot", // Anthropic training (Claude search uses Claude-SearchBot)
  "anthropic-ai", // Anthropic's older training user agent
  "Applebot-Extended", // Apple Intelligence training; Siri/Spotlight use Applebot
  "CCBot", // Common Crawl, a common training corpus
  "Meta-ExternalAgent", // Meta AI training
  "FacebookBot", // Meta speech and language model training
  "Bytespider", // ByteDance
  "cohere-ai", // Cohere
];

const BODY = [
  ...TRAINING_ONLY.map((bot) => `User-Agent: ${bot}`),
  "Disallow: /",
  "",
  "User-Agent: *",
  "Content-Signal: search=yes, ai-input=yes, ai-train=no",
  "Allow: /",
  "",
  "Host: https://docs.superslice.co",
  "Sitemap: https://docs.superslice.co/sitemap.xml",
  "",
].join("\n");

export function GET() {
  return new Response(BODY, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
