const examples = {
  "ko": {
    "lang": "ko",
    "title": "Juliya 예제",
    "text": "팀의 모든 문서를 한곳에서 관리하세요"
  },
  "en": {
    "lang": "en",
    "title": "Juliya example",
    "text": "Keep all your team documents in one place."
  },
  "ja": {
    "lang": "ja",
    "title": "Juliya の例",
    "text": "チームの資料をひとつの場所にまとめましょう。"
  },
  "zh": {
    "lang": "zh-Hans",
    "title": "Juliya 示例",
    "text": "把团队的文档集中在一处，随时找到所需内容。"
  }
};

export const standaloneVersion = "0.6.0";

/** @param {"ko" | "en" | "ja" | "zh"} locale */
export const standaloneExample = locale => {
  const { lang, title, text } = examples[locale];
  return `<!doctype html>
<html lang="${lang}">
<meta charset="utf-8">
<title>${title}</title>
<p id="title" style="max-width: 220px; font-size: 24px">${text}</p>
<script type="module">
  import { mountJuliya } from 'https://cdn.jsdelivr.net/npm/@oddmash/juliya@${standaloneVersion}/dist/dom/index.js/+esm';

  const title = document.getElementById('title');
  mountJuliya(title, { text: title.textContent, locale: '${lang}' });
</script>
</html>`;
};
