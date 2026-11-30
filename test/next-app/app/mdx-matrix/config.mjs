export const config = {
  locale: "ko",
  include: ["h1", "h2", "h3", "p", "li", "th", "td"],
  rules: [
    { selector: '[lang="en"]', locale: "en" },
    { selector: '[lang="ja"]', locale: "ja" },
    { selector: '[lang="zh-Hans"]', locale: "zh-Hans" },
  ],
};
