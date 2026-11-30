import assert from "node:assert/strict";
import test from "node:test";
import { juliyaDirective, kowrapDirective } from "@oddmash/juliya/vue";
import { juliya, kowrap } from "@oddmash/juliya/svelte";

test("framework aliases preserve legacy identity", () => {
  assert.equal(juliyaDirective, kowrapDirective);
  assert.equal(juliya, kowrap);
});
