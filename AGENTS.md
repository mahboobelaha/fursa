<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Application rules
- Authenticated routes share DashboardShell with role-specific navigation and SignOutButton for session termination, private-query cleanup and sign-in redirection, so every workspace has consistent navigation and a safe exit.
- Dashboard tokens are scoped to .ds-shell and currentTrainingModule derives the next incomplete module for presentation, so public styling and training security remain unchanged.
- Use top-level public routes for the homepage, information, and account forms; keep private workspaces under the client-only authenticated layout to support browser-persisted sessions.
- Store privileges only in protected user_roles rows; public registration allows worker or employer, never admin, because account metadata is user-editable.
- Query private account data through authenticated server functions and owner-scoped RLS; employers must never read another participant's private profile.
- Attach session tokens through src/lib/auth-attacher.ts and keep the single identity-transition subscriber in AuthProvider to avoid cache leaks and competing listeners.
- Workers live under /worker (gated on a completed worker_profiles row, else /onboarding); /dashboard redirects workers there and stays minimal for other roles. Employer-facing worker names come only from employerDisplayName() so private fields never leak.
- Use semantic global design tokens and shared Button controls; store app imagery using asset pointer JSON files to preserve theming and asset delivery.
- Grade evaluation tasks only in server functions using the service-role client after a has_role check; gold reference answers never reach the browser before submission, and scoring logic lives in src/lib/evaluation-scoring.ts so it stays testable.
- Lesson practice steps (training_practice_tasks) are ungraded and gate nothing, so getLesson ships their answers and the lesson page checks them in the browser like quiz steps, saving the attempt in the background. Server-only grading still covers evaluation practice, checkpoints and demos.
- Paid project work lives in opportunities/production_tasks/project_assignments/project_task_responses; workers only read, every write (accept, answer, submit) goes through src/lib/work.functions.ts with the service-role client after role and ownership checks, so status can never be self-advanced past Submitted. Requirement checks live in src/lib/opportunity-requirements.ts to stay testable.
- Employer review and payment requests go through review.functions.ts after role, DCF organization approval and ownership checks; legacy unowned demonstration assignments may be reviewed by approved employers, but only their reviewer may request payment. Reviews and payment claims use transactional service-only database functions to prevent duplicate actions.
- The homepage (src/routes/index.tsx) mirrors the approved reference fursa-homepage.html with inline styles and fz-* classes in src/styles.css, and renders its own nav (SiteHeader is hidden on /), so it can be compared against the reference section by section.
- Public pages (/about, /partners, /pathways, /auth, /reset-password) use the homepage look via .fz-page and the fz-* classes/tokens in src/styles.css plus building blocks in src/components/fz-site.tsx, so every marketing page stays visually consistent with the homepage.
- The homepage "How it works" steps and /pathways share src/components/journey-showcase.tsx, which shows coded mockups of real Fursa screens (no screenshots) so they stay crisp and match the design.
- Keep demo curriculum, hidden references, progress and attempts separate from official training; demo.functions.ts grades server-side after worker checks and issues explicitly tagged demo credentials, while exact credential slugs restrict demo access to demo opportunities.
- Key training players by lesson/task identity and keep demo display stages separate from saved milestones, so answers and feedback never carry into a new question and replay does not revoke earned credentials.
- Employer organization/project/talent screens share employer.functions.ts and employer-access.server.ts; safeWorkers() and professionalWorker() allow-list professional data, while approval and exact project requirements gate engagement.
- Store employer drafts and authored tasks in existing opportunities/production_tasks; transactional publishing and assignment acceptance enforce organization approval, capacity, deadlines and immutable agreed compensation.
- Lightning remains unconnected until a real provider is configured; payment requests never claim processing or paid while unconnected, and only trusted provider-confirmation logic may invoke service-only payment settlement.
- Organization decisions and private notes use service-only transactional functions after admin role checks; admin-only append-only history captures all status transitions, and organization advisory locks serialize review, publishing and new assignments without altering existing compensation.
