export const manuscriptUrl = new URL('./official.md', import.meta.url);

export function readManuscript(source) {
  const chapterHeaders = [...source.matchAll(/^# (第[一二三四五]章(?:　[^\r\n]+)|追録)\r?$/gm)];
  const documents = [];
  const chapters = chapterHeaders.map((header, chapterIndex) => {
    const id = 'chapter-' + (chapterIndex + 1);
    const heading = header[1];
    const split = heading.indexOf('　');
    const label = split === -1 ? heading : heading.slice(0, split);
    const title = split === -1 ? '' : heading.slice(split + 1);
    const start = header.index;
    const end = chapterHeaders[chapterIndex + 1]?.index ?? source.length;
    const section = source.slice(start, end);
    const headings = [...section.matchAll(/^## (資料第[一二三四五六七八九十]+号)\r?$/gm)];
    if (!headings.length) throw new Error('Missing documents in ' + heading);

    for (const [index, documentHeader] of headings.entries()) {
      const number = documents.length + 1;
      const raw = section.slice(documentHeader.index, headings[index + 1]?.index ?? section.length);
      const body = raw.slice(documentHeader[0].length);
      const title = body.match(/^### ([^\r\n]+)\r?$/m)?.[1];
      if (!title) throw new Error('Invalid document ' + documentHeader[1]);
      documents.push({ number, chapter: id, label: documentHeader[1], title, raw, body });
    }

    return { id, heading, label, title, rawHeading: section.slice(0, headings[0].index) };
  });

  if (chapters.length !== 6 || documents.length !== 24) throw new Error('Incomplete manuscript');
  return { introduction: source.slice(0, chapterHeaders[0].index), chapters, documents };
}
