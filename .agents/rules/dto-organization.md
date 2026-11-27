---
trigger: always_on
description: DTO file and folder organization conventions for the Beltwise frontend.
---

# DTO Organization Rules

## 1. One `dtos/` Folder Per Feature

- Place all DTO files for a feature directly inside `src/features/<feature>/types/dtos/` (or `src/shared/types/dtos/` when shared across features).
- Do not create nested subfolders for individual DTOs inside `dtos/`.
- Place each DTO in its own PascalCase `.ts` file matching the primary DTO type (e.g., `AccidentSummaryDTO.ts`, `AnalyticFilterParams.ts`).
- Never group multiple unrelated DTOs inside a single file; supporting union types or field types specific to that DTO may live in the same file.

## 2. Barrel Exports

- The feature's `dtos/index.ts` must re-export all DTOs in that `dtos/` folder (`export type { ... } from './<DtoName>'`).
- The feature's main `types/<feature>.ts` (or `types/index.ts`) should re-export `./dtos` alongside any feature-specific UI/view-model types so consumers can import from either the feature types entry point or `types/dtos`.
