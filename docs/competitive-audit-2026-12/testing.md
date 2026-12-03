# Verification and release limits

December 2, 2026. Candidate feature branch; owner release approval pending.

- `npm ci` completed with the existing lockfile. No dependency changes.
- `npm run build` passed with Node 24: 62 event/registration/calendar tests plus 13 motion/venue/Christmas tests; Astro check reported zero errors. Static QA verified 32 pages; SSR QA verified 191 dynamic routes, 137 event schemas and 253 rendered requests.
- `node --import tsx --test tests/competitive-audit.test.ts` passed: analytics fixed-name acceptance, origin/hostname rejection, and approved winter schedule/legacy-ID contracts.
- Read-only browser sweep covered all ten requested priority pages plus calculator, on production baseline and built candidate at 390 and 1440 px. HTTP status, one H1, JSON-LD parsing and horizontal overflow assertions passed.
- Calculator: default $590 before fee; entering $150 fee gives $440; zero guests gives -$400 with entered fee and existing costs. Inputs never saved or sent.
- `scripts/qa-competitive-audit.py` verifies 320/390/768/1440 px navigation, Escape closing, venue/corporate/private inquiry preselection, conditional venue fields, Matchmas postponed state with no registration or ticket solicitation, all five genuine case-photo decodes, reduced motion, no uncaught page errors, and no-JS calendar/native inquiry form. Local and Netlify deploy-preview runs passed. The hosted native-form assertion checks form identity rather than data-netlify, which Netlify removes during form detection.
- Shared `qa_read_only.py` blocks every non-read request and analytics. No customer inquiry, newsletter subscription, SMS, RSVP, purchase, email or live data write was executed. Calendar/registration/postponement cases are also covered in the existing automated suite.
- Existing static and SSR QA checks canonical URLs, sitemap discovery, internal links/assets, event feeds, calendar subscription/save routes, archive chronology, missing routes, status labels and structured data. Netlify preview checks validate deployed headers/redirect rules separately.

## Deliberate limits

Actual accepted inquiry notification delivery, newsletter provider signup, SMS enrollment, payment, live RSVP/database behavior and end-to-end analytics collector receipt were not exercised against production. Existing isolated CI database tests remain in place. Analytics browser requests are blocked during QA; no DebugView receipt is claimed. External social login/account actions were not performed. No Lighthouse or third-party accessibility certification is claimed; responsive, heading, keyboard/navigation and schema checks are scoped evidence, not a full accessibility conformance audit.

Local Astro dev could not start with the existing Netlify Edge emulator in this environment. Local browser checks used the actual built Netlify SSR handler plus generated static files, with no source/config bypass committed. Build and SSR QA used the normal project commands. Browser-only trust override was required for the environment's managed HTTPS interception; shell HTTPS checks retained verification.

Generated files restored from existing ZIP archives and build outputs remain local and uncommitted. They are not unrelated source changes. `git diff --check` passed.

## Review links

- [Pull request #58](https://github.com/jelledge9121/four-dogs-current-site-reference/pull/58)
- [Netlify preview](https://deploy-preview-58--4dogsentertainment.netlify.app/)
- [Homepage](https://deploy-preview-58--4dogsentertainment.netlify.app/)
- [Venue partnerships](https://deploy-preview-58--4dogsentertainment.netlify.app/for-venues/)
- [Private and corporate events](https://deploy-preview-58--4dogsentertainment.netlify.app/services/private-corporate-events/)
- [Venue Calculator](https://deploy-preview-58--4dogsentertainment.netlify.app/venue-calculator/)
- [Events](https://deploy-preview-58--4dogsentertainment.netlify.app/events/)
- [Booking](https://deploy-preview-58--4dogsentertainment.netlify.app/booking/)
- [Services](https://deploy-preview-58--4dogsentertainment.netlify.app/services/)
- [Fountain Inn](https://deploy-preview-58--4dogsentertainment.netlify.app/areas/fountain-inn-sc/)
- [The Mill](https://deploy-preview-58--4dogsentertainment.netlify.app/venues/the-mill-fountain-inn-trivia-sc/)
- [WesCo](https://deploy-preview-58--4dogsentertainment.netlify.app/venues/wesco-brew-and-bowl-trivia-cayce-sc/)
- [Trivia](https://deploy-preview-58--4dogsentertainment.netlify.app/trivia-nights-columbia-lexington-sc/)

Shared social changes affect all public footer pages. Tracking affects existing public sales/event/calendar interactions. No other service route layout was changed.

## Before and after screenshots

Images show real production baseline and locally built candidate, with images loaded before capture. Existing lazy-loaded images were forced eager only in the capture DOM; no production loading behavior changed.

| Page | Desktop before / after | Mobile before / after |
|---|---|---|
| Venue partnerships | [Before](screenshots/before-for-venues-1440.webp) / [After](screenshots/after-for-venues-1440.webp) | [Before](screenshots/before-for-venues-390.webp) / [After](screenshots/after-for-venues-390.webp) |
| Private/corporate | [Before](screenshots/before-services-private-corporate-events-1440.webp) / [After](screenshots/after-services-private-corporate-events-1440.webp) | [Before](screenshots/before-services-private-corporate-events-390.webp) / [After](screenshots/after-services-private-corporate-events-390.webp) |
| Calculator | [Before](screenshots/before-venue-calculator-1440.webp) / [After](screenshots/after-venue-calculator-1440.webp) | [Before](screenshots/before-venue-calculator-390.webp) / [After](screenshots/after-venue-calculator-390.webp) |
