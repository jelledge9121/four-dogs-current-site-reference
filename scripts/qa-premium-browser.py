"""Browser QA for Four Dogs premium motion on local Astro source. No form is submitted."""
import asyncio
import os
import time
import urllib.request
from pathlib import Path
from playwright.async_api import async_playwright
from qa_read_only import protect_context

BASE = os.environ.get("FOUR_DOGS_QA_URL", "http://127.0.0.1:4321")
SIZES = [
    ("iphone-se", 320, 740),
    ("iphone-medium", 375, 812),
    ("iphone-regular", 390, 844),
    ("iphone-large", 430, 932),
    ("tablet", 768, 1024),
    ("desktop", 1280, 800),
    ("desktop-wide", 1440, 900),
]


def ready():
    for _ in range(80):
        try:
            with urllib.request.urlopen(BASE, timeout=2) as response:
                if response.status == 200:
                    return
        except Exception:
            time.sleep(0.5)
    raise RuntimeError("Local Astro QA server did not become available")


async def main():
    ready()
    Path("qa-screenshots").mkdir(exist_ok=True)
    async with async_playwright() as pw:
        browser = await pw.chromium.launch(headless=True)
        try:
            for name, width, height in SIZES:
                context = await browser.new_context(viewport={"width": width, "height": height})
                await protect_context(context)
                page = await context.new_page()
                errors = []
                page.on("pageerror", lambda err: errors.append(str(err)))
                response = await page.goto(BASE + "/", wait_until="domcontentloaded")
                assert response is not None and response.status == 200, (name, "homepage response")
                heading = page.locator(".welcome h1")
                try:
                    await heading.wait_for(state="attached", timeout=8000)
                except Exception:
                    raise AssertionError((name, "home heading missing", await page.title(),
                                          (await page.locator("body").inner_text())[:1000]))
                assert await heading.count() == 1, (name, "duplicate homepage heading")
                hero = page.locator(".welcome")
                for label, href in [
                    ("Find a Game Night", "/events/"),
                    ("Plan an Event", "/booking/"),
                    ("Explore Weddings", "/weddings/"),
                    ("Private & Corporate Events", "/services/private-corporate-events/"),
                ]:
                    link = hero.get_by_role("link", name=label, exact=True)
                    assert await link.is_visible(), (name, label)
                    assert await link.get_attribute("href") == href, (name, href)
                assert await page.locator('main a[href="/booking/"]').count() >= 1
                assert await page.locator('main a[href="/for-venues/"]').is_visible()
                assert await page.locator('.paths article a').count() == 4
                assert await page.locator('.paths .game a[href="/events/"]').is_visible()
                assert await page.locator('.paths .game a[href="/things-to-do-columbia-sc/"]').is_visible()
                assert await page.locator('#navlinks a').count() == 6
                assert await page.locator('.welcome + #next-games').count() == 1
                assert 1 <= await page.locator('#next-games .night').count() <= 3
                assert await page.locator('.proof [data-featured-video] video[controls][preload="none"]').count() == 1
                await page.locator(".welcome img").wait_for()
                await page.locator(".welcome img").evaluate("(img) => img.decode()")
                await page.wait_for_timeout(400)
                image_loaded = await page.locator(".welcome img").evaluate(
                    "(img) => img.complete && img.naturalWidth > 0"
                )
                assert image_loaded, (name, "hero photo failed to load")
                # Animations must never leave skipped, below-fold content invisible.
                if width <= 430:
                    event_opacity = float(await page.locator("#next-games .night").first.evaluate(
                        "(el) => getComputedStyle(el).opacity"
                    ))
                    assert event_opacity > 0.95, (
                        name, "offscreen event hidden before scrolling", event_opacity
                    )

                overflow = await page.evaluate(
                    "document.documentElement.scrollWidth - document.documentElement.clientWidth"
                )
                assert overflow <= 1, (name, "horizontal overflow", overflow)
                if width <= 800:
                    menu = page.locator("header button.menu")
                    assert await menu.is_visible(), (name, "menu missing")
                    await menu.click()
                    assert await menu.get_attribute("aria-expanded") == "true"
                    assert await page.locator('#navlinks a[href="/events/"]').is_visible()
                    await page.keyboard.press("Escape")
                    assert await menu.get_attribute("aria-expanded") == "false"
                else:
                    assert not await page.locator("header button.menu").is_visible()
                    for href in ['/events/', '/weddings/', '/services/private-corporate-events/', '/for-venues/', '/about/', '/booking/']:
                        nav = page.locator(f'#navlinks a[href="{href}"]')
                        assert await nav.is_visible(), (name, href)
                        await nav.focus()
                        assert await nav.evaluate('(a) => document.activeElement === a')
                await page.locator(".paths .game img").first.scroll_into_view_if_needed()
                await page.wait_for_timeout(850)
                photo_opacity = float(await page.locator(".paths .game img").first.evaluate(
                    "(el) => getComputedStyle(el).opacity"
                ))
                assert photo_opacity > 0.95, (name, "photo reveal stayed hidden", photo_opacity)
                assert not errors, (name, "uncaught JS errors", errors)
                await page.evaluate("window.scrollTo({ top: 0, behavior: 'instant' })")
                await page.wait_for_timeout(250)
                await page.screenshot(path=f"qa-screenshots/{name}.png", full_page=True)
                print(f"PASS {name}: {width}x{height}, menu, content, image, event, scroll reveal, no overflow")
                # Verify the commercial pages at phone, tablet, and desktop sizes.
                venue_response = await page.goto(BASE + "/for-venues/", wait_until="domcontentloaded")
                assert venue_response is not None and venue_response.status == 200, (name, "venue partnerships response")
                assert await page.locator("main h1").count() == 1, (name, "venue H1")
                assert "A reason to put your place on next week’s calendar." in await page.locator("main h1").inner_text()
                assert await page.locator('main a[href="/booking/?service=Venue%20Entertainment"]').count() >= 1
                assert "Owner, Charter 803 Bar & Grill" in await page.locator("main").inner_text(), (name, "venue owner attribution")
                assert "Wedding Couple" not in await page.locator("main").inner_text(), (name, "incorrect wedding attribution")
                venue_image = page.locator('main img[src*="home-crowd-960"]').first
                await venue_image.scroll_into_view_if_needed()
                await venue_image.evaluate("(img) => img.decode()")
                assert await venue_image.evaluate("(img) => img.complete && img.naturalWidth > 0"), (name, "authentic venue photo")
                venue_overflow = await page.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth")
                assert venue_overflow <= 1, (name, "venue horizontal overflow", venue_overflow)
                if name in ("iphone-medium", "desktop"):
                    await page.screenshot(path=f"qa-screenshots/{name}-venues.png", full_page=True)

                bingo_response = await page.goto(BASE + "/services/music-bingo/", wait_until="domcontentloaded")
                assert bingo_response is not None and bingo_response.status == 200, (name, "Music Bingo response")
                assert await page.locator("main h1").inner_text() == "Music Bingo", (name, "Music Bingo heading")
                assert await page.locator('main a[href="/events/category/music-bingo/"]').count() >= 1
                assert await page.locator('main a[href="/booking/?service=Music%20Bingo"]').count() >= 1
                bingo_image = page.locator('main img[src*="music-bingo-charter-friends"]').first
                await bingo_image.scroll_into_view_if_needed()
                await bingo_image.evaluate("(img) => img.decode()")
                assert await bingo_image.evaluate("(img) => img.complete && img.naturalWidth > 0"), (name, "authentic Music Bingo photo")
                bingo_overflow = await page.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth")
                assert bingo_overflow <= 1, (name, "Music Bingo horizontal overflow", bingo_overflow)
                if name in ("iphone-medium", "desktop"):
                    await page.screenshot(path=f"qa-screenshots/{name}-music-bingo.png", full_page=True)

                # Verify that booking preselection reaches the real registered form without submitting.
                booking_response = await page.goto(BASE + "/booking/?service=Venue%20Entertainment", wait_until="domcontentloaded")
                assert booking_response is not None and booking_response.status == 200, (name, "booking response")
                assert await page.locator('form[name="booking"] select[name="service"]').input_value() == "Venue Entertainment", (name, "venue booking preselection")
                await page.goto(BASE + "/booking/?service=Corporate%20Event", wait_until="domcontentloaded")
                assert await page.locator('form[name="booking"] select[name="service"]').input_value() == "Corporate Event", (name, "corporate booking preselection")
                print(f"PASS {name}: venue owner proof, venue/Music Bingo images and CTAs, responsive overflow, booking preselection")

                # Check the revised public event across the same phone, tablet, and desktop widths.
                event_path = "/events/the-reunion-the-ultimate-reality-tv-trivia-night-charter-803-2026-11-05/"
                event_response = await page.goto(BASE + event_path, wait_until="domcontentloaded")
                assert event_response is not None and event_response.status == 200, (name, "event URL")
                assert (await page.locator(".event-detail-hero h1").inner_text()) == (
                    "SCI-FI LEGENDS: The Ultimate Sci-Fi Trivia Night"
                ), (name, "sci-fi event heading")
                detail = await page.locator(".event-detail-body").inner_text()
                header = await page.locator(".event-detail-hero").inner_text()
                assert "Sir Patrick Stewart" in detail and "Join Joey" in detail, (name, "tribute or host missing")
                assert "This listing is kept for reference." in detail and "This date has passed." in header, (name, "archive status")
                assert "Message Charter 803 directly to reserve your table" not in detail, (name, "expired reservation instruction")
                assert "November 5, 2026" in header and "6:30 PM" in header, (name, "event date/time")
                assert "Charter 803 Bar & Grill" in header and "Lexington, SC" in header, (name, "venue")
                assert "THE REUNION" not in (header + detail), (name, "old promo copy remains")
                meta_description = await page.locator('meta[name="description"]').get_attribute("content")
                assert meta_description and "SCI-FI LEGENDS" in meta_description, (name, "SEO description")
                event_overflow = await page.evaluate(
                    "document.documentElement.scrollWidth - document.documentElement.clientWidth"
                )
                assert event_overflow <= 1, (name, "event page horizontal overflow", event_overflow)
                assert await page.locator('a[href="/events/"]').count() >= 1, (name, "events navigation")
                await page.screenshot(path=f"qa-screenshots/{name}-sci-fi-legends.png", full_page=True)
                listing_response = await page.goto(BASE + "/events/?view=archive", wait_until="domcontentloaded")
                assert listing_response is not None and listing_response.status == 200, (name, "event calendar")
                assert await page.locator(f'a[href="{event_path}"]').count() >= 1, (
                    name, "calendar link to original event URL"
                )
                print(f"PASS {name}: SCI-FI LEGENDS event, SEO, expired reservation suppression, layout and calendar link")
                # Actual subscription journeys at the existing QA viewport sizes.
                directory = await page.goto(BASE + "/calendar/", wait_until="domcontentloaded")
                assert directory and directory.status == 200, (name, "calendar directory")
                assert await page.locator(".venue-calendar-link").count() >= 1
                assert await page.locator('a[href="/calendar/all/"]').count() == 1
                assert await page.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth") <= 1
                await page.screenshot(path=f"qa-screenshots/{name}-calendar-directory.png", full_page=True)
                await page.goto(BASE + "/calendar/charter-803/", wait_until="domcontentloaded")
                assert await page.get_by_role("link", name="Subscribe in Apple Calendar").count() == 1
                assert (await page.get_by_role("link", name="Subscribe in Apple Calendar").get_attribute("href")).startswith("webcal:")
                await page.locator('.subscription-platform').nth(0).locator('summary').click()
                assert await page.get_by_text("From URL", exact=False).first.is_visible()
                await page.locator(".subscription-platform").nth(1).locator("summary").click()
                assert await page.get_by_text("Subscribe from web", exact=False).first.is_visible()
                assert (await page.locator("[data-calendar-feed]").input_value()).endswith("/calendar/charter-803.ics")
                assert await page.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth") <= 1
                await page.screenshot(path=f"qa-screenshots/{name}-calendar-subscription.png", full_page=True)
                await page.goto(BASE + "/events/", wait_until="domcontentloaded")
                saves=page.locator(".calendar-card-save:visible")
                if not await saves.count() and await page.locator(".started .calendar-card-save").count():
                    await page.locator(".started > summary").click()
                    await saves.first.wait_for()
                if await saves.count():
                    await saves.first.click()
                    await page.locator("#add-to-calendar").wait_for()
                    await page.locator("#add-to-calendar[open]").wait_for()
                    assert await page.locator("#add-to-calendar").evaluate("(el) => el.open")
                    downloads = await page.locator(".calendar-event-links a").evaluate_all("links => links.map(link => link.href)")
                    assert len(downloads) == len(set(downloads))
                    assert await page.locator('[data-calendar-action="calendar_event_save_ics"]').count() == 1
                    assert len(downloads) == (1 if await page.locator(".calendar-event-options > p.fine").count() else 2)
                    await page.screenshot(path=f"qa-screenshots/{name}-calendar-event-save.png", full_page=True)
                print(f"PASS {name}: calendar directory, subscription instructions, event save and responsive overflow")
                await context.close()

            reduced = await browser.new_context(
                viewport={"width": 390, "height": 844}, reduced_motion="reduce"
            )
            await protect_context(reduced)
            page = await reduced.new_page()
            await page.goto(BASE + "/", wait_until="domcontentloaded")
            await page.locator(".paths .game img").first.scroll_into_view_if_needed()
            opacity = await page.locator(".paths .game img").first.evaluate(
                "(el) => getComputedStyle(el).opacity"
            )
            assert float(opacity) == 1.0, ("reduced motion hid content", opacity)
            animation = await page.locator(".welcome h1").evaluate(
                "(el) => getComputedStyle(el).animationName"
            )
            assert animation == "none", ("reduced motion animation active", animation)
            await reduced.close()
            print("PASS prefers-reduced-motion")

            no_js = await browser.new_context(viewport={"width": 390, "height": 844},
                                              java_script_enabled=False)
            await protect_context(no_js)
            page = await no_js.new_page()
            await page.goto(BASE + "/", wait_until="domcontentloaded")
            assert await page.locator("#next-games .night").count() >= 1
            await page.locator(".paths .game img").first.scroll_into_view_if_needed()
            opacity = await page.locator(".paths .game img").first.evaluate(
                "(el) => getComputedStyle(el).opacity"
            )
            assert float(opacity) == 1.0, ("no-JS content hidden", opacity)
            await page.goto(BASE + "/booking/", wait_until="domcontentloaded")
            assert await page.locator("form").count() >= 1, "booking form missing"
            await page.goto(BASE + "/calendar/charter-803/", wait_until="domcontentloaded")
            assert await page.get_by_role("link", name="Subscribe in Apple Calendar").count() == 1
            assert await page.locator("[data-calendar-feed]").count() == 1
            await page.locator(".subscription-platform").first.locator("summary").click()
            assert await page.get_by_text("From URL", exact=False).first.is_visible()
            await no_js.close()
            print("PASS no-JS reveal fallback and booking-form page (submission not attempted)")
        finally:
            await browser.close()


if __name__ == "__main__":
    asyncio.run(main())
