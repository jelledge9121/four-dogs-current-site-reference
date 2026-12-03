"""Check actual hit targets over the Christmas hero in desktop and mobile navigation."""
import asyncio
import os

from playwright.async_api import async_playwright
from qa_read_only import protect_context


async def check_dropdown(page):
    nav = page.get_by_role("navigation", name="Primary", exact=True)
    menu = nav.get_by_role("button", name="Menu", exact=True)
    if await menu.is_visible():
        await menu.click()
        assert await menu.get_attribute("aria-expanded") == "true"

    summary = nav.locator("summary")
    await summary.focus()
    await page.keyboard.press("Enter")
    links = nav.locator(".dropdown a")
    assert await links.count() > 0
    for link in await links.all():
        # Visibility alone passes when a later stacking context covers the link.
        await link.click(trial=True, timeout=3000)
    await page.keyboard.press("Escape")
    assert await summary.evaluate("el => !el.parentElement.open && el === document.activeElement")


async def main():
    base = os.environ.get("FOUR_DOGS_QA_URL", "http://127.0.0.1:4321")
    async with async_playwright() as pw:
        browser = await pw.chromium.launch(executable_path=os.environ.get("CHROME_PATH"))
        for width in (375, 1440):
            context = await browser.new_context(viewport={"width": width, "height": 900})
            await protect_context(context)
            page = await context.new_page()
            await page.goto(base + "/christmas-bingo/")
            await check_dropdown(page)
            await context.close()
        await browser.close()


if __name__ == "__main__":
    asyncio.run(main())
