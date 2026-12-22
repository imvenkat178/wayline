// Writes docs/reference/openapi.json from the API contract (ROADMAP G12.4). Run after changing
// server/api/operations.mjs or server/api/schemas.mjs; tests/openapi.test.mjs fails while the file
// is out of date.
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { openApiDocument } from "../server/openapi.mjs";

const target = fileURLToPath(new URL("../docs/reference/openapi.json", import.meta.url));
writeFileSync(target, JSON.stringify(openApiDocument(), null, 2) + "\n");
console.log(`openapi: wrote docs/reference/openapi.json (${Object.keys(openApiDocument().paths).length} paths)`);
