const determiner = /^(?:a|an|the|this|that|these|those|every|each|some|any|no|my|your|our|their|its|his|her|both|either|neither)$/iu;
const preposition = /^(?:to|of|for|with|from|in|on|at|as|by|about|into|onto|over|under|through|without|within|between|among|against|during|before|after)$/iu;
const auxiliary = /^(?:can|could|will|would|shall|should|may|might|must|cannot|am|is|are|was|were|be|been|being|have|has|had|do|does|did|[a-z]+['’](?:ll|ve|re|d|m)|[a-z]+n['’]t)$/iu;
const particle = /^(?:up|down|out|off|on|away|back|over|through|into)$/iu;
const phrasalVerb = /^(?:pick|set|turn|take|put|give|bring|carry|look|find|work|check|log|sign|break|come|go|get|run|[a-z]+(?:ed|ing))$/iu;
const unit = /^(?:%|°[CF]|kg|mg|g|km|cm|mm|m|ms|s|h|min|Hz|kHz|MHz|GHz|KB|MB|GB|TB|px|em|rem|USD|EUR|seconds?|minutes?|hours?|days?|meters?|bytes?)$/iu;
const numeric = /^[+-]?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?$/u;
const compoundModifier = /^(?:[a-z]+-[a-z]+(?:-[a-z]+)*|[A-Z]{2,}[0-9]*)$/u;
const fixedPair = /^(?:according to|rather than|such as|well as|spite of|instead of|due to|out of|kind of|sort of|at least|at most|as if|as though)$/iu;
const word = (value: string) => value.replace(/^[([{“‘"]+|[.,!?;:)\]}”"]+$/gu, "");

export const englishBoundaryPreference = (left: string, right: string) => {
  const head = word(left);
  const tail = word(right);
  if (!tail || !/[\p{Script=Latin}\d%°]/u.test(tail)) return 0.06;
  if (numeric.test(head) && unit.test(tail)) return 0.65;
  if (determiner.test(head) || preposition.test(head)) return 0.45;
  if (auxiliary.test(head)) return 0.4;
  if (fixedPair.test(head + " " + tail)) return 0.45;
  if (phrasalVerb.test(head) && particle.test(tail)) return 0.35;
  if (compoundModifier.test(head) && /^[a-z]/iu.test(tail)) return 0.25;
  return 0.06;
};
