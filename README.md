# Responsive Industries CRM - Local Design Sandbox

This is a sanitized, offline-friendly copy of the approved Responsive Industries CRM interface.
It is intended only for local UI/UX redesign and review.

## Safety

- Uses fictional mock users and leads from `src/lib/sandbox.ts`.
- Automatically opens as a mock Super Admin account.
- Does not contain production Supabase, Gemini, AWS, Cloudflare, Vercel, or SSH credentials.
- Blocks Supabase server and admin access while sandbox mode is enabled.
- Must not be connected to `crm.responsiveindustries.com` or deployed over the production CRM.

## Start locally

Requirements: Node.js 20 or newer.

```powershell
npm install
npm run dev
```

Open `http://localhost:3000`.

If port 3000 is already occupied:

```powershell
npm run dev -- -p 3001
```

Then open `http://localhost:3001`.

No login is required. The home page redirects to the mock Dashboard.

## Design scope

The developer may redesign components and responsive layouts inside this folder. The mock CRM includes
Dashboard, Leads, DashLoc, IndiaMART, Export Leads, Won Leads, Imports, Users, and the CRM Copilot shell.

Database mutations are intentionally disabled. Forms can be redesigned visually, but saving data is not
expected to persist in this sandbox.

## Give this project to Codex

1. Extract the supplied ZIP into a new folder.
2. Open Codex Desktop.
3. Choose **Open folder** and select the extracted `RIL CRM Developer Sandbox` folder.
4. Start a new task in that folder.
5. Enter: `Read CODEX_HANDOFF.md completely, then help me redesign this local CRM sandbox. Do not deploy anything.`

Read `CODEX_HANDOFF.md` and `SAFE_SHARING_CHECKLIST.md` before making or sharing changes.
