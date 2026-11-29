# Folder Structure Reference

See the [main folder structure document](../../README.md) for a complete breakdown.

This file is maintained alongside the codebase. When adding a new module:

1. **Backend**: Create `backend/src/<module>/` with `entity`, `service`, `controller`, `module` files.
2. **Frontend**: Add a service in `frontend/src/services/<module>.service.ts` and a feature in `frontend/src/features/<module>/`.
3. Update `backend/src/app.module.ts` to import the new module.
4. Update `frontend/src/types/api.ts` with the new type definitions.
5. Update this document and `docs/api/README.md`.
