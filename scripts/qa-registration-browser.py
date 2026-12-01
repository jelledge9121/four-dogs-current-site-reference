"""Read-only registration smoke tests for unconfigured sites and configured hosted sites.

The default requires registration to fail closed. Pass --allow-enabled for a
configured hosted target. Preview targets must retain their noindex header. No submissions are sent.
"""
import argparse
import asyncio
import os
from urllib.parse import urlsplit
from playwright.async_api import async_playwright
from qa_read_only import protect_context

BASE = os.environ.get("FOUR_DOGS_QA_URL", "http://127.0.0.1:4321").rstrip("/")

async def guarded_get(context, url):
    # Share the browser proxy and read-only request policy; APIRequestContext
    # can use a different transport on managed release computers.
    page = await context.new_page()
    try:
        response = await page.goto(url, wait_until="domcontentloaded")
        assert response is not None
        return response
    finally:
        await page.close()

async def inspect(browser, width, allow_enabled):
    ctx = await browser.new_context(viewport={"width":width,"height":860},
                                    reduced_motion="reduce", java_script_enabled=True)
    await protect_context(ctx)
    page = await ctx.new_page()
    for route,heading in [
        ("/register/","Register your group. Come have fun."),
        ("/staff/","Registration dashboard")]:
        response=await page.goto(BASE+route,wait_until="domcontentloaded",timeout=45000)
        assert response and response.status==200,(route,response.status if response else None)
        assert heading in await page.locator("main h1").inner_text(),route
        overflow=await page.evaluate("document.documentElement.scrollWidth-document.documentElement.clientWidth")
        assert overflow<=1,(route,"horizontal overflow",width,overflow)
    # Paper vouchers intentionally disable the digital scanner. An enabled
    # scanner must still redirect unauthenticated visitors to staff sign-in.
    response=await page.goto(BASE+"/staff/check-in/",wait_until="domcontentloaded")
    assert response is not None
    if response.status==404:
        assert "Paper vouchers are available from the host." in await page.locator("body").inner_text()
    else:
        assert response.status==200 and page.url.rstrip("/").endswith("/staff"),"scanner must require staff authentication"
    response=await page.goto(BASE+"/staff/owner/",wait_until="domcontentloaded")
    assert response and response.status==200 and page.url.rstrip("/").endswith("/staff"),"owner dashboard must redirect to staff sign-in when unauthenticated"
    response=await page.goto(BASE+"/register/",wait_until="domcontentloaded")
    assert response and response.ok
    staff = await guarded_get(ctx, BASE + "/api/staff/?mode=events")
    registration = page.locator("form#free-registration")
    if allow_enabled and staff.status == 401:
        if (urlsplit(BASE).hostname or "").startswith("deploy-preview-"):
            assert "noindex" in response.headers.get("x-robots-tag", ""), "hosted previews must not be indexed"
        assert await registration.count() <= 1
        if await registration.count():
            assert await registration.locator("#reg-event option").count() > 0
            assert await registration.locator("#reg-submit").is_visible()
        else:
            assert await page.get_by_role("heading", name="No open registrations at the moment").is_visible()
    else:
        assert staff.status == 503, "unconfigured staff access must fail closed"
        assert await page.locator('meta[name="robots"][content*="noindex"]').count() == 1
        assert await page.get_by_text("Online registration is not available yet.").count() == 1
        assert await registration.count() == 0, "must not collect data without infrastructure"
        response = await page.goto(BASE + "/events/", wait_until="domcontentloaded")
        assert response and response.ok
        assert await page.get_by_role("link", name="RSVP").count() == 0
    event_id = 'charter-803-2026-12-03'
    event_path = '/events/doggone-matchmas-holiday-singles-social-charter-803-2026-12-03/'
    notice = "Doggone Matchmas has been postponed. All registered guests will receive a full refund shortly. We look forward to announcing a new date in the future."
    for route in [event_path, '/events/?view=updates', '/register/?event='+event_id]:
        response = await page.goto(BASE+route, wait_until='domcontentloaded')
        assert response and response.ok, route
        scope = page.locator('[data-event-id="'+event_id+'"]') if 'view=updates' in route else page.locator('main')
        assert await scope.get_by_text('POSTPONED', exact=True).is_visible(), route
        assert await scope.get_by_text(notice, exact=True).is_visible(), route
        assert await scope.locator('a[href*="263181332727052"], a[href*="/register/?event='+event_id+'"], #free-registration, #add-to-calendar').count() == 0, route
        assert await page.evaluate('document.documentElement.scrollWidth-document.documentElement.clientWidth') <= 1, route
        if route == event_path or 'view=updates' in route:
            from pathlib import Path
            Path('qa-screenshots').mkdir(exist_ok=True)
            await page.screenshot(path='qa-screenshots/matchmas-'+('detail' if route==event_path else 'updates')+'-'+str(width)+'.png',full_page=True)
    for route in ['/events/', '/events/?venue=charter-803', '/venues/charter-803-trivia-music-bingo-lexington-sc/']:
        await page.goto(BASE+route, wait_until='domcontentloaded')
        assert await page.locator('[data-event-id="'+event_id+'"]').count() == 0, route
    assert (await guarded_get(ctx, BASE+'/calendar/event/'+event_id+'.ics')).status == 404
    result=await guarded_get(ctx, BASE+"/api/registration/")
    assert result.status==405,"registration must not be allowed via GET"
    await ctx.close()

async def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--allow-enabled", action="store_true")
    args = parser.parse_args()
    async with async_playwright() as p:
        browser=await p.chromium.launch()
        for width in [375,430,1280]:
            await inspect(browser,width,args.allow_enabled)
        await browser.close()
    print("Registration safety and responsive smoke checks passed.")

if __name__=="__main__":
    asyncio.run(main())
