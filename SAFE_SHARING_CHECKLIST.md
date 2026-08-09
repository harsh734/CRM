# Safe Sharing Checklist

Before sending this sandbox to another developer or opening it in another Codex account, confirm:

- The shared file is `RIL-CRM-Developer-Sandbox.zip`.
- No `.deploy` directory exists.
- No `.vercel` directory exists.
- No `.next` or `node_modules` directory exists.
- `.env.local` contains only sandbox placeholder values.
- No Supabase JWT, Gemini key, AWS key, SSH private key, or Cloudflare token is present.
- `CRM_SANDBOX_MODE=true` remains enabled.
- The recipient is told that database writes do not persist.
- The recipient is told not to deploy this copy over the live CRM.

The live CRM and its approved archive are maintained separately and are not part of this ZIP.
