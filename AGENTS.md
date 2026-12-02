<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Mandatory Performance Rule (`performance-architect`)

- Before implementing or modifying any page, API route, database query, or UI component, **read and follow `.agent/skills/performance-architect/SKILL.md`**.
- Enforce: `Promise.all` parallel DB queries, narrow Drizzle `select` projections, index coverage on filter/sort columns in `src/db/schema.ts`, zero Base64 blobs in DB queries, `next/image` with `priority` on LCP hero images and fixed `aspect-*` containers, leaf-level `'use client'` boundaries, and `next/dynamic` lazy loading for heavy modals/viewers.
- Always run `npm run build` as a performance & bundle sanity check before finishing any task.

## Git Workflow & Sandbox Proxy Rule

- The agent sandbox shell may inject `HTTP_PROXY` / `HTTPS_PROXY` (`127.0.0.1:54030`), which triggers `schannel: SEC_E_UNTRUSTED_ROOT` when Git on Windows connects to `https://github.com/...`.
- Always run `npx tsc --noEmit`, `npm run lint`, and `npm run build` before committing, and stage/create clean local commits (never commit stray `pnpm-lock.yaml` or `pnpm-workspace.yaml` when `package-lock.json` is the primary lockfile).
- When pushing, bypass sandbox proxy env vars if permitted (`HTTP_PROXY= HTTPS_PROXY= git push`) or prompt the user to run `git push origin main` from their local terminal if outbound TLS is blocked in the sandbox.
