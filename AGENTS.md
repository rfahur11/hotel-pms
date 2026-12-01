<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Mandatory Performance Rule (`performance-architect`)

- Before implementing or modifying any page, API route, database query, or UI component, **read and follow `.agent/skills/performance-architect/SKILL.md`**.
- Enforce: `Promise.all` parallel DB queries, narrow Drizzle `select` projections, index coverage on filter/sort columns in `src/db/schema.ts`, zero Base64 blobs in DB queries, `next/image` with `priority` on LCP hero images and fixed `aspect-*` containers, leaf-level `'use client'` boundaries, and `next/dynamic` lazy loading for heavy modals/viewers.
- Always run `npm run build` as a performance & bundle sanity check before finishing any task.
