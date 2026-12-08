import { writeFileSync } from "node:fs";
import path from "node:path";

import { buildApp } from "../src/app";

// Dumps the code-first OpenAPI document for packages/api-client.
// Run: pnpm --dir apps/api spec
const app = await buildApp({ logger: false });
await app.ready();
const spec = app.swagger();

const output = path.resolve(
  import.meta.dirname,
  "../../../packages/api-client/openapi.json",
);
writeFileSync(output, `${JSON.stringify(spec, null, 2)}\n`);
console.log(
  `openapi: ${Object.keys(spec.paths ?? {}).length} paths → ${output}`,
);

await app.close();
