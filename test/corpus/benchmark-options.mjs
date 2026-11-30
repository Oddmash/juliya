export const parseBenchmarkArguments = args => {
  if (args.includes("--development") && args.includes("--holdout")) throw new TypeError("Choose one benchmark split");
  return {
    split: args.includes("--development") ? "development" : "holdout",
    browser: args.includes("--browser"),
    reviewArgs: args.filter(arg => !["--development", "--holdout", "--browser"].includes(arg)),
  };
};

export const assertFrozenCandidate = (candidate, current, trackedStatus) => {
  if (current.trim() !== candidate || trackedStatus.trim()) throw new Error("Build and evaluate at the clean frozen holdout candidate checkout");
};
