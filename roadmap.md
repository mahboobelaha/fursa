# Fursa foundation
## Workspace sign out
- [x] Add a shared sign out action to every worker and employer workspace tab
- [x] Three sign-out interaction tests pass: session termination, private-cache cleanup, retry and duplicate-request prevention; desktop/mobile signed-out gates checked; preview builds OK
- [ ] Verify sign out from signed-in employer and worker dashboards — blocked: managed sessions are unavailable for the user-managed Supabase backend
## DCF organizations management
- [x] Grant DCF administrator access to the existing account selected by the user, preserving worker records
- [x] Searchable organization directory, status filters, project and assignment counts, admin summaries
- [x] Organization detail with projects, private notes and decision history
- [x] Admin-only suspension/revocation and approval history; preserve compensation records
- [x] Permission tests and preview checks: 78 tests passed, database privileges and RLS checked, desktop/mobile sign-in gates checked
- [ ] Signed-in directory, notes and decision readback — blocked: managed browser sign-in is unavailable for external Supabase
## Employer employment journey
- [x] Organization profile and DCF approval queue with enforced publishing/engagement gates
- [x] Shared project drafts, preview, publishing, task authoring, capacity and deadline checks
- [x] Employer Home / Organization / Projects / Talent / Submissions / Payments navigation
- [x] Privacy-safe qualified talent, shared assignments and atomic employer review
- [x] Payment readiness and protected Lightning integration point; no simulated payments
- [x] Regression/security checks: 58 tests pass, database grants and RLS checked, desktop/mobile sign-in gates checked, preview builds OK
- [ ] Signed-in employment transaction verification — blocked: managed sign-in is unavailable for external Supabase.
- [ ] DCF live organization approval — blocked: managed browser sign-in is unavailable for external Supabase; user-selected administrator access is now assigned.
- [ ] Actual Lightning payments — blocked: payment provider not connected; confirmed settlement and duplicate guards are prepared.
## Training response regression
- [x] Isolate answers and results between official practice tasks and lessons
- [x] Keep demo feedback in its own stage and support replay without replacing earned credentials
- [x] Run screen-interaction regression tests (41 tests pass); preview builds and signed-out access gate checked
- [ ] Verify training fixes signed in against persisted progress — blocked: managed sign-in is unavailable for the user-managed Supabase project.
- [x] Public homepage and visual identity
- [x] Worker and employer signup/sign-in
- [x] Secure worker, employer and admin roles
- [x] Simple role dashboards and sign-out
- [x] Verify public pages, account controls, access grants and mobile layout
- [ ] Verify signed-in dashboards and sign-out end to end — blocked: managed browser sign-in is unavailable for this external Supabase project.
# Worker experience
- [x] Worker onboarding (7 steps), private profile with owner-only access
- [x] Worker home with journey, supporting cards, navigation and placeholder sections
- [ ] Verify onboarding end to end signed in — blocked: browser sign-in unavailable for this external Supabase project.
- Employer review, approval, revision, payment-ready, worker Lightning address (done)
## Hackathon demo
- [x] Separate demo academy and two interactive tracks
- [x] Persist private progress and assessment results; issue demo-only credentials
- [x] Skill Passport, demo journey and verified demo opportunity integration
- [x] Test grading, eligibility, existing work rules and signed-out access gate (36 tests passed)
- [ ] Verify signed-in demo completion, passport readback and accepting work — blocked: managed sign-in cannot access this user-managed Supabase project.

## Universal dashboard redesign
- [x] Shared dashboard navigation, role-specific sections, account menu and preserved sign out
- [x] Worker Home with live progress, credential and earnings data; matching employer Home
- [x] Consistent styling, professional-first passport and current-module copy
- [x] Mobile, RTL, regression and preview verification
- [x] Remove ChatGPT / LLM tools from worker signup step 4 skill choices

- [ ] Signed-in dashboard data and navigation readback: blocked because managed sign-in is unavailable for the user-managed Supabase backend; screenshots used isolated sample data, not live accounts.
