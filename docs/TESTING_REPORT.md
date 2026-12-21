# Testing report

Run on 21 December 2026, Windows 11, Node 26, Microsoft Edge with software graphics, local backend.

| Check | Result |
|---|---|
| `npm run typecheck` | Pass |
| `npm run lint` | Pass, no warnings |
| `npm test` | 79 of 79 |
| `npm run build` | Pass |
| `npm run test:e2e` | 121 of 121 |
| `npm audit --omit=dev` | No known vulnerabilities |
| Search for local secrets in browser code, source and docs | None found |

## What the browser tests cover

- 23 pages in each of the 3 themes, at 320, 375, 390, 430, 768, 1024, 1440 and 1920 px: loads, one main heading, no text off screen, no broken images, no console errors or failed requests
- WCAG 2.2 AA automated checks on 6 pages in each theme, and unreadable admin colours refused
- Keyboard use, reduced motion, and no WebGL, in each theme
- Moving between pages six times leaves the same number of canvases and scroll triggers
- Theme switch reaches two open sessions without a reload, is already in the HTML for new visitors, survives a reload, and can be undone
- Previews and drafts invisible to visitors; only the active theme's scene code is downloaded
- Adding a 2027 artist (draft, hidden, revealed), event and dates through the dashboard, then seeing each on the site
- Maya: choosing a sport shows its own animation and then the event; guest, merchandise and partner sections are present
- Merchandise added as a draft, published, then shown with its order link in all three themes
- Registration opening, closing, sold out, refused links, click counting, redirect address
- Upload conversion, rejection of a disguised file, deletion; restoring a deleted event
- A Super Admin's real theme request replayed as an Event Admin and as a visitor: refused
- Every internal link

The unit tests also run the real migrations and access policies in an in-memory Postgres, as each role.

## Not verified

- **Invitation emails.** They need an email sender (see DEPLOYMENT.md). The live site's other Supabase features are covered in its checklist.
- **60 fps.** Not measured: the test machine renders 3D in software. Try all three themes on a mid-range Android phone.
- **Safari and Firefox.** Only Edge was tested.
- **Screen readers.** Automated checks do not replace a person trying one.
- **Load.** No load test was run.
- **The live Events Portal.** Redirect addresses were checked, but the portal pages were not opened by the tests.
