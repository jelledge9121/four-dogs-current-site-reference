declare const __FDE_BROWSER_ANALYTICS_ENABLED__: boolean;
export const browserAnalyticsEnabled = typeof __FDE_BROWSER_ANALYTICS_ENABLED__ === 'boolean' && __FDE_BROWSER_ANALYTICS_ENABLED__;

export function productionAnalyticsHost(host: string) {
  return host === '4dogsentertainment.com' || host === 'www.4dogsentertainment.com';
}

export function browserAnalyticsRoute(path: string) {
  return /^\/(?:[a-z0-9-]+\/)*[a-z0-9-]*$/.test(path)
    && !/^\/(?:404|admin|api|staff|register|thank-you)(?:\/|$)/.test(path)
    && !/^\/christmas-bingo\/.+/.test(path);
}

export function privacyOptOut(headers: Headers) {
  return headers.get('Sec-GPC') === '1' || headers.get('DNT') === '1';
}

const googleTagManager = 'https://www.googletagmanager.com';
const googleAnalytics = 'https://*.google-analytics.com';

export function googleAnalyticsCsp(policy: string) {
  return policy
    .replace("script-src 'self' 'unsafe-inline'", `script-src 'self' 'unsafe-inline' ${googleTagManager}`)
    .replace("img-src 'self' data:", `img-src 'self' data: ${googleTagManager} ${googleAnalytics}`)
    + `; connect-src 'self' ${googleTagManager} ${googleAnalytics} https://*.analytics.google.com`;
}
