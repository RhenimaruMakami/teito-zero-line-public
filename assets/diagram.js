// The stage always starts with the full 4:3 sheet in view. Offsets are
// measured from its centre in CSS pixels, independently of the PNG size.
export function createZoomControls(stage) {
  const image = stage.querySelector('img');
  const level = document.getElementById('zoom-level');
  const pointers = new Map();
  let previousWidth = 0;
  let scale = 1;
  let x = 0;
  let y = 0;

  function draw() {
    const width = Math.min(stage.clientWidth, stage.clientHeight * 4 / 3);
    if (previousWidth && width !== previousWidth) {
      x *= width / previousWidth;
      y *= width / previousWidth;
    }
    previousWidth = width;
    const limitX = Math.max(0, (width * scale - stage.clientWidth) / 2);
    const limitY = Math.max(0, (width * .75 * scale - stage.clientHeight) / 2);
    x = Math.max(-limitX, Math.min(limitX, x));
    y = Math.max(-limitY, Math.min(limitY, y));
    image.style.width = width + 'px';
    image.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + scale + ')';
    stage.classList.toggle('zoomed', scale > 1);
    const percent = Math.round(scale * 100) + '%';
    if (level.value !== percent) level.value = percent;
  }

  function zoom(factor, from = { x: 0, y: 0 }, to = from) {
    const next = Math.max(1, Math.min(12, scale * factor));
    x = to.x + (x - from.x) * next / scale;
    y = to.y + (y - from.y) * next / scale;
    scale = next;
    draw();
  }

  function reset() {
    pointers.clear();
    scale = 1;
    draw();
  }

  function gesture() {
    const [a, b = a] = pointers.values();
    const rect = stage.getBoundingClientRect();
    return {
      x: (a.clientX + b.clientX - rect.width) / 2 - rect.left,
      y: (a.clientY + b.clientY - rect.height) / 2 - rect.top,
      distance: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) || 1,
    };
  }

  stage.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || pointers.size >= 2) return;
    stage.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, event);
  });
  stage.addEventListener('pointermove', (event) => {
    if (!pointers.has(event.pointerId)) return;
    const before = gesture();
    pointers.set(event.pointerId, event);
    const after = gesture();
    zoom(after.distance / before.distance, before, after);
  });
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    stage.addEventListener(name, (event) => pointers.delete(event.pointerId));
  }
  stage.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    switch (event.key) {
      case '+': case '=': zoom(1.5); break;
      case '-': zoom(1 / 1.5); break;
      case '0': reset(); break;
      case 'ArrowLeft': x += 60; break;
      case 'ArrowRight': x -= 60; break;
      case 'ArrowUp': y += 60; break;
      case 'ArrowDown': y -= 60; break;
      default: return;
    }
    event.preventDefault();
    draw();
  });
  document.getElementById('zoom-in').addEventListener('click', () => zoom(1.5));
  document.getElementById('zoom-out').addEventListener('click', () => zoom(1 / 1.5));
  document.getElementById('zoom-reset').addEventListener('click', reset);
  new ResizeObserver(draw).observe(stage);
  return reset;
}
