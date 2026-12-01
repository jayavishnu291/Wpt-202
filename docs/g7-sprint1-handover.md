# Handover note: Golf · Sprint 1

**For:** Sprint 2 Testing Team and Product Owner. Golf does not sign off its own work.

## 1. Summary

Golf integrated work for G1-G6 on `golf/sprint1-integration`; the code is present, but physical-device acceptance is not recorded for these cards.
G3 reusable components were selectively integrated while the existing theme infrastructure was preserved for compatibility. The complete G3 ThemeProvider/theme rewrite was not integrated.
Automated checks pass except `npm run test:text`, which has 3 failures in the `focus.questionBody` assertion.
FC-6's 150-flower/31-star layout is confirmed by code and automated tests only, not by a phone run or performance measurement. Star-only twinkle and reduced-motion handling are implemented in code; their visual/performance behavior remains unverified on a phone.
The committed HEAD is `fff206c`. This note also records an uncommitted G1 twinkle/reduced-motion working-tree change made during the audit; no commit or push was performed.

## 2. Cards finished

The original PRD document and Golf Planka card URLs were not found in the repository. References below are exact identifiers cited by source comments/text and have not been independently checked against the original PRD.

| Card (Planka link) | PRD references found in source | Status |
|---|---|---|
| G1 - Garden and Home (URL not recorded) | FR-GA-01 to FR-GA-08, AC-GA-3, NFR-07; FR-HM-01 to FR-HM-06; PRD 8.1; FR-ON-08 | Partly done: integrated; FC-6 physical check pending |
| G2 - Navigation (URL not recorded) | PRD 7.1 (bottom tabs) | Partly done: integrated; physical navigation and safe-area checks pending |
| G3 - Theme and reusable components (URL not recorded) | PRD 8.1; AX-01 to AX-07 | Partly done: components selectively integrated; gallery is not registered as a route; full theme rewrite was not integrated |
| G4 - Onboarding (URL not recorded) | FR-ON-01 to FR-ON-04, FR-ON-07, FR-ON-08, FR-ON-10; PRD 9.1.1, 9.1.2, 17 S01/S02 | Partly done: flow exists at `/onboarding`, but no first-launch gate or visible in-app entry was found |
| G5 - Focus (URL not recorded) | FR-FO-01 to FR-FO-06, FR-FO-09 to FR-FO-14, FR-FO-11b, AC-FO-5; PRD 8.1, 8.3, 8.4 | Partly done: integrated; physical behavior and device checks pending |
| G6 - Alarms (URL not recorded) | FR-AL-01, FR-AL-02, FR-AL-03, FR-AL-05 (proposed wording), FR-AL-10, FR-AL-13, FR-AL-22; PRD 9.1.1, 9.7.3; Tech Architecture 11.1 | Partly done: integrated; physical alarm checks and Hotel review pending |

## 3. How to check each item

Use a development build or the Android Test APK from [android-test-apk.yml](../.github/workflows/android-test-apk.yml). Expo Go is not suitable for validating native alarm behavior. The workflow enables `EXPO_PUBLIC_BLOCKING_TEST=1`; [eas.json](../eas.json) also defines an internal Android APK `preview` profile. No current APK artifact or workflow-run link is recorded.

**Card: G1 - Garden and Home**
1. In a development build, open Home and use the development-only Garden Test entry.
2. Confirm the screen reports 150 flowers and 31 stars and that only stars change opacity over time.
3. Repeat with the phone's Reduce Motion setting on; the twinkle must stop.
4. Separately open the Home tab and check its visible garden/home content.

**Tester should see:** target layout counts and Home content render. Record phone model, Android version, RAM, visual smoothness, and a video for an FC-6 run.
**Build:** development for the current Home shortcut; a release/test-build launch path is not established for valid FC-6 timing.
**Test settings:** the helper now omits the `reduceMotion` override, so `GardenScene` follows the device Reduce Motion setting. It still labels DEV timing invalid. Do not use DEV timing to claim animation smoothness. No FC-6 switch setting was recorded; `SW-07` is `true` in the current rules.

**Card: G2 - Navigation**
1. Launch the app and open Home, History, Alarms, and Settings.
2. Check safe areas and open a root-level screen such as Focus.
3. Press Android hardware Back during an active Focus session.

**Tester should see:** all four tabs remain available; root-level onboarding and Focus do not display the bottom tab bar.
**Build:** Android Test APK or development build.
**Test settings:** none recorded.

**Card: G3 - Theme and reusable components**
1. Run `npm run typecheck` and `npm run lint`.
2. For manual visual testing, first provide a test-only route or host for `ComponentGalleryScreen`.

**Tester should see:** automated checks pass. No current in-app visual check is available because the gallery is not registered as a route and is not listed in `src/dev/DevToolsScreen.tsx`.
**Build:** development build after a gallery route/entry is provided.
**Test settings:** no visual test settings recorded.

**Card: G4 - Onboarding**
1. Open `/onboarding` through a test harness or direct Expo Router navigation.
2. Proceed through Welcome, How it works, Set times, the `permissions.notifications.explainer` sheet, and the OEM guide only when `needsBrandGuide()` returns true.
3. Save the settings and complete the flow; relaunch and verify persistence.

**Tester should see:** the flow advances and returns to Home after completion.
**Build:** development build.
**Test settings:** use a test database/profile and do not overwrite personal alarm/settings data.
**Blocker:** no first-launch route or visible entry was found in the inspected app. Record as blocked if `/onboarding` cannot be opened directly.

**Card: G5 - Focus**
1. Open the Home tab and tap Start focus.
2. Choose a preset or valid custom duration, start, take a pass once, and press Android hardware Back.
3. In a development build, use the 60x speed control to complete a reproducible run; verify bloom/bud results.

**Tester should see:** hardware Back is consumed, pass behavior works, and completion/early exit reaches the corresponding result.
**Build:** Android Test APK or development build.
**Test settings:** 60x is development-only and must not be reported as real timing.

**Card: G6 - Alarms**
1. Open Alarms, add an alarm, then edit time, repeat days, label, mission, sound, vibration, and snooze.
2. Save/reopen and toggle/disable/delete the alarm.
3. Create five alarms and verify Add disappears and reappears after deletion.
4. On a physical Android phone, verify scheduling, ringing, permissions, sound previews, vibration, snooze, and mission behavior.

**Tester should see:** UI CRUD and limits work; physical scheduling/ringing remains unverified.
**Build:** Android Test APK/development for UI; physical Android build for delivery.
**Test settings:** `SW-06=true` is current. Test `false` only in a dedicated build and restore it afterward.

## 4. Feasibility check results

| FC | Runs | Passes | Result | Recommended switch setting | Evidence link |
|---|---:|---:|---|---|---|
| FC-6 | Not recorded | Not recorded | Target constants, cached drawing, star-only twinkle and reduced-motion handling are verified in code/tests only; physical smoothness and phone evidence not verified | Not recorded | [gardenLayout.ts](../src/domain/gardenLayout.ts), [GardenScene.tsx](../src/ui/garden/GardenScene.tsx), [GardenTestScreen.tsx](../src/dev/GardenTestScreen.tsx) |

Phone model, Android version, RAM, flower count, star count, smoothness, and video are in sections 5 and 7 as unverified/pending.
The layout test passed 29 tests, including 150 flowers and 31 stars, but this is not a physical-device result.

## 5. Phones used

| Device | Physical RAM | RAM Boost | Android Version |
|--------|-------------|-----------|----------------|
| Moto G37 Power | 4 GB | 4 GB (Virtual) | Not verified |

## Physical Testing Status

- Home screen: Viewed
- Garden screen: Viewed
- FC-6 physical-device test: Not completed
- Garden animation smoothness: Not verified
- Night session: Not verified
- Full navigation testing: Not completed
- Android release-build testing: Not fully verified

## FC-6 Feasibility

- Flowers: 150 (implementation verified)
- Stars: 31 (implementation verified)
- Star-only twinkle: implemented in code; not visually verified
- Automated layout tests: Available
- Physical-device performance: Not verified
- Animation smoothness: Not verified
- Reduced-motion behavior on device: Not verified

## Screenshots / Visual Evidence

No tracked screenshot, video, or physical-device evidence files were found for Golf. Evidence must be added before visual or FC-6 sign-off; do not infer it from code or from local untracked build artifacts.

## Pending Validation

- Physical Android testing
- FC-6 performance and smoothness
- Night-session behavior
- Remaining navigation and screen flows
- Final Golf acceptance/sign-off

Golf Sprint 1 integration is prepared for handover.
Physical-device validation and remaining acceptance checks are pending.

## 6. Known problems


| Problem | Bug link | Severity |
|---|---|---|
| `npm run test:text` has 3 failures around `focus.questionBody`: source text interpolates `{appName}` while tests expect wording without that interpolation | No Golf issue link found | Not assessed |
| G3 `ComponentGalleryScreen` is not registered as a route and no in-app consumer was found | No Golf issue link found | Not assessed |
| G4 onboarding has a route but no first-launch routing or visible in-app entry | No Golf issue link found | Not assessed |
| FC-6 helper follows the device Reduce Motion setting and is labeled invalid for DEV timing; no physical twinkle check is recorded | No Golf issue link found | Not assessed |
| G6 integration changes still await Hotel review | No issue link recorded | Not assigned |

No Golf issue links are recorded in this note. Issue and PR review state were not rechecked from GitHub for this working-tree audit, so no claim is made that they do or do not exist.

## 7. Not finished

- Physical G1-G6 checks, including G2 safe areas/hardware Back, G5 device behavior, and G6 scheduling, ringing, permissions, sounds, vibration, and snooze.
- FC-6 physical run: record model, Android version, RAM, flower/star counts, smoothness, and video. Agree on a release/test-build launch path and motion setting first.
- G3 visual testing: register or host the gallery in a test-only route.
- G4 test access and first-launch behavior.
- G6 Hotel review for repository/migration changes.
- Resolve the `focus.questionBody` source/test discrepancy.
- Screenshots, video evidence, and a current Android APK/workflow artifact link.
- Task-board posting.
- Golf official sign-off.

## 8. Questions for Product Owner

- Should `focus.questionBody` include the app name, or should the test expectation change?
- Which SW-07 setting and build/path should Sprint 2 use for FC-6, and should physical evidence be captured with Reduce Motion off, on, or both?
- Should onboarding run automatically for first-time users, or remain manually/test-route reachable?
- Who will review and sign off Golf work after Sprint 2 testing?

## 9. Where things are

- **Repository:** WPT-202
- **Checkout:** `C:\Projects\Wpt-202-integration`
- **Branch:** `golf/sprint1-integration`
- **Current committed HEAD:** `fff206c02768e338116b9e0c3409626269af098d` - `fix(golf): address G4 onboarding audit findings`. It changes `site/privacy.html`, `src/app/onboarding/index.tsx`, `src/ui/onboarding/oem-guide.tsx`, and `src/ui/onboarding/permission-sheet.tsx`.
- **Working tree:** uncommitted G1 changes add star-only twinkle and reduced-motion handling in `src/ui/garden/GardenScene.tsx` and stop the FC-6 helper from forcing reduced motion in `src/dev/GardenTestScreen.tsx`. Uncommitted G4 cleanup removes unused duplicate brand/OEM strings from `src/text/en.ts`. No commit, push, merge, rebase or cherry-pick was performed.
- **Relevant integration commits:** `3a74271` (G1/G4), `5c08bd6` (G2/G6), `d284556` (G1/G4 with G2/G6), `42c3ce4` (G5), `1ca8243` (G3), `fff206c` (G4 audit fixes). These commits are ancestors of HEAD.
- **Upstream/branch state:** `golf/sprint1-integration` tracked `origin/golf/sprint1-integration` at check time. `git rev-list --left-right --count origin/main...HEAD` reported `17 7` (17 commits behind, 7 ahead). No GitHub PR URL or review result is recorded locally; no PR/review status is inferred.
- **Existing report:** [G2/G6 test report](./g2-g6-test-report.md).
- **Template:** [handover-note-template.md](./handover-note-template.md).
- **Relevant source:** [gardenLayout.ts](../src/domain/gardenLayout.ts), [GardenScene.tsx](../src/ui/garden/GardenScene.tsx), [GardenTestScreen.tsx](../src/dev/GardenTestScreen.tsx), [permission-sheet.tsx](../src/ui/onboarding/permission-sheet.tsx), [oem-guide.tsx](../src/ui/onboarding/oem-guide.tsx), [brandGuide.ts](../src/domain/brandGuide.ts), [en.ts](../src/text/en.ts), [ComponentGalleryScreen.tsx](../src/dev/ComponentGalleryScreen.tsx), [rules.ts](../config/rules.ts).
- **Test reports/evidence:** no Golf screenshots, videos, physical-device results, or current APK artifact link were found. The historical G2/G6 report records physical work as pending.
- **Automated validation after the uncommitted G1 change:** `npm run typecheck` passed; `npm run lint` passed; `npm test -- --runInBand` passed (14 suites, 213 tests); `npm run test:data -- --runInBand` passed (5 suites, 13 tests); `npm run check:text` passed (44 files, 0 problems); `npx tsx src/domain/gardenLayout.test.ts` passed (29 tests); `npx tsx src/domain/flowers.test.ts` passed (17 tests); `npx jest --runInBand --testMatch '<rootDir>/src/domain/brandGuide.test.ts'` passed (36 tests); `npm run test:text` still has 11 passes and 3 failures described above.
- **PRD evidence:** no standalone PRD document was found. Source-cited identifiers were not cross-checked against an original PRD document.
