# Backend Ownership & Read-Only Guardrail

## 1. Never Modify Backend Files

- Do not create, edit, or delete files inside `apps/beltwise-api/` unless the user explicitly asks you to write backend code in that specific request.
- You may read `apps/beltwise-api/` files to inspect DTOs, endpoints, specifications, and database behavior, and you may run read-only checks if needed.

## 2. Report Issues Instead of Fixing Them

- When a frontend task reveals a backend bug, missing endpoint, or missing filter/field in `apps/beltwise-api/`, stop before editing any backend file.
- Explain clearly what is happening, which backend file(s) are involved, and what change is needed so the user can implement it themselves.
