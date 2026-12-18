"""Read-only browser checks; no inquiry, signup, ticket or analytics is sent."""
import asyncio
import json
import os
from pathlib import Path
from playwright.async_api import async_playwright
from qa_read_only import protect_context

BASE = os.environ.get('FOUR_DOGS_QA_URL', 'http://127.0.0.1:3000')
async def main():
    async with async_playwright() as pw:
        options = {'headless': True}
        if os.environ.get('CHROME_PATH'):
            options['executable_path'] = os.environ['CHROME_PATH']
        browser = await pw.chromium.launch(**options)
        results = []
        for width in [320, 390, 768, 1440]:
            context = await browser.new_context(viewport={'width': width, 'height': 900}, reduced_motion='reduce', ignore_https_errors=os.environ.get('QA_MANAGED_PROXY') == '1')
            await protect_context(context)
            page = await context.new_page()
            errors = []
            page.on('pageerror', lambda err: errors.append(str(err)))
            await page.goto(BASE + '/', wait_until='networkidle')
            if width < 800:
                menu = page.locator('header button.menu')
                await menu.click()
                assert await menu.get_attribute('aria-expanded') == 'true'
                await page.keyboard.press('Escape')
                assert await menu.get_attribute('aria-expanded') == 'false'
            for service in ['Venue Entertainment', 'Corporate Event', 'Private Event', 'Wedding DJ / Entertainment']:
                from urllib.parse import quote
                await page.goto(BASE + '/booking/?service=' + quote(service, safe=''), wait_until='networkidle')
                assert await page.locator('#service').input_value() == service
                await page.locator('#optional-details > summary').click()
                assert await page.locator('[data-company]').is_visible() == (service == 'Corporate Event')
                assert await page.locator('[data-venue-partnership]').is_visible() == (service == 'Venue Entertainment')
            await page.goto(BASE + '/events/doggone-matchmas-holiday-singles-social-charter-803-2026-12-03/', wait_until='networkidle')
            assert await page.locator('.event-postponed-label').inner_text() == 'POSTPONED'
            assert await page.locator('a[href*="/register/?event="]').count() == 0
            assert await page.locator('[data-event-action="registration_click"]').count() == 0
            await page.goto(BASE + '/for-venues/', wait_until='networkidle')
            assert await page.locator('.case-card').count() == 5
            for img in await page.locator('.case-image img').all():
                await img.scroll_into_view_if_needed()
                await page.wait_for_timeout(150)
                await img.evaluate('(img) => img.decode()')
            assert await page.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
            assert not errors, errors
            results.append({'width': width, 'navigation': 'pass', 'booking_preselection': 'pass', 'postponed': 'pass', 'five_authentic_case_images': 'pass', 'page_errors': errors})
            await context.close()
        # Disabled JavaScript still exposes event details and the native booking form.
        context = await browser.new_context(java_script_enabled=False, ignore_https_errors=os.environ.get('QA_MANAGED_PROXY') == '1')
        await protect_context(context)
        page = await context.new_page()
        await page.goto(BASE + '/events/')
        assert await page.locator('.event-row').count() > 0
        await page.goto(BASE + '/booking/')
        assert await page.locator('form[name="booking"][method="POST"] input[name="form-name"]').input_value() == 'booking'
        await context.close()
        await browser.close()
        Path('artifacts').mkdir(exist_ok=True)
        Path('artifacts/competitive-flow-results.json').write_text(json.dumps(results, indent=2))
        print(json.dumps(results, indent=2))

asyncio.run(main())
