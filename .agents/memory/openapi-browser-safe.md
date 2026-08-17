---
name: Browser-safe OpenAPI uploads
description: Portable upload contract choices for this workspace's generated TypeScript and Zod clients.
---

Keep generated OpenAPI request schemas browser-safe: avoid `format: binary` and OpenAPI integer helpers when the shared Zod/client toolchain cannot represent them consistently. Accepting a filename plus UTF-8 CSV text is the current portable boundary; a real multipart adapter can be added later without changing the forecast response shape.

**Why:** The first generated upload contract produced `File`/`Blob` and `z.int()` types that failed the workspace's library typecheck.

**How to apply:** When extending upload or ingestion APIs, validate the generated library output with codegen and `pnpm run typecheck:libs` before wiring new client hooks.