# Handover note: India · Sprint 1

**Written:** end of Sprint 1 (Day 26). **Updated:** Day 45
**For:** Sprint 2 testing team. Nobody signs off their own work.

---

## 1. Summary
India built the shared foundations for Sprint 1: the rules config and iPhone safe switches, date/time helpers, the shared text file and helper (every screen now uses `src/text/`), the device info helper, the bug tracker and results sheet, the handover template, six alarm sounds, the privacy and terms pages, the landing page, and the automatic checks (CI). Nine of the 13 cards are done. Four are partly done: I1, I5, I8 and I9 (section 7). One shared problem needs attention first: the Android Debug Build on `main` is red (section 6).

## 2. Cards finished

| Card (Planka link) | PRD references | Status |
|---|---|---|
| [I1 Repo and app project](https://tasks.whitepixeltechnologies.in/cards/1893643514005161240) | see card | Partly done (the Expo project ID is still in `app.json`; the README has no step-by-step Android run section and does not state the review rule) |
| [I2 Business rule config](https://tasks.whitepixeltechnologies.in/cards/1893643514013549849) | see card | Done (iPhone switches on safe settings: SW-01 off, SW-02 off, SW-03 B, SW-04 off) |
| [I3 Shared text file and `t()` helper](https://tasks.whitepixeltechnologies.in/cards/1893643514013549850) | PRD 17, 9.1.1, 9.11 | Done (every screen uses `src/text/`, root copies deleted, text test 14/14, typed-in text check 0 problems) |
| [I4 Bug tracker and results sheet](https://tasks.whitepixeltechnologies.in/cards/1893643515489944883) | PRD 19, 20; BRD 23 | Done |
| [I5 Brand guide content](https://tasks.whitepixeltechnologies.in/cards/1893643514063881501) | PRD 9.1.2 | Partly done (Realme C61 and Oppo A5x 5G partially device-verified; the other 7 brands remain based on public sources and are not device-tested) |
| [I6 Date and time helpers](https://tasks.whitepixeltechnologies.in/cards/1893643514021938460) | see card | Done |
| [I7 Handover template and India note](https://tasks.whitepixeltechnologies.in/cards/1893643514332316963) | PRD 20; BRD 22.4, 22.5 | Done |
| [I8 Device info helper](https://tasks.whitepixeltechnologies.in/cards/1893643514072270110) | see card | Partly done (no screen shows the values; not checked on any phone) |
| [I9 FAQ content](https://tasks.whitepixeltechnologies.in/cards/1893643514105824543) | see card | Partly done (Q2 does not explain the 12-hour rule; Q3 does not answer "Is it on iPhone?"; one typo; Product Owner approval pending) |
| [I10 Six alarm sounds](https://tasks.whitepixeltechnologies.in/cards/1893643515565442356) | PRD FR-AL-03 | Done on Android (played on a Realme C61); iPhone sound check moved to Sprint 2 |
| [I11 Privacy and terms pages](https://tasks.whitepixeltechnologies.in/cards/1893643514147767584) | see card | Done (covers every point on the card; shows "WPT 202" until the app name is final; web address waits on W4) |
| [I12 Landing page](https://tasks.whitepixeltechnologies.in/cards/1893643514206487841) | see card | Done (plain HTML in `site/src/index.html`, works without JavaScript, no outside images; web address waits on W4) |
| [I13 Automatic checks (CI), import rules, PR template](https://tasks.whitepixeltechnologies.in/cards/1893643514256819490) | PRD 14.4; BRD 22.3–22.5; Tech Architecture 2, 5.3, 13, 15 | Done (PR CI runs typecheck, lint and tests) |

## 3. How to check each item

**I4 Bug tracker:** open the repo Issues page, click New issue, choose the bug report template. Sample bug #3 shows a filled example. Labels: critical, high, medium, low, android, ios, both, bug. Results sheet: link on the I4 card (3 tabs).
**Tester should see:** the template fields (steps, expected, actual, phone brand, version, screenshot) and all 8 labels.

**I7 Handover template:** `docs/handover-note-template.md`.

**I10 Sounds:** the six `.wav` files are in `assets/sounds/` with `LICENCES.md`. Play each one on a phone. **Tester should see:** six clear sounds, none harsh. India played all six on a Realme C61 (Android 16): clear and loud enough.

**I2, I3, I6 Rules, text and date/time:** run `npm test`. **Tester should see:** their tests pass.

**I13 Checks:** open any pull request to `main`. **Tester should see:** the "PR CI" workflow run typecheck, lint and tests. A direct push to `main` should open a "Direct push to main" issue labelled high.

**Local automated checks (2 Dec 2026):** 
- `npm run typecheck` — Passed.
- `npm run lint` — Passed.
- `npm run check:text` — Passed (44 files scanned, 0 problems).
- `npm run test:text` — Passed (14 tests).
- `npm test` — Passed (17 test suites, 263 tests).

These checks were run locally on Node.js v24.18.0. They do not confirm GitHub Actions CI, an Android build, or physical-device alarm testing.

**I11, I12 Pages:** files are in `site/src/` (`index.html`, `privacy/`, `terms/`). Open them in a browser. **Tester should see:** a plain page that works without JavaScript.

**Build:** dev. **Test settings:** none.

## 4. Feasibility check results
India had no feasibility checks (FC) this sprint.

## 5. Phones used

| Brand and model | Android / iOS version | Used for |
|---|---|---|
| Realme C61 (RMX3933) | Android 16 | Playing the alarm sounds (I10) |

No iPhone was used by India in Sprint 1.

## 6. Known problems

| Problem | Bug link | Severity |
|---|---|---|
| The Android Debug Build on `main` is red. `package.json` no longer lists `expo-build-properties` and `expo-dev-client`, but `app.json` still uses `expo-build-properties`. It started with Golf's PR #51, and later pull requests, including India's, were merged on top of the red build. No test app can be built from `main` until it is fixed | not filed yet | High |
| Pull requests were merged without a review from another team, including India's PRs #52 to #56. Issues #43 and #44 ("Direct push to main") are still open | not filed yet | High |
| I5 brand guide: Realme C61 and Oppo A5x 5G partially device-verified; the other 7 brands remain public-source only and are not device-tested. Hotel's FC-5 depends on it. The nine displayed guide groups and 12 recognised phone-brand names match Golf's implementation; they serve different purposes. | not filed yet | Medium |
| I8 device info: no screen shows the values, not checked on any phone, and no screen uses it | not filed yet | Medium |
| I9 FAQ: Q3 does not answer "Is it on iPhone?", Q2 does not explain the 12-hour rule, and there is a typo ("allowed,for") | not filed yet | Low |
| I1: the Expo project ID (personal account) is still in `app.json`; the README has no Android run steps and does not state the review rule | not filed yet | Low |
| Landing page and privacy/terms show "WPT 202" until the app name is final, and the web address waits on W4 | not filed yet | Low |

## 7. Not finished
- **Main build (shared with Golf):** put `expo-build-properties` and `expo-dev-client` back with `npx expo install`, and get Android Debug Build green on `main`. Merge nothing else until it is green.
- **I9:** answer "Is it on iPhone?" in Q3, explain the 12-hour rule in Q2, fix the typo, and get the Product Owner's approval.
- **I1:** remove the Expo project ID from `app.json`; add the Android run steps and the review rule to the README.
- **I5:** complete device testing for Realme C61 and Oppo A5x 5G (including auto-launch, battery optimisation and end-to-end alarm checks); test the remaining 7 brands on real phones. The brand-list comparison with Golf is complete: nine displayed guide groups and 12 recognised phone-brand names match, so no code change is needed.
- **I8:** add a screen for the values and check on 2 Android brands, then an iPhone (iPhone part moves to Sprint 2).
- **I10:** play the six sounds on the company iPhone in Sprint 2; convert to CAF if they do not play.
- **Reviews:** from now on every pull request gets one approval from another team before merge.

## 8. Decisions or questions for the Product Owner
- Approve the "PROPOSED" wording in `src/text/en.ts`, including the six sound names.
- Approve the 10 FAQ answers (I9).
- OK to treat the I5 brand steps as "public source" until a team phone is available for each brand?

## 9. Where things are
- Branch: `main` in `jayavishnu291/wpt-202`.
- Text: `src/text/en.ts`, `src/text/t.ts`, `src/text/__tests__/text.test.ts`.
- Config: `config/rules.ts`, `config/app.ts`.
- Sounds: `assets/sounds/`.
- Pages: `site/`.
- CI: `.github/workflows/`, `.github/pull_request_template.md`; README "Checks" section.
- Bug template and labels: `.github/ISSUE_TEMPLATE/`.
- Template: `docs/handover-note-template.md`.
