const lexicalAdverbs = new Set([
  "잘", "더", "덜", "가장", "매우", "아주", "너무", "정말", "무척", "몹시", "퍽",
  "다시", "먼저", "미리", "함께", "같이", "직접", "계속", "따로", "꼭", "늘", "항상",
  "이미", "아직", "곧", "바로", "자주", "전혀", "많이", "없이", "깊이", "높이",
  "가까이", "멀리", "빨리", "일찍", "늦게", "대체로", "제대로", "그대로",
]);

const nominalGe = new Set(["가게", "무게", "지게", "집게", "대게", "꽃게", "내게", "네게", "제게"]);
const isAdverbial = (word: string) => lexicalAdverbs.has(word) ||
  (/^[가-힣]+히$/u.test(word)) ||
  (/^[가-힣]+게$/u.test(word) && !word.endsWith("에게") && !nominalGe.has(word));

const vowelPredicateStems = new Set(["가", "오", "보", "주", "쓰", "켜", "끄", "뛰", "서", "자", "피", "치", "비치", "보이", "들리", "바꾸", "만드", "지나", "나오", "들어오"]);
const predicateStems = new Set([
  ...vowelPredicateStems, "읽", "닫", "열", "찾", "넣", "받", "먹", "듣", "알", "있", "없", "같",
  "좋", "많", "적", "작", "크", "쉽", "어렵", "높", "낮", "길", "짧", "달리", "느끼", "만들", "맞",
  "틀리", "끝나", "살", "놓", "내", "빼", "보내", "지키", "바라", "기다리", "모르", "빠르", "느리",
]);
const productiveStem = /(?:하|되|시키|어주|아주|여주|해주|봐주)$/u;
const isKnownStem = (stem: string) => predicateStems.has(stem) || productiveStem.test(stem);
const explicitPredicateEnding = /^[가-힣]+(?:습니다|니다|어요|아요|해요|예요|이죠|네요|았다|었다|였다|했다|됐다|한다|된다|시킨다|는다|거나|지만|면서|도록|려고|더라도|다가|니까|므로|는데|은데|고자|자마자|어서|아서|여서|으며|으면)$/u;
const ambiguousEnding = /^([가-힣]+?)(?:고|며|면|다|요|기|지|게|서|어|아)$/u;

const isInflectedPredicate = (head: string) => {
  const last = head.charCodeAt(head.length - 1) - 0xac00;
  const final = last % 28;
  if (final !== 4 && final !== 8) return false;
  const stem = head.slice(0, -1) + String.fromCharCode(0xac00 + last - final);
  return vowelPredicateStems.has(stem) || productiveStem.test(stem);
};

const isPredicate = (word: string) => {
  const match = /^([가-힣]+)[.!?。！？…,;:]?$/u.exec(word);
  if (!match) return false;
  const head = match[1]!;
  if (explicitPredicateEnding.test(head) || isInflectedPredicate(head)) return true;
  const ambiguous = ambiguousEnding.exec(head);
  return ambiguous !== null && isKnownStem(ambiguous[1]!);
};

export const isKoreanAdverbPredicateBoundary = (left: string, right: string) =>
  isAdverbial(left) && isPredicate(right);
