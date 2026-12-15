// Use the same paragraph or table row when a new viewport reflows the text.
// Keep the exact pixel position for an unchanged layout and older histories.
const blocks = () => document.querySelectorAll(
  '#document > h2, .transcript > :not(table), .transcript tr, #document-navigation',
);
const guide = () => Math.max(90, innerHeight / 3);

export function readingPosition() {
  const article = document.getElementById('document');
  const position = { scrollY, width: innerWidth, doc: article.dataset.doc };
  if (!scrollY) return position;
  if (scrollY + innerHeight >= document.documentElement.scrollHeight - 2) {
    position.bottom = true;
    return position;
  }
  const inset = parseFloat(getComputedStyle(article).scrollMarginTop);
  if (Math.abs(article.getBoundingClientRect().top - document.querySelector('.section-line').offsetHeight - inset) < 2) {
    position.atHeading = true;
    return position;
  }
  const line = guide();
  const items = blocks();
  for (let i = 0; i < items.length; i++) {
    const rect = items[i].getBoundingClientRect();
    if (rect.bottom < line) continue;
    position.index = i;
    position.fraction = Math.max(0, (line - rect.top) / Math.max(1, rect.height));
    break;
  }
  return position;
}

export function restorePosition(position) {
  let top = position.scrollY;
  if (position.width && position.width !== innerWidth) {
    if (position.atHeading) {
      document.getElementById('document').scrollIntoView({ block: 'start' });
      return;
    }
    const item = blocks()[position.index];
    if (position.bottom) top = document.documentElement.scrollHeight;
    else if (item) {
      const rect = item.getBoundingClientRect();
      top = scrollY + rect.top + rect.height * position.fraction - guide();
    }
  }
  window.scrollTo(0, top);
}

export function trackPosition(canTrack) {
  let last = readingPosition();
  window.addEventListener('scroll', () => {
    if (canTrack() && last.width === innerWidth) last = readingPosition();
  }, { passive: true });
  window.addEventListener('resize', () => {
    if (canTrack() && last.doc === document.getElementById('document').dataset.doc) {
      if (last.width !== innerWidth) restorePosition(last);
    }
    last = readingPosition();
  });
}
