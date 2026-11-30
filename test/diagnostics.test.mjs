import assert from "node:assert/strict";
import test from "node:test";
import { wrap, wrapWithDiagnostics } from "@oddmash/juliya";

test("diagnostic result preserves exact layout and contains no raw source text", () => {
  const text = "한국어 문장입니다.\n다른 문장입니다.";
  for (const strategy of ["balanced", "greedy"]) {
    const options = { width: 8, strategy, measure: value => [...value].length };
    const { lines, diagnostics } = wrapWithDiagnostics(text, options);
    assert.deepEqual(lines, wrap(text, options));
    assert.equal(diagnostics.strategy, strategy);
    assert.equal(diagnostics.lineCount, lines.length);
    assert.ok(diagnostics.durationMs >= 0);
    assert.deepEqual(diagnostics.decisions.map(({ start, end, width }) => ({ start, end, width })), lines.map(({ start, end, width }) => ({ start, end, width })));
    assert.ok(diagnostics.decisions.every(decision => !("text" in decision)));
    if (strategy === "balanced") assert.ok(diagnostics.decisions.some(decision => Number.isFinite(decision.cost)));
  }
});
