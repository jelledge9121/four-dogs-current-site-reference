"""Verify primary links actually receive pointer and keyboard input over page content."""
import asyncio
import os

from playwright.async_api import async_playwright
from qa_read_only import protect_context


async def check_navigation(page):
    nav = page.get_by_role("navigation", name="Primary", exact=True)
    menu = nav.get_by_role("button", name="Menu", exact=True)
    booking = nav.get_by_role("link", name="Plan an Event", exact=True)
    assert await booking.get_attribute("href") == "/booking/"
    await booking.click(trial=True)
    mobile = await menu.is_visible()
    if mobile:
        await menu.focus()
        await page.keyboard.press("Enter")
        assert await menu.get_attribute("aria-expanded") == "true"
        await page.keyboard.press("Tab")
        assert await nav.locator("#navlinks a").first.evaluate("a => a === document.activeElement")
        assert await page.evaluate("""() => document.querySelector('#navlinks').getBoundingClientRect().bottom
            <= document.querySelector('main').getBoundingClientRect().top""")

    links = nav.locator("#navlinks a:visible")
    assert await links.count() == (5 if mobile else 6)
    for link in await links.all():
        await link.click(trial=True, timeout=3000)
        await link.focus()
        assert await link.evaluate("a => a === document.activeElement")
    if mobile:
        await page.keyboard.press("Escape")
        assert await menu.evaluate("el => el.getAttribute('aria-expanded') === 'false' && el === document.activeElement")
        await page.keyboard.press("Space")
        await page.keyboard.press("Shift+Tab")
        assert await menu.get_attribute("aria-expanded") == "false"
        assert await booking.evaluate("el => el === document.activeElement")
        await menu.click()
        await menu.click()
        assert await links.count() == 0


async def main():
    base = os.environ.get("FOUR_DOGS_QA_URL", "http://127.0.0.1:4321")
    async with async_playwright() as pw:
        browser = await pw.chromium.launch(executable_path=os.environ.get("CHROME_PATH"))
        for width in (320, 375, 390, 768, 801, 1440):
            context = await browser.new_context(viewport={"width": width, "height": 900})
            await protect_context(context)
            page = await context.new_page()
            for path in ["/", "/christmas-bingo/"]:
                await page.goto(base + path)
                await check_navigation(page)
                print(f"PASS {width} {path}")
            await context.close()
        await browser.close()


if __name__ == "__main__":
    asyncio.run(main())
