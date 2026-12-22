# CampusSync 2.0 | Competition entry

> **Release advisory** Use the guest demo or offline ZIP for judging. Production returned HTTP 503 during repeated cloud saves and account deletion. Keep local backups and avoid personal data until recovery and deletion are verified.

**One-line pitch**
CampusSync turns scattered college notices into a weekly plan students can verify, follow offline and revise when deadlines change.

[Launch CampusSync](https://campussync-wine.vercel.app/) · [Public source and history](https://github.com/seshasai7d7-source/CampusSync) · [Agent instructions](AGENTS.md) · [Codex evidence pack](EVIDENCE.md)

## Problem and solution

A lab deadline arrives as a screenshot. A revised notice lands in a PDF. An exam and a placement interview compete for the same evening. CampusSync keeps the original evidence alongside confirmed tasks, filters announcements against a student profile and helps allocate study time. The same planner connects academic work with practice, revision, portfolio building and a weekly review.

## 90-second demo

Use the demo planner and fictional data throughout.

| Time | Action |
| --- | --- |
| 0–15 s | Open the dashboard and identify the next task. |
| 15–35 s | Paste "Database lab report due 18 January 2028 at 5 PM" in Smart Inbox. Review the extracted date and time, then confirm. |
| 35–50 s | Change the notice to 20 January. Select the original for replacement, confirm and inspect the source history. |
| 50–65 s | Open the calendar and study plan. Show how a student can fit preparation around the deadline. |
| 65–80 s | Show a placement practice task and the study assistant's revision tools. |
| 80–90 s | Open Analytics and download the weekly report. |

## Scope and validation

Built as a solo student project with Codex implementation assistance. Automated tests use synthetic examples. Real-student usability outcomes have not been recorded. Extraction can be wrong, especially for handwriting. Confirm each suggestion. In-app reminders require the app to be open. Cloud sync needs connectivity. For offline use, extract the complete repository ZIP and open index.html.

See [release checks](EVIDENCE.md) and [security review](REVIEW.md).
