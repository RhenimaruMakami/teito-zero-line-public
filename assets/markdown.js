// Render the Markdown conventions used in the manuscript. All source text
// enters as text nodes, including any literal HTML in a future revision.
function inline(parent, line) {
  const marks = /\*\*([^*]+)\*\*|\*([^*]+)\*/g;
  let cursor = 0;
  for (const match of line.matchAll(marks)) {
    parent.append(line.slice(cursor, match.index));
    const emphasis = document.createElement(match[1] ? 'strong' : 'em');
    emphasis.textContent = match[1] ?? match[2];
    parent.append(emphasis);
    cursor = match.index + match[0].length;
  }
  parent.append(line.slice(cursor));
}

function tableCells(line) {
  return line.slice(1, -1).split('|').map((cell) => cell.trim());
}

function makeTable(lines) {
  const table = document.createElement('table');
  const heading = table.createTHead().insertRow();
  for (const value of tableCells(lines[0])) {
    const cell = document.createElement('th');
    cell.scope = 'col';
    inline(cell, value);
    heading.append(cell);
  }
  const body = table.createTBody();
  for (const line of lines.slice(2)) {
    const row = body.insertRow();
    for (const value of tableCells(line)) inline(row.insertCell(), value);
  }
  return table;
}

function kind(line) {
  if (!line.trim()) return 'blank';
  if (/^#{1,6} /.test(line)) return 'heading';
  if (line === '---') return 'separator';
  if (line.startsWith('>')) return 'quote';
  if (line.startsWith('* ')) return 'list';
  if (line.startsWith('|') && line.endsWith('|')) return 'table';
  return 'paragraph';
}

export function renderMarkdown(source, { article = false } = {}) {
  const fragment = document.createDocumentFragment();
  const lines = source.split(/\r?\n/);
  let articleTitle = article;
  for (let index = 0; index < lines.length;) {
    const line = lines[index++];
    const block = kind(line);
    if (block === 'blank') continue;
    if (block === 'heading') {
      const depth = line.indexOf(' ');
      const primary = articleTitle && depth === 3;
      const heading = document.createElement('h' + (article ? depth : Math.min(depth + 2, 6)));
      if (primary) {
        articleTitle = false;
        heading.id = 'document-title';
        heading.className = 'document-title';
        heading.tabIndex = -1;
      }
      inline(heading, line.slice(depth + 1));
      fragment.append(heading);
      continue;
    }
    if (block === 'separator') {
      fragment.append(document.createElement('hr'));
      continue;
    }
    const group = [line];
    while (index < lines.length && kind(lines[index]) === block) group.push(lines[index++]);
    if (block === 'table' && /^\|(?:[ :\-]+\|)+$/.test(group[1] ?? '')) {
      fragment.append(makeTable(group));
    } else if (block === 'quote') {
      const quote = document.createElement('blockquote');
      quote.append(renderMarkdown(group.map((value) => value.replace(/^> ?/, '')).join('\n')));
      fragment.append(quote);
    } else if (block === 'list') {
      const list = document.createElement('ul');
      for (const value of group) {
        const item = document.createElement('li');
        inline(item, value.slice(2));
        list.append(item);
      }
      fragment.append(list);
    } else {
      const paragraph = document.createElement('p');
      group.forEach((value, position) => {
        if (position) paragraph.append(document.createElement('br'));
        inline(paragraph, value.replace(/ {2,}$/, ''));
      });
      fragment.append(paragraph);
    }
  }
  return fragment;
}
