import assert from "node:assert/strict";
import test from "node:test";
import { execFileSync } from "node:child_process";
import { juliyaDirective, kowrapDirective } from "@oddmash/juliya/vue";
import { juliya, kowrap } from "@oddmash/juliya/svelte";

test("framework aliases preserve legacy identity", () => {
  assert.equal(juliyaDirective, kowrapDirective);
  assert.equal(juliya, kowrap);
});

test("canonical and legacy adapter types are identical", () => {
  execFileSync(process.execPath, ["node_modules/typescript/bin/tsc", "--ignoreConfig", "--noEmit", "--strict", "--skipLibCheck", "--module", "NodeNext", "--target", "ES2022", "test/adapter-aliases.types.ts"], { cwd: new URL("..", import.meta.url), stdio: "pipe" });
});
