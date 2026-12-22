# Production review and student pilot · 21 December 2026

## Decision
Use fictional notices and demo mode for the first pilot. Defer a broader rollout with personal student records. This was a defensive review of configuration, dependency advisories, data handling and existing regression tests. No independent assessment or intrusive production testing was performed.

## Evidence and follow-up
- The live homepage returned HTTPS with HSTS, nosniff, frame restrictions and object restrictions. The update adds no-referrer, same-origin form submissions and disables unused camera, microphone and location permissions.
- npm reported one high advisory for pdfjs-dist. Upgraded from 5.7.284 to 6.5.438, regenerated the offline reader, versioned the cache and reran text PDF, scanned PDF and PNG checks. The new production dependency audit reported zero known advisories. CI checks the audit and bundle consistency.
- Local tests cover session revocation, origin checks, account separation and concurrent saves. Blob tests use simulated storage. They do not establish production isolation independently.
- Before handling sensitive information, address offline copies remaining visible after session expiry, logout requiring connectivity and completed sync, and the absence of a self-service server data deletion workflow. Document a retention period and recovery procedure. The cloud sign-in limiter is instance-local. Verify shared enforcement and monitoring before wider registration.
- Review guidance from [OWASP session management](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html) and [browser storage](https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html).

## Voluntary pilot protocol
Use a fresh private window in demo mode. No accounts, personal documents, recordings or names. Participants may stop at any time. Close the private window after the session. Keep raw feedback outside Git. Record only consented aggregate results. Separate project-owner experience from independent student sessions.

Give the participant this notice and ask them to save only the lab deadline and find it on the calendar.

    Eligible: 3rd year CSE students
    Database lab report due 12 January 2027 at 5 PM
    Optional workshop on 14 January 2027 at 10 AM

Observe without coaching. Check January 12 at 17:00 and no added workshop. Note any hesitation over the existing demo title. Record unaided, assisted or incomplete, approximate time, first obstacle and ease from 1 to 7. Ask what they expected at the first hesitation. Stop after five minutes or on request. Follow up with an optional revised date task and verify both sources remain available.

Automated rehearsal via node pilot-check.cjs passed at 390px with duplicate confirmation explicitly accepted. This is not participant evidence. No participant outcomes were recorded in this report.


## CampusSync 2.0 release review

The earlier findings are a historical baseline. Commit 057d43b added encrypted offline account copies, shared cloud authentication limits, recovery and deletion. See vault.js, sync.js and recovery-check.cjs. Use a disposable account for recovery tests. Keep backup passphrases separately. Guest browser storage and downloaded reports or portfolio exports should be treated as private files. Shared devices remain a risk.

The release dependency audit returned zero known advisories at check time. The static build copies an allowlist of assets. The service worker precaches application assets and retires old numbered CampusSync caches. These checks do not establish independent penetration testing, provider retention guarantees or full accessibility compliance.

## Cloud incident follow-up

Production verification on 00426a6 confirmed the fix for repeated conditional save and deletion failures. See the Phase 8 closure in EVIDENCE.md. Remote access was denied after deletion. This does not erase copies exported earlier or offline copies on disconnected devices. Keep backup credentials separate.
