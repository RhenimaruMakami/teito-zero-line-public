import { typeset, typesetFigureTitle } from './typesetting.js';
import { readingPosition, restorePosition, trackPosition } from './position.js';
import { manuscriptUrl, readManuscript } from '../data/documents.js';
import { references, mapSources, palaceSources } from '../data/references.js';
import { createZoomControls } from './diagram.js';
import { renderMarkdown } from './markdown.js';

const byId = (id) => document.getElementById(id);
const numberLabel = (number) => String(number).padStart(2, '0');
const documentHash = (entry) => '#doc-' + numberLabel(entry.number);

history.scrollRestoration = 'manual';

const { chapters, documents, introduction } = await fetch(manuscriptUrl)
  .then((response) => {
    if (!response.ok) throw new Error('Manuscript request failed: ' + response.status);
    return response.text();
  })
  .then(readManuscript)
  .catch((error) => {
    byId('document').textContent = '原稿を読み込めませんでした。ページを再読み込みしてください。';
    byId('document').setAttribute('role', 'alert');
    throw error;
  });

function element(tag, className = '', content = '') {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = content;
  return node;
}

function documentLink(entry, className) {
  const link = element('a', className);
  link.href = documentHash(entry);
  link.dataset.document = entry.number;
  return link;
}

function renderChapterNavigation() {
  byId('chapters').replaceChildren(...chapters.map((chapter) => {
    const firstEntry = documents.find((entry) => entry.chapter === chapter.id);
    const link = documentLink(firstEntry, 'chapter-link');
    link.dataset.chapter = chapter.id;
    link.append(chapter.title
      ? element('span', 'chapter-number', chapter.label)
      : element('span', 'chapter-name', chapter.label));
    if (chapter.title) link.append(element('span', 'chapter-name', chapter.title));
    return link;
  }));
}

function renderIndex() {
  byId('index-content').replaceChildren(...chapters.map((chapter) => {
    const section = element('section', 'index-section');
    const list = element('ol', 'index-list');
    for (const entry of documents.filter((item) => item.chapter === chapter.id)) {
      const item = element('li');
      const link = documentLink(entry, 'index-entry');
      link.append(element('span', 'index-number', entry.label), element('span', '', entry.title));
      item.append(link);
      list.append(item);
    }
    section.append(element('h3', '', chapter.heading), list);
    return section;
  }));
}

function renderDocument(entry) {
  const article = byId('document');
  const transcript = element('div', 'transcript manuscript');
  transcript.append(renderMarkdown(entry.body, { article: true }));
  typeset(transcript, entry.number);
  if (entry.number === 24) transcript.lastElementChild.classList.add('fin');
  article.dataset.type = [1, 4].includes(entry.number) ? 'news' : 'record';
  article.dataset.doc = entry.number;
  article.replaceChildren(element('h2', 'document-number', entry.label), transcript);
}

function renderChapterList(entry) {
  const siblings = documents.filter((item) => item.chapter === entry.chapter);
  byId('chapter-documents').replaceChildren(...siblings.map((item) => {
    const row = element('li');
    const link = documentLink(item, 'chapter-entry');
    link.append(item.label);
    if (item === entry) {
      link.setAttribute('aria-current', 'page');
      link.append(element('span', '', '閲覧中'));
    } else {
      const arrow = element('span', '', '→');
      arrow.setAttribute('aria-hidden', 'true');
      link.append(arrow);
    }
    row.append(link);
    return row;
  }));
}

function renderDocumentNavigation(entry) {
  const index = documents.indexOf(entry);
  const links = [[documents[index - 1], '前の資料', 'previous'], [documents[index + 1], '次の資料', 'next']]
    .filter(([target]) => target)
    .map(([target, direction, className]) => {
      const link = documentLink(target, 'adjacent-document ' + className);
      const arrow = element('span', 'direction-arrow', className === 'next' ? '→' : '←');
      arrow.setAttribute('aria-hidden', 'true');
      const action = target.number === 24 ? '追録へ' : direction;
      link.append(element('span', 'direction-label', action),
        element('span', 'adjacent-title', target.label), arrow);
      link.setAttribute('aria-label', action + '　' + target.label + '　' + target.title);
      return link;
    });
  byId('document-navigation').replaceChildren(...links);
}

// The previous reader also recorded passive encounters with figure 7.
// Carry over only 1–6. In v2, 7 means the inline button was activated.
const progressKey = 'teito-reader:figures-v2';
const saved = sessionStorage.getItem(progressKey);
const reached = new Set(saved ? JSON.parse(saved)
  : JSON.parse(sessionStorage.getItem('teito-reader:figures-v1') || '[]').filter((id) => id !== 7));
const viewer = byId('reference-dialog');
const selector = byId('viewer-select');
const resetZoom = createZoomControls(byId('viewer-stage'));
let available = [];
let selected;
let pending;

function label(ref) {
  return '図' + ref.id + '　' + ref.title;
}

function setImage(image, ref, alt = label(ref)) {
  image.alt = alt;
  image.src = new URL('./figures/' + ref.file + '.png', import.meta.url);
}

// The surrounding button already names the figure. Reuse its approved PNG.
function thumbnail(ref) {
  const image = element('img', 'thumbnail');
  image.decoding = 'async';
  image.draggable = false;
  setImage(image, ref, '');
  return image;
}

function credits(ref) {
  const node = element('div', 'credits');
  const sources = ref.id === 4 ? palaceSources : [1, 2, 6].includes(ref.id) ? mapSources : [];
  if (!sources.length) return node;
  node.append(ref.id === 4 ? '地上配置の参考　' : '出典（加工）　');
  sources.forEach(([name, url], index) => {
    const link = element('a', '', name);
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener';
    if (index) node.append(' ／ ');
    node.append(link);
  });
  return node;
}

function populateChoices(choices, select) {
  choices.replaceChildren();
  if (available.length < 2) return;
  for (const item of available) {
    const button = element('button', 'reference-option', '図' + item.id);
    button.value = item.id;
    button.setAttribute('aria-label', label(item));
    button.prepend(thumbnail(item));
    button.addEventListener('click', () => select(item));
    choices.append(button);
  }
}

function renderChoices(ref) {
  populateChoices(byId('reference-choices'), selectReference);
  populateChoices(byId('viewer-choices'), displaySheet);
  const list = byId('chapter-list');
  // Let a keyboard user finish navigating the list before replacing it.
  list.hidden = Boolean(ref) && !list.contains(document.activeElement);
  byId('reference-card').hidden = !ref;
  byId('open-reference').hidden = !ref;
  if (ref) selectReference(ref);
  else {
    selected = null;
    byId('expand-reference').removeAttribute('aria-label');
    byId('reference-image').removeAttribute('src');
    byId('reference-image').alt = '';
    byId('reference-caption').textContent = '';
    byId('reference-credits').replaceChildren();
  }
}

byId('chapter-list').addEventListener('focusout', (event) => {
  if (selected && !event.currentTarget.contains(event.relatedTarget)) event.currentTarget.hidden = true;
});

// Keep the side panel for comparison without duplicating a sheet that
// is already on screen. The side panel's controls and sources stay usable.
const visibleFraction = 0.5;
let visibleSheet;
const sheetObserver = new IntersectionObserver((entries) => {
  for (const entry of entries) {
    if (!entry.target.isConnected) continue;
    visibleSheet = entry.intersectionRatio >= visibleFraction ? entry.target : null;
  }
  syncSideImage();
}, { threshold: visibleFraction, rootMargin: '-58px 0px 0px' });

function syncSideImage() {
  const image = byId('reference-image');
  image.hidden = visibleSheet?.src === image.src;
}

function selectReference(ref) {
  selected = ref;
  for (const button of document.querySelectorAll('.reference-option')) {
    button.setAttribute('aria-pressed', String(Number(button.value) === ref.id));
  }
  setImage(byId('reference-image'), ref);
  syncSideImage();
  byId('expand-reference').setAttribute('aria-label', label(ref) + 'を拡大して見る');
  typesetFigureTitle(byId('reference-caption'), ref);
  byId('reference-credits').replaceChildren(credits(ref));
}

function displaySheet(ref) {
  selectReference(ref);
  typesetFigureTitle(byId('reference-dialog-title'), ref);
  selector.value = ref.id;
  setImage(byId('viewer-image'), ref);
  byId('viewer-credits').replaceChildren(credits(ref));
  resetZoom();
}

function openReference(opener, ref) {
  selector.replaceChildren(...available.map((item) => new Option('図' + item.id, item.id)));
  selector.hidden = available.length < 2;
  openDialog(viewer, opener);
  displaySheet(ref);
}

selector.addEventListener('change', () => {
  displaySheet(available.find((ref) => ref.id === Number(selector.value)));
});
for (const id of ['open-reference', 'expand-reference']) {
  byId(id).addEventListener('click', (event) => openReference(event.currentTarget, selected));
}

function labelButton(button, ref) {
  if (button.hasAttribute('aria-label')) return;
  button.querySelector('b').textContent = '図' + ref.id;
  typesetFigureTitle(button.querySelector('.figure-name'), ref, false);
  button.setAttribute('aria-label', label(ref) + 'を開く');
}

function unlockReference(ref) {
  // Do not create an image until the reader has reached the figure and,
  // for the first encounter with figure 7, activated its inline button.
  const { button } = pending;
  const sheet = button.querySelector('.figure-sheet');
  const image = element('img');
  image.draggable = false;
  setImage(image, ref);
  sheet.append(image);
  sheet.hidden = false;
  sheetObserver.observe(image);
  button.querySelector('.figure-action span').textContent = '拡大';
  button.setAttribute('aria-label', label(ref) + 'を拡大して見る');
  pending = null;
  reached.add(ref.id);
  sessionStorage.setItem(progressKey, JSON.stringify([...reached]));
  available.push(ref);
  renderChoices(ref);
}

function revealReference() {
  if (!pending || openDialogState) return;
  const { button, ref } = pending;
  if (button.getBoundingClientRect().top >= window.innerHeight) return;
  labelButton(button, ref);
  if (ref.id === 7 && !reached.has(7)) return;
  unlockReference(ref);
}

function prepareReferences(entry) {
  sheetObserver.disconnect();
  visibleSheet = null;
  byId('reference-image').hidden = false;

  // Revisit links require an actual encounter, even after a jump via the index.
  // On the original page always wait for its paragraph again (especially #24).
  pending = null;
  available = references.filter((ref) => reached.has(ref.id) && ref.related.includes(entry.number));
  renderChoices(available[0]);
  selector.replaceChildren();
  byId('reference-dialog-title').textContent = '参考図';
  byId('viewer-image').removeAttribute('src');
  byId('viewer-image').alt = '';
  byId('viewer-credits').replaceChildren();

  const ref = references.find((item) => item.first === entry.number);
  if (!ref) return;
  const paragraph = [...document.querySelectorAll('.transcript > p')].find((p) => p.textContent === ref.after);
  if (!paragraph) return;
  const button = byId('figure-button').content.firstElementChild.cloneNode(true);
  // Reserve the sheet's dimensions before restoring the reading position.
  // Only the first manual opening has a compact, text-only button.
  button.querySelector('.figure-sheet').hidden = ref.id === 7 && !reached.has(7);
  button.addEventListener('focus', () => requestAnimationFrame(revealReference));
  button.addEventListener('click', () => {
    if (pending?.button === button) {
      labelButton(button, ref);
      unlockReference(ref);
    }
    openReference(button, ref);
  });
  paragraph.after(button);
  pending = { ref, button };
  // Wait for history restoration or document navigation to finish scrolling.
  requestAnimationFrame(revealReference);
}

window.addEventListener('scroll', revealReference, { passive: true });
new ResizeObserver(revealReference).observe(byId('main'));

function entryFromLocation() {
  return documents.find((entry) => documentHash(entry) === location.hash) ?? documents[0];
}

let currentEntry;

function renderReader(entry) {
  currentEntry = entry;
  const chapter = chapters.find((chapter) => chapter.id === entry.chapter);
  for (const link of byId('chapters').querySelectorAll('a')) {
    if (link.dataset.chapter === entry.chapter) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  }
  for (const link of byId('index-content').querySelectorAll('a')) {
    if (Number(link.dataset.document) === entry.number) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  const name = element('span', 'section-name');
  name.append(element('b', '', chapter.label));
  if (chapter.title) name.append(element('span', '', chapter.title));
  byId('chapter-position').replaceChildren(name,
    element('span', 'page-count', numberLabel(entry.number) + ' / ' + documents.length));
  renderDocument(entry);
  renderChapterList(entry);
  renderDocumentNavigation(entry);
  prepareReferences(entry);
  document.title = entry.label + ' ' + entry.title + '｜帝都地下鉄第零号線';
}

function focusDocument() {
  byId('document-title').focus({ preventScroll: true });
  byId('document').scrollIntoView({ block: 'start' });
}

let openDialogState;
let historyKey;

function createHistoryKey() {
  return 'teito-reader:' + crypto.getRandomValues(new Uint32Array(4)).join('-');
}

function saveReadingPosition() {
  const position = openDialogState?.position ?? readingPosition();
  const compact = bannerToggle.getAttribute('aria-expanded') === 'false';
  sessionStorage.setItem(historyKey, JSON.stringify({ ...position, compact }));
}

function restoreReadingPosition() {
  const position = JSON.parse(sessionStorage.getItem(historyKey));
  if (!position) return false;
  setBannerCompact(position.compact);
  restorePosition(position);
  return true;
}

function goToDocument(hash) {
  if (location.hash !== hash) {
    saveReadingPosition();
    historyKey = createHistoryKey();
    history.pushState({ readerKey: historyKey }, '', hash);
    const entry = entryFromLocation();
    renderReader(entry);
  } else {
    renderReader(currentEntry);
  }
  focusDocument();
}

function openDialog(dialog, opener) {
  if (openDialogState) return;
  openDialogState = {
    dialog, opener, position: readingPosition(), destination: null,
  };
  document.documentElement.classList.add('dialog-open');
  dialog.showModal();
}

for (const dialog of document.querySelectorAll('dialog')) {
  dialog.querySelector('.close-button').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    if (openDialogState?.dialog !== dialog) return;
    const { opener, position, destination } = openDialogState;
    openDialogState = undefined;
    document.documentElement.classList.remove('dialog-open');
    // The reference launcher changes between the phone and desktop layouts.
    const target = opener.getClientRects().length ? opener
      : byId('open-reference').getClientRects().length ? byId('open-reference') : byId('expand-reference');
    target.focus({ preventScroll: true });
    restorePosition(position);
    if (position.width !== innerWidth && target.matches('.figure-link')) {
      const rect = target.getBoundingClientRect();
      if (rect.top < document.querySelector('.section-line').offsetHeight || rect.bottom > innerHeight) {
        target.scrollIntoView({ block: 'center' });
      }
    }
    if (destination) goToDocument(destination);
    else revealReference();
  });
}

for (const button of document.querySelectorAll('[data-open-index]')) {
  button.addEventListener('click', () => {
    const keyboard = button.matches(':focus-visible');
    openDialog(byId('index-dialog'), button);
    const current = byId('index-content').querySelector('[aria-current]');
    if (keyboard) current.focus({ preventScroll: true });
    current.scrollIntoView({ block: 'center' });
  });
}
byId('open-about').addEventListener('click', (event) => openDialog(byId('about-dialog'), event.currentTarget));
document.querySelector('.skip-link').addEventListener('click', (event) => {
  event.preventDefault();
  focusDocument();
});

document.addEventListener('click', (event) => {
  const link = event.target.closest('a[data-document]');
  if (!link || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  if (openDialogState?.dialog.id === 'index-dialog') {
    openDialogState.destination = link.hash;
    openDialogState.dialog.close();
  } else {
    goToDocument(link.hash);
  }
});

const bannerToggle = byId('toggle-hero');
function setBannerCompact(compact) {
  bannerToggle.setAttribute('aria-expanded', String(!compact));
  bannerToggle.querySelector('span').textContent = compact ? '表紙を開く' : '表紙を畳む';
  bannerToggle.closest('.hero').classList.toggle('is-compact', compact);
  byId('hero-details').hidden = compact;
  byId('register').hidden = compact;
}

bannerToggle.addEventListener('click', () => {
  setBannerCompact(bannerToggle.getAttribute('aria-expanded') === 'true');
});

renderChapterNavigation();
renderIndex();
byId('manuscript-introduction').append(renderMarkdown(introduction));
renderReader(entryFromLocation());
bannerToggle.hidden = false;

historyKey = history.state?.readerKey;
if (historyKey) {
  restoreReadingPosition();
} else {
  historyKey = createHistoryKey();
  history.replaceState({ readerKey: historyKey }, '');
}

window.addEventListener('popstate', (event) => {
  // The old document is still on screen even though the browser has changed entries.
  saveReadingPosition();
  if (openDialogState) {
    openDialogState.dialog.close();
    openDialogState = undefined;
    document.documentElement.classList.remove('dialog-open');
  }

  historyKey = event.state?.readerKey;
  if (!historyKey) {
    historyKey = createHistoryKey();
    history.replaceState({ readerKey: historyKey }, '');
  }
  const entry = entryFromLocation();
  if (entry !== currentEntry) renderReader(entry);
  if (!restoreReadingPosition()) focusDocument();
});

window.addEventListener('pagehide', saveReadingPosition);

trackPosition(() => !openDialogState);
window.addEventListener('resize', () => requestAnimationFrame(revealReference));
