"""Run against an enabled loopback test site backed by a disposable database."""
import csv
import io
import os
import subprocess
from datetime import datetime
from zoneinfo import ZoneInfo
from urllib.parse import urlencode, urlparse
from uuid import uuid4
from playwright.sync_api import sync_playwright

base = os.environ["FDE_LOCAL_QA_URL"].rstrip("/")
if urlparse(base).hostname not in {"127.0.0.1", "::1", "localhost"}:
    raise SystemExit("Active registration tests require an isolated loopback site.")
password = os.environ["FDE_LOCAL_QA_OWNER_PASSWORD"]
guest = "=QA-" + uuid4().hex[:12]
with sync_playwright() as playwright:
    browser = playwright.chromium.launch()
    context = browser.new_context(viewport={"width": 390, "height": 844}, ignore_https_errors=True)
    # This test writes only to loopback and never sends analytics or third-party requests.
    context.route("**/*", lambda route: route.continue_() if urlparse(route.request.url).hostname in {"127.0.0.1", "::1", "localhost"} and not urlparse(route.request.url).path.startswith(("/api/analytics", "/christmas-bingo/metrics/")) else route.abort())
    page = context.new_page()
    page.goto(base + "/register/")
    # Astro dev can finish the HTML before its form module hydrates.
    page.wait_for_function("document.querySelector('#reg-event-title')?.textContent.trim()")
    event = page.locator("#reg-event option").first.get_attribute("value")
    page.fill("#reg-name", guest)
    page.fill("#reg-size", "6")
    page.click("#reg-submit")
    page.get_by_text("6 expected attendees", exact=False).wait_for()
    page.goto(base + "/register/?" + urlencode({"event": event}))
    page.get_by_role("link", name="Open your private registration").click()
    page.wait_for_load_state("networkidle")
    page.fill("#size", "3")
    page.click("#resize")
    page.get_by_text("3 expected attendees", exact=False).wait_for()
    page.wait_for_load_state("networkidle")

    def staff_get(**params):
        return context.request.get(base + "/api/staff/?" + urlencode(params))

    assert staff_get(mode="csv", eventId=event).status == 401
    login = context.request.post(base + "/api/staff/", headers={"Origin": base}, data={
        "action": "login", "username": "owner", "password": password
    })
    assert login.ok
    events = staff_get(mode="events").json()["events"]
    selected = next(row for row in events if row["id"] == event)
    for filters in [
        {"eventId": event},
        {"venueId": selected["venueId"], "from": selected["date"], "to": selected["date"]},
        {"from": selected["date"], "to": selected["date"]},
    ]:
        response = staff_get(mode="csv", **filters)
        assert response.ok
        rows = list(csv.DictReader(io.StringIO(response.body().decode("utf-8-sig"))))
        assert any(r["Group leader"] == "'" + guest and r["Expected group size"] == "3" for r in rows)
        active = [r for r in rows if r["Event ID"] == event and r["Registration status"] == "Active"]
        assert len(active) == selected["registeredGroups"]
        assert sum(int(r["Expected group size"]) for r in active) == selected["expectedPeople"]
    page.once("dialog", lambda dialog: dialog.accept())
    page.click("#cancel")
    page.get_by_role("heading", name="Registration canceled").wait_for()
    updated = next(r for r in staff_get(mode="events").json()["events"] if r["id"] == event)
    assert updated["registeredGroups"] == selected["registeredGroups"] - 1
    assert updated["expectedPeople"] == selected["expectedPeople"] - 3
    page.goto(base + "/staff/owner/")
    page.wait_for_selector("#compare a")
    assert context.request.get(base + "/staff/check-in/").status == 404
    for action in ("token", "redeem"):
        assert context.request.post(base + "/api/voucher/", headers={"Origin": base}, data={"action": action}).status == 403
    browser.close()
print("Accountless registration, recovery, updates, cancellation, forecasts, CSVs, and disabled digital redemption passed.")
