const lexicalAdverbs = new Set([
  "잘", "더", "덜", "가장", "매우", "아주", "너무", "정말", "무척", "몹시", "퍽",
  "다시", "먼저", "미리", "함께", "같이", "직접", "계속", "따로", "꼭", "늘", "항상",
  "이미", "아직", "곧", "바로", "자주", "전혀", "많이", "없이", "깊이", "높이",
  "가까이", "멀리", "빨리", "일찍", "늦게", "대체로", "제대로", "그대로",
]);

const vowelPredicateStems = new Set(["가", "오", "보", "주", "쓰", "켜", "끄", "뛰", "서", "자", "피", "치", "비치", "보이", "들리", "바꾸", "만드", "지나", "나오", "들어오"]);
const predicateStems = new Set([
  ...vowelPredicateStems, "읽", "닫", "열", "찾", "넣", "받", "먹", "걷", "듣", "알", "있", "없", "같",
  "좋", "많", "적", "작", "크", "쉽", "어렵", "높", "낮", "길", "짧", "달리", "느끼", "만들", "맞",
  "틀리", "끝나", "살", "놓", "내", "빼", "보내", "지키", "바라", "기다리", "모르", "빠르", "느리",
  "배우", "바쁘", "움직이", "예쁘", "나쁘", "깊", "얕", "넓", "좁", "늦", "멀", "가깝",
  "가볍", "무겁", "귀엽", "부드럽", "미끄럽", "밝", "어둡", "즐겁", "괴롭", "춥", "덥", "아프",
]);
const productiveStem = /(?:하|되|시키|어주|아주|여주|해주|봐주)$/u;
const isKnownStem = (stem: string) => predicateStems.has(stem) || productiveStem.test(stem);
const nominalGe = new Set(["가게", "무게", "지게", "집게", "대게", "꽃게", "내게", "네게", "제게"]);
const derivedAdjectiveStem = /(?:스럽|롭|답|같|없|있)$/u;
const isAdverbial = (word: string) => {
  if (lexicalAdverbs.has(word) || /^[가-힣]+히$/u.test(word)) return true;
  if (!/^[가-힣]+게$/u.test(word) || word.endsWith("에게") || nominalGe.has(word)) return false;
  const stem = word.slice(0, -1);
  return isKnownStem(stem) || derivedAdjectiveStem.test(stem);
};

const explicitPredicateEnding = /^[가-힣]+(?:습니다|니다|어요|아요|해요|예요|이죠|네요|았다|었다|였다|했다|됐다|한다|된다|시킨다|는다|거나|지만|면서|도록|려고|더라도|다가|니까|므로|는데|은데|고자|자마자|어서|아서|여서|으며|으면)$/u;
const ambiguousEnding = /^([가-힣]+?)(?:고|며|면|다|요|기|지|게|서|어|아)$/u;
const contractedVowels: Readonly<Record<number, readonly number[]>> = {
  0: [18], 1: [0], 4: [18], 6: [20], 9: [8], 10: [11], 14: [13],
};

const isConjugatedStem = (stem: string) => {
  if (isKnownStem(stem)) return true;
  const last = stem.charCodeAt(stem.length - 1) - 0xac00;
  const final = last % 28;
  if (final !== 0 && final !== 4 && final !== 20) return false;
  const open = last - final;
  const vowel = (open / 28) % 21;
  const prefix = stem.slice(0, -1);
  const candidates = [vowel, ...(contractedVowels[vowel] ?? [])];
  return candidates.some(candidate => isKnownStem(prefix + String.fromCharCode(0xac00 + open + (candidate - vowel) * 28)));
};

const imperativeEnding = /^([가-힣]+?)(?:으?세요|으?십시오|셔요|읍시다|자)$/u;
const nominalPropositiveHomographs = new Set(["하자", "피자", "주자", "서자"]);
const isImperativeOrPropositive = (head: string) => {
  if (nominalPropositiveHomographs.has(head)) return false;
  const explicit = imperativeEnding.exec(head);
  if (explicit && isConjugatedStem(explicit[1]!)) return true;
  if (!head.endsWith("시다")) return false;
  const stem = head.slice(0, -2);
  if (!stem) return false;
  const last = stem.charCodeAt(stem.length - 1) - 0xac00;
  if (last % 28 !== 17) return false;
  const prefix = stem.slice(0, -1);
  const open = 0xac00 + last - 17;
  return isKnownStem(prefix + String.fromCharCode(open)) || isKnownStem(prefix + String.fromCharCode(open + 8));
};

const nominalAttributiveHomographs = new Set(["간", "본", "볼", "줄", "잔", "선", "핀", "온"]);

const isInflectedPredicate = (head: string) => {
  if (nominalAttributiveHomographs.has(head)) return false;
  const last = head.charCodeAt(head.length - 1) - 0xac00;
  const final = last % 28;
  if (final !== 4 && final !== 8) return false;
  const stem = head.slice(0, -1) + String.fromCharCode(0xac00 + last - final);
  return vowelPredicateStems.has(stem) || productiveStem.test(stem);
};

const isPredicate = (word: string, following = "") => {
  const match = /^([가-힣]+)[.!?。！？…,;:]?$/u.exec(word);
  if (!match) return false;
  const head = match[1]!;
  // A following dependent noun is stronger evidence than the spelling alone.
  if (nominalAttributiveHomographs.has(head)) {
    const final = (head.charCodeAt(head.length - 1) - 0xac00) % 28;
    return (final === 8 && /^수(?:도|는|가|만)? (?:있|없)/u.test(following)) ||
      /^(?:것|듯)(?:[은는이가을를도만에]|\s|$)/u.test(following);
  }
  if (explicitPredicateEnding.test(head) || isInflectedPredicate(head) || isImperativeOrPropositive(head)) return true;
  const ambiguous = ambiguousEnding.exec(head);
  return ambiguous !== null && isConjugatedStem(ambiguous[1]!);
};

export const isKoreanAdverbPredicateBoundary = (left: string, right: string, following = "") =>
  isAdverbial(left.replace(/^[([{「『“‘]+/u, "")) && isPredicate(right, following);

export const isKoreanAuxiliaryBoundary = (left: string, right: string) =>
  (/^수(?:도|는|가|만)?$/u.test(left) && /^(?:있|없)/u.test(right)) ||
  (/^(?:[가-힣]+)(?:아|어|여|해|고|지)$/u.test(left) &&
  isPredicate(left) &&
  /^(?:보|주|버리|놓|두|있|않|싶|말)(?:다|고|는|았다|었다|아요|어요|세요|습니다|니다|을|지|려|며|면|겠다|았|었|아|어|인)?[.!?。！？…,;:]?$/u.test(right));
