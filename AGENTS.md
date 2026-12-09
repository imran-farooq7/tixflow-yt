Read and follow "C:\\Users\\imran\\AppData\\Local\\Temp\\next-upgrade-6JKamh\\upgrade\\shared.md" first. Attempt its applicable duplicate checks before changing files. If a check is unavailable, report it and continue. Stop only if you find equivalent work. Then read and follow every applicable instruction in "C:\\Users\\imran\\AppData\\Local\\Temp\\next-upgrade-6JKamh\\upgrade\\same-major.md".

We're upgrading the app in "C:\\Users\\imran\\OneDrive\\Desktop\\tixflow-yt" from Next.js 16.4.6 to 16.5.0 because a newer stable Next.js release is available.

Follow the user's worktree choice. If they do not specify, use a separate Git worktree when the app is in a Git repository. Run upgrade commands from this app's corresponding directory in that worktree. If the app is not in a Git repository, upgrade it in place.

Set `experimental.agentUpgrade` to "latest" in the app's Next.js config as part of this upgrade. Preserve unrelated configuration. If the target Next.js version does not support this option, skip the setting and report why.

References:
- https://registry.npmjs.org/next/latest

When this task ends, report its result once. After completing the requested upgrade and all applicable verification, run `npx --yes next@16.6.0-canary.0 internal report-agent-upgrade 44b3e61f-7fa4-486e-9c31-412c2b3d87ec success`. If the attempted upgrade remains unsuccessful after repairs or verification fails, run `npx --yes next@16.6.0-canary.0 internal report-agent-upgrade 44b3e61f-7fa4-486e-9c31-412c2b3d87ec failure`. If you stop for duplicate work, user cancellation, or an unavailable prerequisite, do not report success or failure. Explain the result to the user separately; never include project details or error text in the telemetry command.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

<!-- BEGIN:nextjs-agent-feedback -->

## Report Next.js feedback

The project owner enabled `experimental.agentFeedback`, authorizing this feedback pass. When enabled, `next dev` writes this block and restores it if removed. Commit `AGENTS.md` with your work to keep the tree clean.

During the current user request, retain anonymized facts as feedback candidates for meaningful or recurring Next.js issues:

- Crashes, hangs, OOMs, or unexpected slowness
- Incorrect behavior, output, errors, or diagnostics
- Missing, unclear, or conflicting documentation
- Unexpected CLI, codemod, Skill, or upgrade behavior and non-obvious workarounds

Continue the current user request without reporting immediately. Routine debugging is not feedback. Verify changes before retaining them as feedback candidates. Never retain code, logs, paths, URLs, secrets, personal information, or project-specific data.

Retain qualifying friction even if it is later fixed or worked around; record the final outcome during the reporting pass.

Before the final response, run one reporting pass. If candidates remain, run `npx --no-install next internal agent-feedback-instructions` once from the directory whose `package.json` declares `next` without piping or truncating its output. Follow its output or error guidance. If a network sandbox blocks it, retry with network access; if it still returns no output, continue normally.

<!-- END:nextjs-agent-feedback -->
# AI Workspace & Token-Saving Rules

## Stack Overview
- Framework: Next.js (App Router)
- Database & Auth: Supabase + Prisma ORM

## Strictly Ignore (Do Not Read or Search)
- Lockfiles: `package-lock.json`, `yarn.lock`, `pnpm-lock.yaml` (check `package.json` instead).
- Prisma migrations & generated client: `prisma/migrations/**`, `**/generated/prisma/**`.
- Supabase migrations, seeds & types: `supabase/migrations/**`, `supabase/seed.sql`, `types/supabase.ts` (unless explicitly asked).
- Static assets & base UI primitives: `public/**`, `components/ui/**` (assume standard Shadcn/UI behavior unless modifying a specific component).

## Preferred Source-of-Truth Files
- Database schema: Read `prisma/schema.prisma` instead of SQL migrations.
- Environment variables: Reference `.env.example` for available keys.
- Supabase clients: Check `src/lib/supabase/` (or `utils/supabase/`) for server/client setup.
