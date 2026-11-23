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

## NER AGENCY OS (migrated from github.com/Niiix-easy/Ner-agencia)
- Module overrides use database gates; UI mirrors them to avoid bypasses.
- Expense plans add due-month costs to base plans, never cash; goal planning shares the goals editor to avoid drift.
- Financial plans stay separate from payments and goals; closing uses actual opening plus planned profit, carrying future plans until a missing month. Current-month alerts use elapsed UTC days and a 20% threshold. Why: compare like periods without inventing cash.
- MonthlyCashComparison is shared by the home and monthly cash route; detailed rows isolate each unit, and home balances use the same UTC payment cutoff. Why: forecasts and live balances must agree across views.
- Cash projections anchor to actual payments through today's UTC date and add non-canceled unpaid obligations by due month, carrying overdue items into the current outlook; past forecasts and future actuals are null. Why: never fabricate a historical budget or count obligations as paid cash.
- UnitProjectDelivery shares project budgets and completed/pending deliverables between goals and monthly P&L without monetizing delivery percentages. Why: operational progress is not realized revenue.
- Monthly project goals are admin-written staff-readable organization-scoped project_goals; task progress uses completion month and delivered-item progress uses due month with Concluído status. Why: operational targets must not fabricate project revenue or change unit goal semantics.
- Cash-panel open expenses are unpaid non-canceled balances per organization; paid outflows continue to come exclusively from payable_payments. Why: obligations are not cash movements.
- Client project delivery reads organization-scoped deliverables; only Concluído is delivered and canceled items are excluded, without changing task/revenue goal semantics. Why: approval is not delivery and existing goals remain comparable.
- Cash history reuses cashFlow and excludes future months, carrying prior-year paid balances forward. Why: historical balances must match P&L cash movements, not forecasts.
- Expense alerts derive from unpaid balances and UTC calendar due dates, including overdue items and the next seven days. Why: settled expenses must stop alerting after payment.
- Multi-tenant by `organization_id` (text ids preserved from the original app); RLS helpers `is_org_staff`, `has_org_role`, `client_of` decide access — UI checks in `src/lib/org.tsx` (`roleCan`) only mirror them. Why: the database is the security boundary.
- Global Super Admin lives in `user_roles`; per-org roles in `organization_members`. Why: avoids privilege escalation via editable rows.
- Old-system users and pending invites live in `legacy_users`; a trigger links them on email confirmation. Why: identities migrate without copying passwords.
- Simple CRUD pages use `src/components/ner/ResourcePage.tsx` with column/field configs; reads go straight from the browser client under RLS. Why: one consistent list/form pattern.
- Business rules (funil, P&L) live in `src/lib/pipeline.ts` and `src/lib/finance.ts`, covered by `src/test/ner-rules.test.ts`.
- AI calls go through `@lovable.dev/ai-gateway` inside `requireSupabaseAuth` server functions (`src/lib/*.functions.ts`), reading data with `context.supabase` so RLS applies. Why: prompts and keys stay server-side and tenants stay isolated.
- Financial exports (CSV/PDF) are built in the browser from RLS-scoped reads (`src/lib/finance-export.ts`, jspdf loaded lazily). Why: no server storage of reports, and users only export what they can see.
- Receivable `paid_amount`/`status` are derived from `payments` by the `sync_receivable_payments` trigger; register money via payments, never by editing paid_amount. `src/lib/ops.ts` mirrors the rule for UI/tests. Why: one source of truth for the P&L and exports.
- Lead qualification approval (`qualification_status` Aprovado/Reprovado) is enforced by the `guard_lead_approval` trigger (Administrador only); approving turns next steps into `tasks`. Why: the UI button is not the security boundary.
- Project balance = budget − Σ(hours × hourly_rate) and lead "cold" rules live in `src/lib/ops.ts`; the P&L project table refreshes via Realtime on tasks/projects/time_entries. Why: one tested rule, live UI.
- Payable `paid_amount`/`status` derive from `payable_payments` via `sync_payable_payments`; `tasks.completed_at` is set by trigger. Live screens use `useLiveTables` (`src/lib/live.ts`). Why: P&L, goals and exports read one source of truth.
- Staff and client goal screens share GoalCards; client aggregates refresh every 15 seconds through the membership-scoped RPC. Why: consistent monthly progress without exposing other clients' rows through Realtime.
- Multi-unit staff reports use paginated RLS-scoped browser reads and refresh every 15 seconds; monthly revenue uses payment dates, while manager P&L reuses accumulated financeSummary. Why: avoid truncation and preserve existing financial semantics without exposing units outside the user's permissions.
- Monthly cash P&L uses payments minus payable_payments grouped by transaction date and organization; deviations compare received revenue with revenue_target, not a fabricated profit target. Why: isolate units and avoid assigning pending obligations or accumulated totals to a month.
- Financial entry creation uses an invoker SQL RPC to atomically create an obligation and optional full payment under existing RLS; multi-unit reports subscribe to scoped financial events with polling fallback. Why: prevent partial saves and update all financial views from the same source.
- Operational performance queries leads, tasks, goals, projects, deliverables and project_goals for staff-scoped units; monthly tasks include due or completion month, while hot-lead targets use the existing current-stock rule. Why: support project goals without granting financial reads to operations staff.
- Importação de planilha (.xlsx/.csv) em Lançamentos usa register_financial_entry por linha após pré-visualização no navegador. Why: mesma regra atômica do cadastro manual e RLS.
