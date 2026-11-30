import { copyFileSync } from "node:fs";

copyFileSync(new URL("../src/core/juliya.schema.json", import.meta.url), new URL("../dist/juliya.schema.json", import.meta.url));
