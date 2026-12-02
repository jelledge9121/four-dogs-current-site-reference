"""Keep hosted browser acceptance out of customer writes and analytics."""
from urllib.parse import urlparse

async def protect_context(context):
    async def intercept(route):
        request = route.request
        url = urlparse(request.url)
        if request.method not in {"GET", "HEAD", "OPTIONS"} or url.path.startswith(("/api/analytics", "/christmas-bingo/metrics/")) or any(host in url.netloc for host in ("google-analytics.com", "analytics.google.com", "googletagmanager.com")):
            await route.abort()
        else:
            await route.continue_()
    await context.route("**/*", intercept)
