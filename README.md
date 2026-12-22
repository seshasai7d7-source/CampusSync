# CampusSync 2.0

> **Release advisory** Use the guest demo or offline ZIP for judging. Production returned HTTP 503 during repeated cloud saves and account deletion. Keep local backups and avoid personal data until recovery and deletion are verified.

A student planner for the gap between reading a college notice and actually doing the work. Turn a screenshot, PDF or pasted message into a reviewed deadline, keep the source, then plan study time around assignments, exams and placement preparation.

[Try the live demo](https://campussync-wine.vercel.app/) · [Judge walkthrough](SUBMISSION.md) · [Codex evidence pack](EVIDENCE.md) · [Security review](REVIEW.md)

## Run locally

Download and extract the [repository ZIP](https://github.com/seshasai7d7-source/CampusSync/archive/refs/heads/main.zip). Keep the folder together and open index.html in Chrome with local storage enabled. No account or install is needed for the offline planner. Use the hosted site for cloud sync. Export a backup before clearing site data or moving files.

For development use Node 24, run `npm ci` and `npm start`. Run `node --test` for unit tests, `npm run test:browser` with installed Chrome for end-to-end checks and `npm run build` for static assets. Use a clean checkout for distribution.

## Try it

In Smart Inbox paste "Database lab report due 18 January 2028 at 5 PM" or choose a future date. Check the suggested title, time and date before confirming. Review any proposed replacement carefully. Exit demo to start a personal planner.

## Smart Inbox
Open Smart Inbox to choose or drop a PNG, JPEG, WebP or PDF, or paste a screenshot in the text area. One announcement per import, 12 MB and 10 PDF pages maximum. PDF.js reads text layers. Pages without embedded text use Tesseract English OCR. Mixed pages with headers may omit scanned content. Check the entire draft before proceeding. Only confirmed text and task fields are retained, not files. Suggestions use local rules for English subjects, categories, dates and times. Numeric dates require an unambiguous day first. Multiple times remain blank.

Open index.html in recent Chrome. Readers are bundled for offline use. To rebuild them run npm ci --ignore-scripts then node vendor.cjs. Run node smoke.cjs with Chrome installed for synthetic offline upload checks. See LICENSES.txt for reader licenses.


## Announcement intelligence
Use Smart Inbox and review each candidate individually. Confirm saves only that task. Skip discards one suggestion and closing discards the remaining suggestions. Select Replace to preserve prior versions. Same-title comparisons ignore punctuation and case. Other open tasks on the same day or at the same time are flagged. Check the full notice for dates that are merely contextual.

English patterns extract dates and audience wording. Eligibility is a source hint, not a decision about the student. A local Bernoulli naive Bayes model trained on 21 synthetic examples suggests priority. Dates due within 48 hours or overdue start as High. The editable priority is saved as reviewed. No cloud model or API key is used. Complex layouts, mixed audiences and paraphrased revisions may require manual corrections.

Try pasting the following synthetic notice.

    Eligible: 3rd year CSE students
    Project proposal due 19 December 2026 at 4 PM
    Mandatory exam on 20 December 2026 at 10 AM

Run node review.cjs after installing the development dependencies for the offline Chrome review test.

## Student profile
Under Deadlines, select Student profile or your current branch and year. Set any combination of branch, academic year, semester and CGPA on a 10-point scale. ME means Mechanical and CE means Civil. Save to see matches and uncertain notices. All audiences shows everything. Clear profile removes these settings from the current workspace. Demo and personal profiles use separate local browser storage.

Matching uses English patterns on the reviewed eligibility text. Unsupported branches, complex alternatives and mixed audiences can be misclassified. Verify the source before acting. Dashboard totals always include all tasks. Run node profile.cjs for the offline mobile browser check.

## Calendar and reminders
Select Calendar to browse confirmed deadlines across all audiences. Reminders are off by default. Set a lead time and daily summary time independently in each workspace. The open page checks every 30 seconds and on focus. Sleeping tabs may delay delivery. Reopening catches up on the current day's summary and pending reminders. Desktop alerts require browser permission. In-app alerts remain available without it.

Export .ics creates a snapshot of all open tasks with titles and optional alarms. Untimed tasks use 23:59 local time. Imports may duplicate events and alarm support depends on the receiving app. Keep exported files private. Run node calendar-check.cjs for an offline Chrome check.

## Accounts and offline sync
Use Node 24 or later and run `npm start`. Open http://127.0.0.1:8090/ and choose Sign in, then Create account. Usernames accept letters, digits, underscores and hyphens (3–32). Use a unique password of 12–128 characters. There is no password reset flow. The file version and static servers support guest mode only. Different ports, file URLs, demo and accounts have separate storage. Guest data does not migrate automatically.

Sign in on another browser using the same server. Confirmed tasks, source text and revisions, attendance, profile and reminder settings travel together. Original uploads stay local. The server stores readable planner data. Use synthetic data for testing. Only use trusted devices. Account planners lock on reload and after 15 idle minutes. Unlock offline with the account password. Older plaintext copies require one online sign-in per device to encrypt or use Remove local copy. Reauthenticate after seven days. Wait for Synced before switching devices. Sign-out requires connectivity and a clean sync.

After the first online load and service worker installation, reopen the same URL offline. Changes queue locally and retry on reconnect or every 15 seconds with the account planner open. Keep one editing tab per device. If two devices change the planner, click the account button and Resolve changes. Choosing a version replaces the other whole workspace. There is no automatic record merge. Requests over 2 MB cannot sync.

### Hosting
The Dockerfile runs one Node process. Set PUBLIC_ORIGIN to the exact HTTPS origin without a trailing slash, put it behind a TLS reverse proxy, expose only the proxy, and mount persistent writable storage at /data for SQLite. Back up the volume. Local defaults store the database outside this repo under Documents/Codex/CampusSync-private. Do not use ephemeral serverless storage. Before opening registration publicly, restrict access to trusted testers and configure proxy rate limits. No production hosting is provisioned here.

Run node --test and node sync-check.cjs (Chrome and Playwright Core required). The latter uses a disposable database and synthetic accounts.

## Vercel target
The static build copies only the offline app assets into dist. The serverless API uses a private Vercel Blob store connected through BLOB_READ_WRITE_TOKEN. Keep this variable on the server. Each account uses a separate object with conditional writes. Hosting starts with a separate account database and does not import local SQLite or guest data. The local start command continues to use SQLite. Install dependencies with npm ci before running tests. Cloud adapter tests use an in-memory stand-in.

## Account recovery and erasure
After signing in, open the account menu in your personal workspace. Download backup encrypts your complete planner using a separate passphrase. Keep the file and passphrase separately. Restore backup requires the passphrase and explicit confirmation before replacing all tasks, history, profile, attendance and reminder preferences. Restoring into a new account is possible. This is manual recovery, with no password reset or provider rollback.

Lock protects the offline account planner with a password-derived AES-GCM key kept in memory while unlocked. Guest/demo storage and account identifiers remain readable. The server processes readable data. Close old tabs and sign in once on every previously used device. To erase the server account and all sessions enter your password and DELETE. Manually remove other devices' local copies and independent exported files. Service-provider retention is separate.

Cloud login, registration and deletion share a 12-attempt fixed minute window per IP using private conditional Blob writes. A shared campus network can hit this limit. The counter stores hashed IPs until the bucket is next updated in another window. This is application-level throttling. The local SQLite server uses its own process limiter.

Run node recovery-check.cjs against an isolated local database to rehearse recovery and deletion with synthetic data.

## CampusSync 2.0 task planner
New task supports an optional date, time, effort estimate and HTTP(S) source. Choose Academic, Placement, Study, Portfolio or Personal. Older tasks default to Academic. Select a title to edit it or inspect its history. Only scheduled tasks enter reminders and exports. This week runs Monday through Sunday. The overview chart sums open estimates across all areas. Filters affect the task list. Smaller screens use top navigation and an area selector.

Run node tasks-check.cjs to exercise offline scheduling and completion at three viewport widths. See ROADMAP.md for upcoming modules.

## Study plan
Choose Study plan and set Study hours in minutes per weekday. Zero reserves a day off. The 60-minute preview becomes active when you save. This rolling seven-day plan uses remaining estimates for Academic and Study tasks and all exams. Earlier cutoffs come first with priority breaking ties. The planner spreads work over the least occupied eligible days. Timed tasks and exams reserve the due day. Untimed work may use its due day. Undated work uses spare capacity.

Review daily suggestions on the calendar. Log study records a full suggested block today and recalculates the plan. Exam prep divides into review, practice and recall. Complete the actual exam separately. There are no fixed clock slots or changes to deadlines. Attendance targets default to 75 percent and can be changed in each course. Run node study-check.cjs for the offline browser check.

## Placement Hub
Choose Placement Hub, then Plan roadmap. Select a role, starting DSA level, target date and weekly hours. Review and select milestones before confirming. Existing placement tasks with dates and estimates consume weekly capacity. A partial final week is prorated. Tasks that cannot fit as whole milestones stay undated. Reapplying a plan skips existing generated milestones and preserves edits. Edit individual task titles or deadlines from the hub.

Use Problem to log attempts and revisit topics, Company for job-specific notes and local practice prompts, and Interview for self-guided technical, behavioural or project sessions. Enter your own job requirements. Suggestions are practice material, not verified employer hiring policies. The résumé checklist is a self-assessment. Run node placement-check.cjs for synthetic offline mobile and desktop checks.

## Study Assistant
Open Study Assistant and try the sample lecture or Add notes. Paste lecture text or import an image or PDF (12 MB, 60 pages maximum). Select handwriting mode before choosing a file to force English OCR. Review page text carefully, especially handwriting, mathematical notation and diagrams. Correct errors before saving. Files stay on the device. Saved text and progress follow the planner's storage and sync settings. Lecture imports reserve space below the account sync limit.

Summaries select original sentences using word frequency and definition cues. Ask notes ranks matching excerpts in the current lecture. Check the cited page. These offline tools do not generate explanations or use an external language model. Write manual cards or practice generated fill-in cards. Quiz scores and self-ratings update suggested dates. Missed items return tomorrow, successful items after 2, 4, 7, 14 or 30 days. Schedule review lets you confirm a date and effort before adding a Study task. Removing a lecture retains excerpts in existing tasks.

Run node learn-check.cjs for the offline synthetic workflow.

## Portfolio Builder
Open Portfolio Builder and choose Edit profile. This is a separate recruiter profile. Signed-in drafts sync to the account, while guests save locally. Use only information you intend to share. Add projects by hand, copy the title of a completed Project or Portfolio task, or import a public GitHub repository by URL or owner/name. GitHub import requires internet access and requests public metadata without credentials. Review the imported details. Enter your contribution and verify the claims before saving.

Include in exports is off by default. The tracker counts distinct projects per skill across drafts. Only selected work contributes to exported skills. Preview the recruiter portfolio or résumé, download standalone HTML or choose Print / Save PDF. Sharing downloaded files is manual. Later edits or deletions do not change copies already shared. Run node portfolio-check.cjs for the local browser test.

## Analytics and automation
Open Analytics to review recorded activity from Monday through Sunday. Use the arrows for previous weeks. Download report creates a local text summary containing totals and dates without personal notes, task titles or course names. Earlier work is not backfilled. A reopened task removes its earlier completion credit. Logged time counts study blocks and placement sessions separately from task estimates. Active days count task completions, study or placement sessions, flashcard ratings and quiz answers. Current overview and recommendations always reflect today's planner, even when browsing earlier reports.

Automation settings are opt-in per workspace. The focus block suggests up to three open, estimated tasks that fit your budget. The deadline window takes precedence, followed by priority, date and remaining minutes. No task dates change. Weekly recaps cover the previous active calendar week on Monday or the next visit that week. Other alerts summarize overdue or upcoming tasks, due review cards and attendance risks. Enable desktop notices separately in calendar settings. Checks need an open, unlocked workspace. Browser suspension can delay delivery. No emails or external analytics service are used. Signed-in activity totals and settings sync with the planner.

Use node analytics-check.cjs for the synthetic offline workflow.
