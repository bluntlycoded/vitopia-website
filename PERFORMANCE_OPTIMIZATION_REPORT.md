# Performance report, 27 December 2026

Branch `performance`. Version `26e68cb` went live on 27 December. The song file and the blank home page fix below are on the branch and **not live yet**. The table below was measured on a computer of ours before publishing. The live address, measured the same way afterwards: desktop **91**, mobile **92**, blocking time 115 and 104 ms.

## Scores

Lighthouse 13.9.1, three runs per device, medians. Old and new ran on the same computer, slowed to the speed of Google's test machine (3.8 times for desktop, 4.6 for mobile), without a graphics chip and with Google's waiting times.

| | Desktop old | Desktop new | Goal | Mobile old | Mobile new | Goal |
|---|---|---|---|---|---|---|
| Performance | 60 | **93** | 95 | 69 | **90** | 90 |
| Accessibility | 100 | 100 | 100 | 100 | 100 | 100 |
| Best practices | 96 | 100 | 100 | 100 | 100 | 100 |
| Blocking time (TBT) | 4,329 ms | **114 ms** | 200 | 966 ms | **139 ms** | 200 |
| Largest paint (LCP) | 0.4 s | 0.4 s | 2.5 s | 1.8 s | 1.8 s | 2.5 s |
| Layout shift (CLS) | 0.036 | 0.036 | 0.1 | 0 | 0 | 0.1 |
| Speed Index | 4.8 s | 2.4 s | | 9.6 s | 7.8 s | |
| Downloaded | 5,018 KiB | 4,500 KiB | | 3,653 KiB | 3,184 KiB | |

Google's own last report of the live site (26 December, with the opening hidden) said 62 and 73, blocking time 2,120 and 870 ms. Google's result for this branch can only be known after it is published.

## What was done

| Change | Why | Files |
|---|---|---|
| The painting behind the home page and the drone's flight are drawn on a thread of their own | Handing each 3D picture to the screen stopped the page for up to 0.6 s at a time. This gave nearly all of the gain | `vendor/vitopia-home/src/thread.js`, `thread-worker.js`, `flight.js`, `scene.js`, `intro.js`, `main.js` |
| Browsers that cannot do that run the same drawing on the page, as before | No visitor loses the moving scene | `thread.js` |
| Devices without a graphics chip draw about 15 pictures a second and use the 2K painting | They still get the moving scene, not a still one | `scene.js`, `thread.js` |
| The graphics chip is asked about once for the site and its frame | Saves about 0.1 s, and prevents the lock described below | `src/lib/gpu.ts` |
| YouTube's player loads when somebody moves the mouse, presses a key or touches; on touch screens also 2.5 s after the welcome | Nobody there, no player | `main.js` |
| AVIF copies of 12 pictures and a phone size of the title | 2,275 KB became 1,698 KB. WebP stays for older browsers | `scripts/pictures-avif.mjs`, `picture.js`, `index.html`, `style.css`, `Home.tsx` |
| Built files are kept for a year, pictures and films for a day | A returning visitor downloads them once. They were asked for again on every visit | `next.config.ts` |

**A fault found and fixed on the way.** With ten or so copies of the site open at once, the first version of the drawing thread could lock the opening for good. The cause was two threads opening their first 3D at the same moment. After the fix, 42 of 42 such visits opened normally.

## The moving background

| | Result |
|---|---|
| Edge: computer, tablet and phone sizes | Moves, also after going to another page and back |
| Edge without a graphics chip | Moves |
| Edge with the drawing thread taken away (what older Safari gets) | Moves |
| Another page in front | Carries on when the visitor comes back |
| Hidden tab | Written to rest and carry on, as before. Not tested by itself |
| "Reduce motion" on the device | Respected as before |
| Safari's and Firefox's engines, computer and phone size (on GitHub) | Moves, on the drawing thread, no errors |
| A real iPhone, a real Android phone, a real Safari | **Not tested** |

The look was compared side by side with the live site at computer and phone size, and at eight widths from 360 to 1920. Nothing slides sideways. The buttons on the painting stand exactly where they do on the live site on phones.

## Why the GitHub checks were red

Earlier tests left seven pages open that went on drawing 3D, on a machine with two processors and no graphics chip. The opening then got too little time, and the drone did not fly. Measured on GitHub: with nothing else open it flew in 20 of 20 visits; with those pages left open the test failed; with them closed it passed. The tests now close them. The site itself was not the cause.

Two faults of the site were found on the way:

- **A silent drawing thread kept visitors on the empty sky** until they pressed Skip intro. Now the welcome comes by itself. Live since `26e68cb`, two tests.
- **The home page could stay invisible** for a visitor who left it and came back within about a second. On the live version this happened in 1 of 60 such visits, with the fix in 0 of 60. It is older than this work. One new test.

## The song

It plays from a file of this site instead of YouTube (178 seconds, the same length as the film). YouTube is now used for the two films only. Before the visitor enters, a phone fetches 0.7 to 2 MB of it. On a slow 4G line the song starts 6 to 11 seconds after the click, because the file is 5 MB; a smaller copy would help. On phones it rests while the site is out of sight.

## Tests

- 241 of 241 unit tests, 4 of them new.
- Before publishing: 188 of 188 browser tests with a graphics chip and 188 of 188 without, 5 of them new. With the fix: 190 of 190 without a chip. See above for GitHub. One earlier run with a chip had one miss: an older theme test ran past its two minutes. The next full run passed.
- Memory: 36 page changes, 16.0 to 16.4 MB, the same number of page parts and one drawing thread throughout.
- The song starts 0.3 s after the click on a phone and 0.8 s on a computer when the mouse moved only just before. It was 0.3 s on both.

## Security

- **Deleting pictures.** A picture used to count as gone whenever the store or the public address answered with any error. Now only a clear "no such file" counts. Anything else is written down and tried again. Tested with the answers 429, 500, 503 and an unclear 400 (`src/lib/admin/storage.ts`).
- **`strict-dynamic`: tried, not used.** It would let a script run that other code put into the page. The rule in use blocks that, and our own test showed the difference.
- **Trusted Types: tried in report-only form, not used.** Next.js itself breaks the rule on every page, so it could not be enforced.
- **HSTS** stays at one year with subdomains. No preload: that would bind every address under the parent domain, which has to be checked first.
- Pages with personal content are still never stored by the network (`no-store`). No source maps. No secrets in the 578 files or the built browser files.
- The database was not touched. The last security step was applied and checked on 26 December.

## Search engines

Test addresses keep `noindex, nofollow`, which is why Google shows a low SEO score there. The final address does not get it (checked with that host name). Set `SITE_URL` to the final address in Vercel, and the canonical links, sitemap, robots.txt and share pictures follow by themselves.

## Not reached, and why

- **Desktop 93 instead of 95 to 100.** What is left is Speed Index: it counts how long the picture keeps changing, and the drone's flight is meant to change it for four seconds. Removing the flight would raise the score, and was ruled out.
- **Mobile is at the edge of its goal** for the same reason.
- **The welcome film is still 2.1 MB (phones 0.9 MB).** Making it smaller needs a video program that is not on this computer.
- About 130 KiB of script and 22 KiB of styles are loaded and not used at once. Most of it is React and Next.js. No package was found unused.

## For the owner

1. Try the site on a real iPhone and a real Android phone before publishing.
2. After publishing, run PageSpeed three times and compare.
3. A Vercel preview of this branch does not open the site: previews are kept away from the live database on purpose. Review on localhost, or give previews a database of their own.
4. Still open from before: replace the Google client secret and the passwords that were in chats. Branch rules on GitHub need a paid plan.
