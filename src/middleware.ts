import { defineMiddleware } from 'astro:middleware';
import { browserAnalyticsEnabled, browserAnalyticsRoute, googleAnalyticsCsp, productionAnalyticsHost, privacyOptOut } from './lib/browser-analytics';
export const onRequest = defineMiddleware(async (context,next) => {
  const response=await next();
  if (!context.isPrerendered) {
    // Only generated public .ics responses opt into a short cache. All other SSR routes retain no-store.
    const calendarFeed = /^\/calendar\/(?:event\/)?[^/]+\.ics\/?$/.test(context.url.pathname) && response.headers.get('Content-Type')?.startsWith('text/calendar') && [200,304].includes(response.status);
    if (!calendarFeed) response.headers.set('Cache-Control','no-store');
    response.headers.set('X-Content-Type-Options','nosniff');
    response.headers.set('X-Frame-Options','SAMEORIGIN');
    response.headers.set('Referrer-Policy','strict-origin-when-cross-origin');
    response.headers.set('Permissions-Policy',(context.url.pathname.replace(/\/$/,'')==='/staff/check-in'?'camera=(self)':'camera=()')+', microphone=(), geolocation=()');
    if(context.url.pathname.startsWith('/staff') || context.url.pathname.startsWith('/api/') || (context.url.pathname.startsWith('/register/confirmation') || context.url.pathname.startsWith('/register/campaign'))) {
      response.headers.set('X-Robots-Tag','noindex,nofollow');
      response.headers.set('Referrer-Policy','no-referrer');
      response.headers.set('Content-Security-Policy',"default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; connect-src 'self'; form-action 'self'; base-uri 'self'");
    } else if(context.url.pathname.startsWith('/admin')) {
      // Decap's AJV configuration validator compiles functions at runtime.
      // This exception is limited to the editor; public pages keep their original policy.
      response.headers.set('X-Robots-Tag','noindex,nofollow');
      response.headers.set('Content-Security-Policy',"default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://unpkg.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://avatars.githubusercontent.com https://raw.githubusercontent.com; connect-src 'self' https://api.github.com https://api.netlify.com https://raw.githubusercontent.com; font-src 'self' data:; worker-src 'self' blob:; frame-src 'self' https://api.netlify.com; form-action 'self'; base-uri 'self'");
    } else if (context.url.pathname.replace(/\/$/,'') === '/christmas-bingo') {
      response.headers.set('Content-Security-Policy',"default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; frame-src https://open.spotify.com; form-action 'self'; base-uri 'self'");
    } else response.headers.set('Content-Security-Policy',"default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; frame-src https://trivianearme.net; form-action 'self'");
    const csp = response.headers.get('Content-Security-Policy');
    if (csp && response.status === 200 && response.headers.get('Content-Type')?.includes('text/html')
      && browserAnalyticsEnabled && productionAnalyticsHost(context.url.hostname)
      && browserAnalyticsRoute(context.url.pathname) && !privacyOptOut(context.request.headers)) {
      response.headers.set('Content-Security-Policy', googleAnalyticsCsp(csp));
    }
  }
  return response;
});
