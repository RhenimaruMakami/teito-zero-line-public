// Preferred phrase boundaries for the eighth draft. Adjacent units can
// share a line, so a wide page does not inherit the phone's line breaks.
const titleStarts = {
  1: ['有楽町線の電車、'],
  2: ['当該列車の'],
  4: ['地下鉄の異線進入、'],
  5: ['過年度地下施設'],
  6: ['旧第零号線'],
  7: ['東京地下鉄道の'],
  8: ['東京地下鉄道'],
  9: ['新橋方乗降設備'],
  10: ['新橋駅接続計画に伴う'],
  11: ['地下施設関係書類の'],
  12: ['大正9年付'],
  13: ['宮城地下隧道'],
  14: ['明治宮殿造営期の'],
  15: ['江戸城西丸'],
  17: ['宮殿地下施設'],
  18: ['宮城地下隧道'],
  19: ['宮城地下施設'],
  20: ['東西線九段下工区における'],
  21: ['8・9号連絡側線と'],
  22: ['小石川方面'],
  23: ['平成4年異線進入事案の'],
  24: ['有楽町線桜田門駅', '新木場方本線'],
};

function unit(text) {
  const span = document.createElement('span');
  span.className = 'unit';
  span.textContent = text;
  return span;
}

function groupStart(element, starts) {
  if (!element || element.childElementCount) return;
  const text = element.textContent;
  const prefix = starts.join('');
  if (!text.startsWith(prefix)) return;
  element.replaceChildren(...starts.map(unit), unit(text.slice(prefix.length)));
}

// Only wrap text nodes. Keep Markdown breaks, emphasis and the exact
// paragraph text that the reader uses to locate each figure.
const measurement = /(8・9号|\d+時\d+分|\d+(?:[.,]\d+)?(?:mm|フレーム|秒間|系|両|番線))/;

export function typeset(transcript, number) {
  const starts = titleStarts[number];
  if (starts) groupStart(transcript.querySelector('.document-title'), starts);

  if (number === 2 || number === 3) {
    for (const p of transcript.querySelectorAll(':scope > p')) {
      if (p.textContent.startsWith('「')) p.classList.add('speech');
    }
  }
  if (number === 15) {
    const heading = transcript.querySelector('h3:not(.document-title)');
    if (heading?.textContent === '翻刻') {
      for (let p = heading.nextElementSibling; p?.tagName === 'P'; p = p.nextElementSibling) {
        p.classList.add('copy');
      }
    }
  }
  if (number === 8) {
    for (const cell of transcript.querySelectorAll('table:nth-of-type(2) td:first-child')) {
      const [date, year] = cell.textContent.split(/(?=（\d{4}年）$)/);
      if (year) groupStart(cell, [date]);
    }
    groupStart(transcript.querySelector('table:nth-of-type(2) tbody tr:last-child td:last-child'), ['東京地下鉄道、']);
  }

  for (const element of transcript.querySelectorAll('p, td')) {
    for (const node of [...element.childNodes]) {
      if (node.nodeType !== Node.TEXT_NODE) continue;
      const parts = node.data.split(measurement);
      if (parts.length > 1) node.replaceWith(...parts.map((part, i) => i % 2 ? unit(part) : part));
    }
  }
}

// Keep place names and railway terms together in narrow buttons and viewers.
const figureStarts = {
  1: '平成4年異線進入事案・',
  2: '旧第零号線',
  3: '新橋周辺 ',
  4: '江戸城西丸・',
  5: '8・9号連絡側線と',
  6: '小石川方面・',
  7: '桜田門駅 ',
};

export function typesetFigureTitle(node, ref, numbered = true) {
  node.textContent = ref.title;
  const start = figureStarts[ref.id];
  if (start) groupStart(node, [start]);
  if (numbered) node.prepend('図' + ref.id + '　');
}
