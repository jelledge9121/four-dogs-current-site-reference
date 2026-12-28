"""Regression checks against a local build. Every POST and external request is intercepted."""
import asyncio
import os
from urllib.parse import parse_qs, urlsplit

from playwright.async_api import async_playwright

BASE = os.environ.get("FOUR_DOGS_QA_URL", "http://127.0.0.1:4321").rstrip("/")


async def main():
    if urlsplit(BASE).hostname not in {"127.0.0.1", "localhost", "::1"}:
        raise ValueError("Run these simulated booking checks against a local build.")

    async with async_playwright() as playwright:
        browser = await playwright.chromium.launch()
        context = await browser.new_context(service_workers="block", viewport={"width": 390, "height": 844})
        submissions = []
        # Exercise the production hostname guard without contacting the public site.
        # Fulfill every resource from the loopback build, even on the virtual origin.
        fixture = "https://4dogsentertainment.com"

        async def intercept(route):
            request = route.request
            target = urlsplit(request.url)
            virtual = request.url.startswith(fixture + "/")
            if not virtual and target.netloc != urlsplit(BASE).netloc:
                return await route.abort()
            if virtual and request.method == "POST" and target.path == "/thank-you/":
                submissions.append(parse_qs(request.post_data or ""))
                return await route.fulfill(status=503 if len(submissions) == 1 else 200, body="")
            if request.method != "GET":
                return await route.abort()
            local = BASE + target.path + ("?" + target.query if target.query else "")
            response = await context.request.get(local, max_redirects=0)
            await route.fulfill(response=response)

        await context.route("**/*", intercept)
        page = await context.new_page()
        try:
            for path in ["/", "/events/", "/booking/", "/weddings/", "/for-venues/",
                         "/booking/?service=Wedding%20DJ%20%2F%20Entertainment"]:
                await page.goto(BASE + path)
                await page.add_style_tag(content="html{font-size:200% !important}")
                for width in (320, 390, 768, 1440):
                    await page.set_viewport_size({"width": width, "height": 844})
                    assert await page.evaluate("document.documentElement.scrollWidth <= innerWidth"), (path, width)
                    if path == "/":
                        # A squeezed title can wrap one letter per line without causing overflow.
                        assert await page.locator(".night h3").evaluate_all(
                            "titles => titles.every(t => t.clientWidth >= Math.min(innerWidth * .75, 270))"
                        ), width

            await page.set_viewport_size({"width": 390, "height": 844})

            await page.goto(BASE + "/events/?venue=wesco")
            await page.get_by_role("link", name="Tonight", exact=True).click()
            query = parse_qs(urlsplit(page.url).query)
            assert query["range"] == ["tonight"] and query["venue"] == ["wesco"]
            assert await page.get_by_role("link", name="Tonight", exact=True).get_attribute("aria-current")
            assert await page.locator("#event-results").is_visible()

            await page.goto(BASE + "/")
            await page.set_viewport_size({"width": 320, "height": 680})
            await page.add_style_tag(content="html{font-size:200% !important}")
            opener = page.locator("footer [data-pack-open]")
            await opener.click()
            dialog = page.get_by_role("dialog")
            assert await dialog.is_visible()
            assert await dialog.evaluate("e => e.scrollWidth <= e.clientWidth")
            assert (await dialog.locator("[data-pack-sms]").first.get_attribute("href")).startswith("sms:")
            await page.keyboard.press("Shift+Tab")
            assert await dialog.locator("button").last.evaluate("b => b === document.activeElement")
            await page.keyboard.press("Escape")
            assert not await dialog.is_visible() and await opener.evaluate("b => b === document.activeElement")

            await page.goto(BASE + "/booking/?service=Corporate%20Event")
            await page.fill('[name="email"]', "qa@example.invalid")
            await page.fill('[name="name"]', "Local QA")
            await page.locator('#inquiry button[type="submit"]').click()
            assert "Nothing was sent" in await page.locator(".form-state").inner_text()
            assert not submissions

            await page.goto(fixture + "/booking/?service=Venue%20Entertainment&utm_source=facebook")
            form = page.locator('form[name="booking"]')
            submit = form.locator('button[type="submit"]')
            assert await submit.inner_text() == "Ask About a Venue Partnership"
            await form.locator("#inquiry-heading").click()
            email = form.locator('[name="email"]')
            assert await form.locator("[data-venue-partnership]").is_visible()
            await submit.click()
            await email.fill("incomplete")
            assert await email.get_attribute("aria-invalid") == "true"
            error_id = await email.get_attribute("aria-describedby")
            assert error_id and await page.locator("#" + error_id).is_visible()
            await email.fill("qa@example.invalid")
            assert await email.get_attribute("aria-invalid") is None
            await form.locator('[name="name"]').fill("Local QA")
            await form.locator('[name="preferred-weeknight"]').select_option("Thursday")
            await form.locator('[name="service"]').select_option("Corporate Event")
            assert not await form.locator("[data-venue-partnership]").is_visible()
            assert await submit.inner_text() == "Request a Company Event Quote"
            await form.locator("details details > summary").click()
            await form.locator('[name="contact-method"]').select_option("Text message")
            await submit.click()
            assert await form.locator('[name="phone"]').get_attribute("aria-invalid") == "true"
            assert not submissions
            await form.locator('[name="contact-method"]').select_option("Email")
            assert await form.locator('[name="phone"]').get_attribute("aria-invalid") is None

            await submit.click()
            await form.get_by_text("We couldn’t confirm receipt.", exact=False).wait_for()
            assert await email.input_value() == "qa@example.invalid" and await submit.is_enabled()
            await submit.click()
            await page.wait_for_url(fixture + "/thank-you/")
            assert "An inquiry is not a confirmed booking" in await page.locator("main").inner_text()
            assert len(submissions) == 2 and submissions[0] == submissions[1]
            assert submissions[1]["form-name"] == ["booking"]
            assert submissions[1]["service"] == ["Corporate Event"]
            assert "preferred-weeknight" not in submissions[1]
            print("Passed enlarged text, calendar filtering, SMS focus and mocked booking failure/retry/success.")
        finally:
            await browser.close()


if __name__ == "__main__":
    asyncio.run(main())
