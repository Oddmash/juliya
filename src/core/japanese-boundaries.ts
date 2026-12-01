const japaneseEnd = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}ー々]$/u;
const particle = /^(?:から|まで|より|だけ|ほど|など|では|には|とは|への|でも|にも|とも|って|が|を|に|へ|と|で|の|は|も|や|か)$/u;
const auxiliary = /^(?:ます|ました|ません|です|でした|ない|なかった|たい|たかった|られる|れる|させる|せる|ている|ていた|ておく|てある|ながら)$/u;
const predicateEnd = /[いきぎしちにびみりえけげせてねべめれっん]$/u;
const attributive = /(?:しい|らしい|ましい|かった)$/u;
const lineStart = /^[ぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮヵヶー々〻ゝゞヽヾ]/u;

export const japaneseBoundaryPreference = (left: string, right: string) => {
  if (lineStart.test(right)) return 0.95;
  if (!japaneseEnd.test(left)) return 0.06;
  if (particle.test(right)) return 0.55;
  if (predicateEnd.test(left) && auxiliary.test(right)) return 0.65;
  if (attributive.test(left) && /^\p{Script=Han}/u.test(right)) return 0.35;
  return 0.06;
};
