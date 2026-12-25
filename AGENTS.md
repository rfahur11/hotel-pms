<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Hotel PMS — Project Rules

- **Stack**: Next.js (App Router), React, TypeScript, Drizzle ORM, PostgreSQL (Neon), `@netlify/blobs`, Vitest.
- **Commands**: `npm run dev` | `npx tsc --noEmit` | `npm run lint` | `npm run build` | `npm test` | `npm run db:generate` | `npm run db:migrate`.
- **Git Sandbox Proxy Rule**: Sandbox shells may inject `HTTP_PROXY`/`HTTPS_PROXY` causing Windows Schannel TLS errors on push. Never commit stray `pnpm-lock.yaml`; clear proxy env vars when pushing (`HTTP_PROXY= HTTPS_PROXY= git push`) or prompt user to push locally.

## Skill Auto-Routing
| Skill | Trigger Keywords | Path |
| :--- | :--- | :--- |
| `performance-architect` | page, API route, Drizzle query, schema index, `next/image`, upload, modal, Lighthouse | `.agents/skills/performance-architect/SKILL.md` |

> Update this Skill Auto-Routing table whenever adding or modifying a skill in `.agents/skills/`.
