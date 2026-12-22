# CampusSync 2.0 | Codex evidence pack

[Live demo](https://campussync-wine.vercel.app/) · [Release checks](https://github.com/seshasai7d7-source/CampusSync/actions/runs/51027079744) · [Student test](USABILITY.md) · [Submission](SUBMISSION.md)

**Verified release** [a5fcb0e](https://github.com/seshasai7d7-source/CampusSync/commit/a5fcb0e) passed GitHub Actions, production offline reload and the two-session recovery test. The local release review covered 39 Node tests and 14 browser workflows. Historical entries below describe earlier builds.

This index maps development work to eight lifecycle stages. The middle six labels are descriptive pending confirmation of the workshop terminology. Product phases span multiple stages.

| Stage | Work and evidence |
| --- | --- |
| Understand | Student pain point and initial scope in [809a0b4](https://github.com/seshasai7d7-source/CampusSync/commit/809a0b4). Missing notices and academic overload were selected together. |
| Plan | AGENTS.md and [0f31599](https://github.com/seshasai7d7-source/CampusSync/commit/0f31599) establish an offline path and a confirmation boundary before saving deadlines. |
| Design | [84f73d1](https://github.com/seshasai7d7-source/CampusSync/commit/84f73d1) and [afbcf05](https://github.com/seshasai7d7-source/CampusSync/commit/afbcf05) develop navigation and the shared task dashboard. tasks-check.cjs exercises three widths. |
| Build | [c10304f](https://github.com/seshasai7d7-source/CampusSync/commit/c10304f) adds document import, [17d20c5](https://github.com/seshasai7d7-source/CampusSync/commit/17d20c5) classifies announcements, [cc58dac](https://github.com/seshasai7d7-source/CampusSync/commit/cc58dac) plans study, [01302e1](https://github.com/seshasai7d7-source/CampusSync/commit/01302e1) tracks placement, [0832245](https://github.com/seshasai7d7-source/CampusSync/commit/0832245) supports revision and [2d8edf3](https://github.com/seshasai7d7-source/CampusSync/commit/2d8edf3) exports portfolios. |
| Test | Run node --test and npm run test:browser. verify.cjs enumerates the browser workflows and fails on unsuccessful scripts. |
| Review | [aac1274](https://github.com/seshasai7d7-source/CampusSync/commit/aac1274) and [057d43b](https://github.com/seshasai7d7-source/CampusSync/commit/057d43b) cover security review and recovery. See REVIEW.md and access-check.cjs for release checks. |
| Ship | [8045f67](https://github.com/seshasai7d7-source/CampusSync/commit/8045f67) establishes Vercel deployment. See SUBMISSION.md for the public site and source. |
| Automate | [f803c0b](https://github.com/seshasai7d7-source/CampusSync/commit/f803c0b) ties weekly reports and suggestions to activity. GitHub Actions checks dependencies, generated assets, tests and build on push and PR. |

### Model and implementation decisions

The student selected the scope and asked Codex to handle most implementation. The Phase 8 brief combined testing, accessibility, performance, security, release and submission preparation. Codex (GPT-6 based in this session) inspected the startup path, edited the app and used Chrome, axe, Node and Git to check changes. Deterministic tests check outputs such as deadline handling and recovery. Local document processing keeps study content on device during extraction. See the historical entries for prior sessions. Unrecorded model selectors, reasoning efforts, token counts and costs are unknown. No claim of measured model savings.

### Student validation

The [mixed-notice pilot](USABILITY.md) tested whether a student could save one required deadline and find it in Calendar. One student project owner reported completion and rated ease 4/5. Only the automated check verified the date, time and exclusion of the optional workshop. This single self-report cannot establish accuracy or usability for other students.

### Release measurements

Five-load local Chrome file runs measured median DOM readiness of 229 ms before deferring readers.js and 112, 122 and 197 ms in subsequent runs. Individual loads exceeded one second. This measures local startup only. The 11,748,930-byte reader remains bundled and the service worker still caches it for offline use. Initial scans found missing language metadata and calendar label mismatches. After fixes, axe reported zero violations under the selected WCAG A and AA rules across nine views and two dialogs. Manual assistive technology testing remains open.

## Where Codex changed the outcome

| Student request | Codex work | How to check it |
| --- | --- | --- |
| Combine missed announcements and workload management | Linked each reviewed notice to a task and preserved earlier sources after a deadline changed. | [Revision workflow](review.cjs) and [task engine](core.js) |
| Support screenshots and PDFs offline | Bundled PDF and OCR readers, fixed initialization and moved loading to first import. | [Three import fixtures](smoke.cjs) and [reader loading](inbox.js) |
| Improve accessibility and performance | Used Chrome timings and axe findings to revise document language, calendar labels and navigation. | [Reproducible scan](access-check.cjs) and [changes](https://github.com/seshasai7d7-source/CampusSync/commit/0b55193) |
| Fix production saves without losing edits | Reproduced the fifth-save failure, narrowed it to conditional storage updates and retained version checks. Verified restore on another session and denied access after deletion. | [Diagnostics](https://github.com/seshasai7d7-source/CampusSync/commit/31b88c7), [fix](https://github.com/seshasai7d7-source/CampusSync/commit/00426a6), [regression test](cloud.test.js) and [recovery flow](recovery-check.cjs) |

### Division of work

The student chose the problems, feature sequence and release goals. Codex handled most implementation and verification. Local parsing, OCR and the priority classifier run in the app independently of Codex. The student must confirm proposed deadlines and choose which planner to keep during a sync conflict. The repository records code and checks. It cannot establish historical reasoning-effort settings.

## Historical development log

### First iteration
Understand — Student selected missed notices and academic workload including attendance. No interviews or usage metrics yet.
Plan — Test whether pasting a notice and confirming a date reduces manual entry. Success means a revised deadline leaves one task with both sources.
Design — Local browser storage and deterministic parsing allow private, offline trials without accounts. Ambiguous dates need human review.
Model — Codex (GPT-6 based), effort setting unavailable. These are working stage names pending workshop guidance.
Build — Implemented pasted notices, editable review, manual or exact-title replacement, history, task filters and course totals.
Test — node --check app.js succeeded and node --test passed 3 tests on Node 26.13. Browser verification pending.
Review — Multiple recognized dates require manual selection. First matching time may be wrong. Review all suggestions. No independent review yet.
Ship — Local offline release only.
Automate — GitHub Actions workflow added. Hosted execution pending publication.
Dashboard redesign — Codex, effort unavailable. Added responsive navigation, offline SVG and attendance weighted by classes held. Checked Chrome desktop and 390px frame screenshots. Three core tests passed. UI interactions not regression tested.
Smart Inbox — Codex, effort unavailable. Chose PDF.js and English Tesseract for private offline intake. Fixed OCR language initialization after a browser failure. Five unit tests passed. Chrome offline upload checks on index.html and the single-file release verified category, date and time for a synthetic PNG, text PDF and scanned PDF. Real student notices, drag/drop and clipboard remain unverified.

Announcement intelligence — Codex, effort unavailable. Used local Bernoulli naive Bayes for priority, deterministic English extraction and conflict checks for auditable suggestions. Synthetic data only. Offline Chrome at 390px verified per-item confirmation, skip, changed deadline warning, replacement and original source after reload. Screenshot, scanned and text PDF smoke checks passed. No real-world accuracy benchmark.

Student profile — Codex, reasoning setting unavailable. Optional browser-local profile with separate demo storage. English eligibility checks retain uncertainty for manual review. Synthetic cases cover all four dimensions and CGPA boundaries. Offline Chrome at 390px verified profile edits, filtering, reload, workspace isolation and clearing. Real student eligibility accuracy remains unmeasured.

Calendar and reminders — Codex, effort unavailable. Kept scheduling local and opt-in. 17 unit tests passed. Offline mobile Chrome with a simulated clock verified agenda navigation, year rollover, summary timing, dismissal across two tabs and reload, and .ics download. Profile and review checks passed. Native notification delivery and third-party calendar import remain unverified.

Account sync — Codex, effort setting unavailable. Chose a self-hosted single-instance SQLite service with separate offline browser copies and optimistic concurrency. 18 tests passed including account isolation, stale writes, session invalidation and origin checks. Offline Chrome and two independent sessions using a synthetic account verified sync, offline reload, conflicting edits, user-selected recovery and logout cleanup. Calendar, profile, review and three upload checks passed. No cloud deployment, physical second-device test, container build or independent security review.

Vercel preparation — Codex, effort unavailable. Added a private Blob adapter and allowlisted static build. 19 local tests passed. The cloud test used simulated storage with independent handler instances and a concurrent write conflict. Production persistence and HTTPS require separate verification.

Production review — Codex, effort unavailable. See REVIEW.md for scope, residual concerns and pilot protocol. 19 local tests passed plus offline imports, profile, review, calendar, sync and pilot rehearsal. Participant outcomes are separate from automated evidence.

Account controls — Codex, effort unavailable. 19 tests passed, including simulated private storage quota windows and account erasure. Chrome verified password-protected account storage, offline reload, two-device conflict handling, wrong passphrase rejection, restore, lock, deletion and rejected subsequent login on an isolated server. Existing calendar, pilot, upload, review and profile checks passed. Recovery requires a user-created backup.

CampusSync 2.0 — Codex, effort unavailable. Added a shared planner and responsive dashboard. 21 tests passed including year rollover, mixed legacy and undated tasks, validation and reminder exclusion. Offline Chrome task flow passed at 390, 1024 and 1440 pixels. Fixed a profile filter regression found during testing. Verified a synthetic undated placement task through local encrypted backup and restore. No real student data used. Older encrypted exports from a previous release were not independently exercised.

Phase 3 — Codex, effort unavailable. 25 local tests passed including the two-hour overload case, fixed exam cutoff, progress and attendance arithmetic. Offline Chrome at 390px and 1440px verified study planning, attendance, logging, calendar and adding an exam. Calendar, task and sync checks passed. Encrypted recovery verified saved weekday capacity. Synthetic data only.

Phase 4 — Codex, effort unavailable. Placement tasks share the existing planner. Fixed weekly packing after a test exposed unused earlier capacity. 29 unit tests passed. Offline Chrome at 390px and 1440px verified roadmap confirmation, duplicate prevention, DSA logs, company notes, mock completion, checklist persistence and shared task status. A disposable local account restored a DSA note and résumé check from an encrypted backup. Study, task, calendar and sync regressions passed. No employer data or real student outcomes used.

Phase 5 — Codex, effort unavailable. Used the bundled English OCR engine and extractive local text ranking. 32 tests passed. Fixed an irrelevant result for a question containing only common words. Offline Chrome verified synthetic drawn block letters, transcript correction, a 12-page text PDF, a page 12 citation, flashcard rating, a quiz answer and a confirmed revision task linking to its source. Also verified lecture sync to an offline-unlocked second session, existing uploads, recovery and Placement Hub. Real handwriting accuracy and 60-page throughput have not been measured.

Phase 6 — Codex, effort unavailable. Built separate recruiter fields and opt-in project inclusion. 35 tests passed. Chrome at 390px and 1440px verified public GitHub import from CampusSync, offline editing, persistence, both HTML downloads and exclusion of private drafts and demo coursework. Headless Chrome generated a PDF from the résumé HTML. A local account backup restored a private project with its inclusion flag off. No portfolio was published.

Phase 7 — Codex, effort unavailable. Added local daily activity totals, weekly downloads, current cross-module insights, rule-based recommendations and opt-in alerts and focus blocks. All 39 unit tests passed. Synthetic offline Chrome at 390px and 1440px verified study and placement tracking, weekly navigation, report download, focus suggestions, calendar-week rollover and alert dismissal. Encrypted recovery preserved a practice counter. Calendar, placement, study assistant and shared task workflows passed. Desktop delivery and real-world behavior remain unmeasured.

## Phase 8 execution record

All 39 Node tests and 14 browser workflows passed locally. The latter included image, scanned PDF and text PDF import, offline sync conflict resolution and disposable-account restore, deletion and rejected login. Run node release-check.cjs separately to verify the production headers and offline shell.

Production verification of 0b55193 passed GitHub Actions, HTTPS headers, offline reload and all nine navigation views. A live synthetic account accepted four writes before repeated HTTP 503 responses. The deletion request also returned 503. Cloud recovery remains unverified.

## Phase 8 closure | Production cloud recovery

The following results supersede the 0b55193 advisory. Diagnostics in 31b88c7 identified a BlobPreconditionFailedError after four successful planner saves. The SDK reported a generic Error name. Commit 00426a6 requested identity encoding for uncached private reads and recognized the SDK conflict class. Conditional ETag writes and deletes remain mandatory. The same failing session then saved successfully and its disposable account was deleted (HTTP 200).

A fresh Chrome test on the production URL passed repeated saves, encrypted backup download, incorrect passphrase rejection, restore and an independent browser session loading the restored course and study budget. After account deletion, the second session received HTTP 401 and a new login failed. These are synthetic tests. Earlier abandoned test accounts from the original release run could not be individually verified.

Run node --test and node recovery-check.cjs locally. To repeat against an authorized deployment, pass its HTTPS URL as the argument to recovery-check.cjs. This creates and deletes a disposable account on success. Run node release-check.cjs for the production offline shell. The local suite passed 39 tests including a real SDK conflict exception and original representation checks.
