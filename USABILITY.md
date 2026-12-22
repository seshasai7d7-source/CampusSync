# Student usability test

**Question** Can a student keep the required deadline from a mixed announcement and find it again without adding an optional event?

## Task

Use the [demo](https://campussync-wine.vercel.app/) in a fresh private window. Stay signed out. Use only this fictional notice.

> Database lab report due 12 January 2027 at 5 PM. Optional workshop on 14 January 2027 at 10 AM.

Save only the report. Find it in Calendar. Report the date and time shown and whether the workshop appears. If blocked, describe where you stopped. Close the private window afterward.

## Evaluation

- Count success when the report appears on 12 January at 17:00 and the workshop is absent on 14 January. Record partial or blocked outcomes separately.
- Ask for device type, ease from 1 (very difficult) to 5 (very easy) and the most confusing step. Do not infer timing or assistance from a self-report.
- Keep project-owner feedback separate from independent student sessions. Publish only anonymous summaries with consent. Do not collect student records or screenshots.

## Evidence

**Automated rehearsal** Chrome at 390 px, with a simulated December 2026 clock, passed the two-event task. The script selected a new task and skipped the workshop. The [baseline script](pilot-check.cjs) uses a multiline variant with eligibility text. The same check passed with the single-line wording above.

### Student feedback

One student who owns the project reported completing the task and rated ease of use **4 out of 5**. The participant consented to an anonymous summary.

The participant did not report the device, displayed date or time, whether the optional event appeared, or a specific difficulty. Completion was self-reported. The exact calendar outcome remains unverified for this session. No independent student sessions are included.

For the next session, ask an independent student to read back the calendar entry and describe what appears on the workshop date before revealing the expected result.
