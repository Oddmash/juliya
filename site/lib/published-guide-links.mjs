const rewriteProse = (source, resolve) => source.replace(/\]\((?:\.\/)?([a-z0-9-]+)\.md(#[\p{L}\p{N}_-]+)?\)/gu, (_, slug, hash = "") => `](${resolve(slug, hash)})`);

const rewriteOutsideCodeSpans = (source, resolve) => {
  const runs = [...source.matchAll(/`+/g)];
  let cursor = 0;
  let result = "";
  for (let i = 0; i < runs.length; i++) {
    const open = runs[i];
    const closeIndex = runs.findIndex((run, index) => index > i && run[0].length === open[0].length);
    if (closeIndex < 0) continue;
    const close = runs[closeIndex];
    const end = close.index + close[0].length;
    result += rewriteProse(source.slice(cursor, open.index), resolve) + source.slice(open.index, end);
    cursor = end;
    i = closeIndex;
  }
  return result + rewriteProse(source.slice(cursor), resolve);
};

export const rewriteGuideLinks = (markdown, resolve) => {
  let fence;
  let prose = [];
  const result = [];
  const flush = () => {
    if (prose.length) result.push(rewriteOutsideCodeSpans(prose.join("\n"), resolve));
    prose = [];
  };
  for (const line of markdown.split("\n")) {
    const marker = line.match(/^([ \t]*)(`{3,}|~{3,})(.*)$/);
    if (fence && fence.indent >= 4 && line.trim() && line.match(/^[ \t]*/)[0].length < fence.indent) fence = undefined;
    if (!fence && marker) {
      flush();
      fence = { indent: marker[1].length, delimiter: marker[2] };
      result.push(line);
    } else if (fence) {
      result.push(line);
      if (marker && marker[2][0] === fence.delimiter[0] && marker[2].length >= fence.delimiter.length && !marker[3].trim()) fence = undefined;
    } else if (!line.trim()) {
      flush();
      result.push(line);
    } else {
      if (/^[ \t]*(?:#{1,6}[ \t]+|(?:[-+*]|\d+[.)])[ \t]+)/.test(line)) flush();
      prose.push(line);
    }
  }
  flush();
  return result.join("\n");
};
