# CampusSync 2.0 | Competition entry

**One-line pitch**
CampusSync turns scattered college notices into a weekly plan students can verify, follow offline and revise when deadlines change.

[Launch CampusSync](https://campussync-wine.vercel.app/) · [Public source and history](https://github.com/seshasai7d7-source/CampusSync) · [Agent instructions](AGENTS.md) · [Codex evidence pack](EVIDENCE.md)

## Problem and solution

A lab deadline arrives as a screenshot. A revised notice lands in a PDF. An exam and a placement interview compete for the same evening. CampusSync keeps the original evidence alongside confirmed tasks, filters announcements against a student profile and helps allocate study time. The same planner connects academic work with practice, revision, portfolio building and a weekly review.

## What makes the workflow useful

A revised deadline can replace the existing task while keeping both notices. A student can check what changed without searching the original chat. The planner works offline and lets students choose how to resolve conflicting edits when reconnecting.

[Download the tested release](https://github.com/seshasai7d7-source/CampusSync/archive/a5fcb0e3dafe5c44563ec18e88f61acde0fa4f76.zip) · [Student test](USABILITY.md) · [Automated checks](https://github.com/seshasai7d7-source/CampusSync/actions/runs/51027079744)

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

Built as a solo student project with Codex implementation assistance. Automated tests use synthetic examples. In a [student project-owner pilot](USABILITY.md), one participant reported completing the task and rated ease of use 4/5. The exact calendar outcome was verified only in the automated rehearsal. Independent testing remains open. Extraction can be wrong, especially for handwriting. Confirm each suggestion. In-app reminders require the app to be open. Cloud sync needs connectivity. For offline use, extract the complete repository ZIP and open index.html.

See [release checks](EVIDENCE.md) and [security review](REVIEW.md).
