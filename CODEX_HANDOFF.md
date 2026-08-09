# Codex Handoff - CRM Redesign Sandbox

You are working in a sanitized local design copy of the Responsive Industries CRM.

## Mandatory boundaries

1. Work only inside this project folder.
2. Do not connect to, inspect, migrate, or modify the production Supabase project.
3. Do not deploy to AWS, Vercel, Cloudflare, GoDaddy, or `crm.responsiveindustries.com`.
4. Do not request or add production credentials, API keys, SSH keys, or deployment tokens.
5. Keep `CRM_SANDBOX_MODE=true` and `NEXT_PUBLIC_CRM_SANDBOX_MODE=true`.
6. Use only the fictional records in `src/lib/sandbox.ts`.
7. Do not remove the visible local-sandbox warning banner.
8. Never describe a local preview as production-ready without testing it separately.

## Design objective

Improve the CRM UI locally while preserving its information architecture and routes. Focus on typography,
spacing, hierarchy, responsiveness, navigation clarity, tables, forms, status visibility, and day-to-day
sales productivity. Present the proposed redesign for review before any production integration is discussed.

## Working method

- Read `AGENTS.md` and the relevant Next.js documentation under the parent workspace `node_modules/next/dist/docs/` before editing.
- Start with `npm install` and `npm run dev`.
- Keep the application usable at desktop, tablet, and mobile widths.
- Use the existing Responsive Industries branding and logo assets.
- Run `npm run build` before handing the design back.
- Summarize every changed file and provide screenshots or a local preview URL.

Production integration will be performed later from the separately protected stable CRM baseline.
