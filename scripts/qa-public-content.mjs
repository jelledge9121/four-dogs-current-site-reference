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
