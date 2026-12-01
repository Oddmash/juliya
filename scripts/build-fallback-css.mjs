import { writeFileSync } from "node:fs";
import { layeredFallbackRules } from "../dist/dom/fallback-styles.js";

writeFileSync(new URL("../dist/fallback.css", import.meta.url), layeredFallbackRules + "\n");
