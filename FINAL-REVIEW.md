# Skill2Work — Local review

## Start
Extract the complete ZIP. Double-click START-WINDOWS.bat or, in the extracted skill2work directory, run:
```cmd
node scripts/local-preview.mjs
```
Open http://127.0.0.1:4200/ (or 4205 with the Windows launcher). If occupied: `set PORT=4206 && node scripts/local-preview.mjs`. No npm install is required for the included build. For source changes, Node 24.24+ and `npm ci && npm run build`.

## Accounts
All accounts use password `Demo123!`. Use the shortcut on Sign in.
- Bakr: bakr@skill2work.demo
- Valeo Egypt: company@skill2work.demo
- Vodafone Egypt: company2@skill2work.demo
- IBM Egypt: company3@skill2work.demo
- Microsoft Egypt: company4@skill2work.demo
- ECU: university@skill2work.demo
- Platform Admin: admin@skill2work.demo
- Event Staff: staff@skill2work.demo (assigned to f1)
- Synthetic graduate for testing only: scan@skill2work.demo (Mariam Adel)

## Presentation walkthrough
1. Bakr → Career fairs → ECU Career Fair 2027 → physical ID, current student, use ID ECU-STU-BAKR. No QR is issued. Use original card at check-in.
2. For digital flow, select Candidate · Mariam Adel. Select graduate and digital entry. Enter Mariam Adel / 122300015 / 2025 / Engineering / Software Engineering. Ticket generated and affiliation saved. Wrong values are rejected.
3. Event Staff → Scan QR Code (or scan QR image). Confirm the displayed identity matches the original ID and press Valid. Replay is denied within the same browser. The sample Mariam ticket can be demonstrated across independent browsers; this is not a shared issuance or admission database. For card entry, select Physical university ID, look up ECU-STU-BAKR, check the card and press Valid.
4. Platform Admin → Graduate registry: sample CSV and XLSX under public/assets; imports add new IDs and update existing records within selected university. Manage fairs; create an event with start/end, category, capacity; a scoped staff login is generated. Cancel unused registrations in the registrations tab.
5. ECU → dashboard, registration list, analytics and university profile. ECU does not approve individual requests.
6. Role-switch in the same browser and same localhost port for persisted state.

## Next-day event
The initial event opens one hour before first initialization and ends eight hours later, so check-in can be demonstrated immediately. If opening after expiry, Platform Admin can edit start/end or reset local data in Settings before demonstrating. The event name is ECU Career Fair 2027; the displayed dates are the configurable test window, not an actual published fair date.

## Important production boundary
All accounts, job postings, graduate records and evaluation results are local fixtures; illustrative employer profiles do not establish actual recruitment or official participation. No actual ECU records should be imported in the browser-only implementation. No backend has been plugged in. Authorization and one-time entry are client-side simulations, not secure across tabs/devices. A production implementation must implement server-side auth, tenant isolation, protected registry ingestion, unique university-ID binding, atomic QR consumption, audit records and identity checking. API adapter signatures have been added but are not connected. Scan image uses a local QR decoder. External keyboard scanners can supply the payload.

## Tests
```sh
npm run test:domain
npm run test:fair
npm run test:trust
npm run build
```
Full-browser test script: start local preview on 4210 and run `node tests/fair-browser.mjs` with CHROMIUM_PATH pointing to an installed Chromium executable.

### Verified execution
- Angular production build: successful. Initial bundle ~1.08 MB (estimated transfer ~233 KB); warning exceeds previous 1 MB budget because QR image decoding was added.
- Domain, messaging, fair-access and compiled Angular trust workflows: 21/21 passing.
- Legacy regression suites: 26/36 passing; the remaining 10 also fail against the original supplied archive (original baseline 23/36). These include legacy assessment/navigation and privacy expectations. Do not treat the legacy suite as fully green.
- HTTP local preview: six routes and three assets passed.
- Full-browser Playwright run was attempted; environment lacks the Chromium binary. Browser visual verification and image-scan UI test still need to be run on the user's machine. QR SVG encoding is independently tested in the regression suite.
