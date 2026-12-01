# Website maintenance

Routine facts live in `src/data`; edit them once and run `npm run build`.

- **Add an event:** create a JSON record in `src/data/events/`, give it a unique `id` and stable URL-safe `slug`, use `YYYY-MM-DD`, select an existing `venueId`, and complete factual copy. Use `status: 'scheduled'`, `visibility: 'public'`, and `publicationStatus: 'published'` only after confirming all public facts. Keep unresolved records in `draft` or `review`. The generated `src/data/events.ts` catalog loader is not the event-entry file. See `docs/event-admin-guide.md` for the editor and recurring agreements.
- **Edit/time/feature an event:** change that event object’s copy, `startTime`, or `featured`. Do not edit the home, event, venue, schema, or sitemap separately.
- **Past events:** leave the object in place. `upcomingEvents()` automatically removes dates before today from upcoming lists while preserving detail pages.
- **Add a venue:** add a record to `src/data/venues.json`, including a unique `id`/`slug`, verified address/map, active flag, and `weeklySchedule`. Events reference that `id`; the venue route generates automatically. `src/data/venues.ts` loads this file.
- **Update weekly schedule:** edit only `weeklySchedule` on the venue. Remember dated events still need their own exact times.
- **Add/update a service:** edit `src/data/services.ts`. Keep `slug` stable unless you also add a permanent redirect. `bookingValue` must exactly match the desired form option.
- **Add a review:** add only an owner-approved, correctly attributed record to `src/data/reviews.ts` and set `approved: true`. Never infer names or results.
- **Add gallery photos:** place an optimized authentic WebP/AVIF/JPEG in `public/images/gallery`, then add its path, useful alt text, and category to `src/data/gallery.ts`.
- **Remove gallery photos:** remove the metadata record first; delete the file only after checking that no service/home/venue page uses it.
- **Social links:** edit `src/data/site.ts`; footer, schema, and homepage references share it.
- **Homepage featured content:** event `featured` is the central flag for future feature treatments; homepage schedules and upcoming items already derive from central data. Curated gallery entries come from `src/data/gallery.ts`.

Always run `npm run build`. Check spelling, venue, date, timezone, image rights/alt text, and booking preselection before committing.

## Routine maintenance handoff — December 1, 2026

The website is moving to maintenance after the scoped gallery and registration-copy closeout. No redesign, additional application or reporting project is required. Source facts remain in `src/data`; private registration policies and guest records remain in the existing registration database. Native Netlify Forms remain authoritative for booking and campaign submissions. MailerLite alone establishes active newsletter membership.

| Cadence | Owner / hosts | Codex, when needed |
| --- | --- | --- |
| Weekly | Owner confirms upcoming dates, venue promotions and ticket requirements; reviews registration estimates, booking notifications and reported problems. Hosts use only their event's private paper voucher list. | Correct confirmed facts once in the source or diagnose a reported defect. No routine specialist review ceremony. |
| Monthly | Owner confirms essential integrations and public business details remain correct. | Review dependency security and unresolved technical issues; patch compatible vulnerabilities through existing tests and release gates. |
| As needed | Owner approves event changes, authentic media, testimonials and business rules. | Publish approved source changes; repair material defects and security issues; verify the affected journeys before release. |

### Closeout decisions and account actions

- PR #9's four proposed wedding clips are superseded by the nine authentic wedding clips published in owner commit `a004259`. Three available original private-event clips are restored through the existing gallery. Original archives and proposal history are retained; no substitute footage or new gallery is introduced.
- PR #23 is closed: the former Shopify store is canceled and both proposed destinations return 404. Do not publish its historical nonprofit-profit claim or restore dead merchandise links. No products, payments or giving commitment were changed.
- Registration is already enabled in production. Owner: sign in at https://4dogsentertainment.com/staff/ and open `/staff/owner/`. Select December 2, 2026, Justin Bieber & Friends Music Bingo, Charter 803; set **Registration closes (Eastern, optional)** to **2026-12-02 16:00** and choose **Save event settings**. Confirm the public event RSVP shows **4:00 PM**. Current voucher eligibility already ends at 4 PM; the production registration cutoff still showed 6:30 PM at closeout. Do not change other dates without approval. See `registration-system.md` for the six-step host checklist.
- Christmas entries work separately from newsletter sync. The existing project's Functions-scoped **production** variables `MAILERLITE_API_TOKEN` and `MAILERLITE_NEWSLETTER_GROUP_ID` are missing. Owner configures the existing official newsletter group in https://app.netlify.com/projects/4dogsentertainment/configuration/env, then completes one consenting-mailbox check. Keep secrets out of chat and Git. Confirm active/confirmation status and unsubscribe behavior in MailerLite; reconcile failed affirmative consents from the private Forms export only. Do not enroll unchecked entries. Configuration may require the existing deployment process to take effect; verify it rather than assuming it is live.
- Matchmas's external Jotform now displays a closed/postponed announcement; no new purchases are available there. Refund completion was not inspected or performed.
- GA4 individual DebugView parameters remain an owner-accepted limitation, not an unfinished website feature. Optional exact instructions are in `search-performance.md`.

### Evidence and limits

The verified starting production baseline is `b3413cfce65ae53ecfe8ee60bb5f7cf797c5bcfb`, deployment `6b0ecd8653d9456d896fb2e7`; retain it as the rollback reference. The closeout PR and its Netlify deployment comment record the successor exact commit and deployment. Hosted CI must pass before merge; production readback must confirm that exact main commit before final acceptance.

A fresh production build passes 75 Node assertions, Astro/type checks, 32 static pages and 256 compiled SSR requests (191 dynamic routes; 137 event schemas). Two native PostgreSQL tests and the active browser registration lifecycle pass using disposable loopback data. The owner cutoff save/readback, duplicate rejection and invalid private-link checks pass in that environment. No real registration, booking, campaign entry or marketing enrollment was submitted. Earlier exact-baseline independent production review (53 assertions plus 14 final readbacks), seven viewport/reduced-motion/no-JS journeys, calendar identity/revision checks and authentic media comparisons remain preserved in the prior release evidence. The current primary engineer's review is not represented as a new independent reviewer.

Calendar ICS/feed generation and browser save links are verified; native Apple/Google/Outlook account imports, external polling and synchronization are not established by those checks. Chromium mobile viewports do not establish physical iPhone/Safari playback. Native Forms QA receipts and administrator emails were verified before launch using labeled preview entries; fresh campaign recovery transport tests use intercepted responses and create no participant records. See the existing campaign QA guide for the boundary between actual provider evidence and mocks. Nine moderate packaging-tool audit findings remain documented in `dependency-security.md`.
