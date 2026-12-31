# ToolCrib369 v0.1.0
Offline manual workshop loan/custody register. Open index.html in a modern browser directly; no account, network, dependencies or server. Load the invented example, or start empty. No automatic persistence; export a backup for continuity. Do not enter personal details, credentials or sensitive asset information. Borrower aliases are labels only, not identity or authorization.

## Workflow
- Register a tool ID (uppercase letter first, letters/digits/_/- only, max 32).
- Issue only a recorded AVAILABLE tool with no outstanding loan. Enter an alias and explicit issue and due dates. Return requires an outstanding issue, even if reconciliation made the recorded status UNKNOWN.
- Reconcile an operator's PRESENT, ABSENT or UNSEEN observation at the crib. Expected PRESENT means no outstanding issue; expected ABSENT means loan open. Nonmatching or UNSEEN creates UNKNOWN and retains discrepancy history; a subsequent matching observation restores the corresponding recorded state but never removes historical discrepancies or cancels a loan. A reported return closes the recorded loan, not physical custody proof. No historical event editing or deletion; replacement requires explicit confirmation.
- Enter an as-of date on or after the newest event date. Overdue means the entered date is strictly later than the due date while a loan remains outstanding. Historical snapshots, background clocks, notifications and borrower identity verification are outside scope.
- CSV exports current recorded states, loan details and discrepancy counts. Restricted identifiers, enumerations and validated dates prevent formula-leading fields; no arbitrary notes are exported. JSON preserves all events. SHA-256 validates canonical bytes and consistency, not authenticity; a properly re-sealed valid record can be accepted without any physical or legal authority. Invalid imports (including UTF-8 BOM and malformed UTF-8) leave state unchanged. File bytes are decoded with fatal UTF-8, retaining BOM for canonical refusal.
- Bounds: 128 tools, 1024 events, 256KiB backup; dates Gregorian YYYY-MM-DD within 1900–2199, append order nondecreasing by date. Drafts cannot silently override a newer ledger. No network, localStorage or telemetry.

## Tests
Run node --test test.cjs with Node 22+. Browser smoke: load sample; four tools, one available, one checked out, two unknown, two open loans, one overdue as of 2030-03-05, eight events, two discrepancies. Change as-of, reject duplicate issue, return the loan with unknown status, reconcile absent inventory, verify and reject invalid backup. No physical device interaction.

## Limitations
A local manual documentation aid, not an equipment access-control, inventory certification, financial/payroll, employee monitoring, location tracking or physical supervision system. No actual tool or private user data supplied. New original MIT files only.

