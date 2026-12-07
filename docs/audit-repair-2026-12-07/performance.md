# Homepage performance, 7 December 2026

Target: current production `https://4dogsentertainment.com/`, Netlify production deploy `6b162f4c8e144feca473749a`, commit `07c6d1937d225abb90d83e17eaba85af9dca389e`. Six fresh headless Chromium contexts using `/usr/bin/chromium`, desktop1440×1000 and mobile390×844. Same configured CDP network conditions for each:150ms latency,200,000bytes/s download,93,750bytes/s upload; HTTP cache disabled; no CPU throttling. Three sequential runs per viewport. These are lab observations from this environment, not field p75 or physical mobile results. Raw observations: `evidence/home-profile.json`.

|Viewport|Run|HTML response start (ms)|Poster candidate (ms)|Final LCP (ms)|Final LCP element|CLS|
|---|---:|---:|---:|---:|---|---:|
|390×844|1|333|1372|2272|video first frame|0.00086|
|390×844|2|243|1256|2092|video first frame|0.00086|
|390×844|3|97|1180|1996|video first frame|0.00086|
|1440×1000|1|107|1324|2152|crowd background|0.00012|
|1440×1000|2|83|1344|2112|crowd background|0.00012|
|1440×1000|3|100|1340|2092|crowd background|0.00012|

Mobile final LCP minus HTML response start:1939/1849/1899ms. Desktop:2045/2029/1992ms. This separates initial response wait from the later resource, decode, and rendering interval. The interval is not all video cost:it includes styles/scripts, poster/background loading and rendering. Poster transfer was50,766bytes (50,466body). A streaming MP4 may remain absent from Resource Timing until completion; the raw resource list must not be interpreted as evidence that it transferred zero bytes.

These runs do not reproduce the audit's slow LCP. All six final LCP readings were below2.5s with low CLS, while HTML response timing varied. There is no supported case here to replace or recompress the film. Preserve the current MP4/WebM selection, poster, original logo, muted inline playback, pause control, reduced-motion and save-data fallback. Do not add immutable cache headers to the current unversioned asset paths:replacement could leave stale footage. Film bytes and cache policy remain unchanged in this PR. Real-user p75 is unavailable; no field-performance claim is made.

The tracked MP4 is1,771,016bytes and WebM1,682,933bytes. Their bytes were not changed. The poster is usable before the film; reduced-motion/save-data and no-media failure behavior are checked separately in the local journey results.

Reproduce from repository root (requires installed Playwright and Chromium):

```sh
PLAYWRIGHT_MODULE=/opt/codex/cua_node/lib/node_modules/playwright node scripts/audit/profile-home.cjs
```

Use `CHROMIUM_PATH` for another installed Chromium and `PROFILE_URL` for an explicitly chosen comparable target. Each run replaces the raw JSON evidence file.
