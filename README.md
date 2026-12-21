# CampusSync
Open index.html in a modern browser with local storage enabled. Keep the folder together. For a stable local origin run python -m http.server 8080 --bind 127.0.0.1 and open http://127.0.0.1.

Try Smart Inbox with “Database lab report due 18 December 2026 at 5 PM”. Check the selected replacement, date, time and title before confirming. Click the task to see both sources. Exit demo for a blank personal planner.

Check suggested dates and times. Check every field. No background alerts or cloud backups. Moving files or clearing browser data can make records unavailable. Avoid sensitive notices on shared devices.

Run node --test with Node 22+.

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
