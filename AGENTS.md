<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## TakeALift Project Conventions

- **Database queries:** Live in `src/queries/<domain>.queries.ts` using `import { sql } from "@/lib/db";` (`postgres.js` tagged templates `sql<Row[]>\`...\``) and explicit `::uuid` casts. Never put raw SQL inside Server Actions or components.
- **Server Actions:** Live in `src/actions/<domain>.actions.ts` (`"use server"`), calling query helpers from `@/queries/*`, checking `auth()` from `@/utils/auth`, normalizing phones with `normalizePhoneNumber` from `@/utils/phone-util`, and catching errors with `getErrorMessage` from `@/utils/error-message`.
- **Shared types:** Live in `src/types/<domain>.types.ts` (such as `UserRole`, `ApprovalStatus`, and `DbUser`).
- **Invite & approval rules:** `APPROVED` users only; `RIDER` accounts need at least 2 `COMPLETED` rides (`ride_id` on `rides`) to invite while `DRIVER`, `ADMIN`, and `SUPERADMIN` can invite immediately; max 5 active invites per inviter.
