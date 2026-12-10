const privateCopy = [
  /verified against internal records/i,
  /attendance data is not published here/i,
  /created for SEO purposes/i,
  /partner outcomes remain unverified/i,
  /pending owner approval/i,
  /updated to comply with Google.s spam policies/i,
  /based on internal performance reports/i,
  /this content demonstrates E-E-A-T/i,
];

const privateArtifactPath = /(?:^|\/)(?:\.env(?:\.[^/]+)?|\.git(?:\/|$)|AGENTS\.md$|[^/]*(?:search-console-export|host-attendance-report|partner-contract|private-implementation-report)[^/]*)/i;
const privateKey = /-----BEGIN (?:[A-Z]+ )?PRIVATE KEY-----/;

export function checkPublicArtifact(path, content) {
  const errors = [];
  if (privateArtifactPath.test(path)) errors.push(`${path}: private artifact in public output`);
  if (privateKey.test(content)) errors.push(`${path}: private key marker in public output`);
  const searchable = content.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');
  for (const pattern of privateCopy) {
    if (pattern.test(searchable) || pattern.test(content)) {
      errors.push(`${path}: internal editorial language in public output`);
      break;
    }
  }
  return errors;
}

export function checkPublicSitemap(xml, origin) {
  const errors = [];
  const seen = new Set();
  for (const [, location] of xml.matchAll(/<loc>([^<]+)<\/loc>/g)) {
    const url = new URL(location);
    if (url.origin !== origin || url.search || url.hash
      || /\/(?:admin|staff|api|register|thank-you)(?:\/|$)/.test(url.pathname)
      || /\/christmas-bingo\/(?:forms|entry-received|recommendation-received)(?:\/|$)/.test(url.pathname)) {
      errors.push(`Invalid public sitemap location: ${location}`);
    }
    if (seen.has(location)) errors.push(`Duplicate sitemap location: ${location}`);
    seen.add(location);
  }
  return errors;
}

export function auditSearchCopy(pages) {
  const descriptions = new Map();
  const candidates = [];
  const errors = [];
  const overlaps = [];
  for (const [path, html] of pages) {
    const description = html.match(/<meta name="description" content="([^"]+)"/)?.[1]
      .toLowerCase().replace(/\s+/g, ' ').trim();
    if (description) {
      const original = descriptions.get(description);
      if (original) errors.push(`Duplicate description: ${original} and ${path}`);
      else descriptions.set(description, path);
    }
    if (!/^\/(?:areas\/|services\/|guides\/|(?:music-bingo|trivia-night|dj-services|wedding-dj|private-event-dj|restaurant-entertainment|corporate-event-entertainment)-)/.test(path)) continue;
    const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1] ?? '';
    const words = main.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ')
      .replace(/<[^>]*>/g, ' ').toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
    if (words.length < 100) continue;
    const phrases = new Set();
    for (let start = 0; start <= words.length - 5; start++) {
      phrases.add(words.slice(start, start + 5).join(' '));
    }
    candidates.push({ path, phrases });
  }
  for (const [index, left] of candidates.entries()) {
    for (const right of candidates.slice(index + 1)) {
      const shared = [...left.phrases].filter(phrase => right.phrases.has(phrase)).length;
      const union = left.phrases.size + right.phrases.size - shared;
      if (shared / union >= 0.65) overlaps.push(`Review overlapping content: ${left.path} and ${right.path}`);
    }
  }
  return { errors, overlaps };
}
