const numeral = /^(?:[零〇一二两三四五六七八九十百千万亿]+|\d+(?:\.\d+)?)$/u;
const classifier = /^(?:个|位|名|件|本|张|条|只|台|辆|次|种|项|套|枚|份|杯|节|段|篇|部|所|家|支|双|匹|架|箱|组|颗|块|层|间|天|年|月|小时|分钟)$/u;
const modifier = /^(?:这|那|每|各|某|该|其|所有|任何|一些|许多|其他|不同|各种|新的|旧的)$/u;
const hanStart = /^\p{Script=Han}/u;

export const chineseBoundaryPreference = (left: string, right: string) => {
  if (numeral.test(left) && classifier.test(right)) return 0.7;
  if (modifier.test(left) && hanStart.test(right)) return 0.45;
  if (right === "的" && /\p{Script=Han}$/u.test(left)) return 0.4;
  if (left.endsWith("的") && hanStart.test(right)) return 0.4;
  return 0.06;
};
