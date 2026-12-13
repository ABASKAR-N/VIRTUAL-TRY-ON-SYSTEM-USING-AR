---
description: Automatically commit and push verified workspace changes to GitHub origin main.
---

# Auto-Commit & Push Workflow

After completing and verifying code or configuration changes in this repository (e.g. `tsc --noEmit`, `eslint`, and `next build` pass with zero errors):

1. Check `git status --short` to ensure no secrets, `.env*`, `.vercel/`, `venv/`, or `node_modules/` are untracked/staged.
2. Stage all verified changes (`git add -A`) and commit with a concise descriptive message (`git commit -m "..."`).
3. Push directly to `origin main` (`https://github.com/ABASKAR-N/VIRTUAL-TRY-ON-SYSTEM-USING-AR.git`) unless the user explicitly asks not to commit/push.
