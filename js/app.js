// // Estat centralitzat de la interfície
// const state = {
//   mode: 'select', // 'select' | 'draw'
//   selectedItem: null,
//   isDraggingItem: false,
//   dragOffset: { x: 0, y: 0 },
//   isDrawing: false,
//   drawStart: { x: 0, y: 0 },
//   cursorCoords: { x: 0, y: 0 },
//   zoom: 1,
//   topZIndex: 10
// };

// // Referències al DOM
// const boardViewport = document.querySelector('.board-viewport');
// const board = document.getElementById('planogram-board');
// const canvas = document.getElementById('zones-canvas');
// const ctx = canvas.getContext('2d');
// const statusBar = document.getElementById('status-bar');
// const contextMenu = document.getElementById('context-menu');

// const btnSelect = document.getElementById('btn-mode-select');
// const btnDraw = document.getElementById('btn-mode-draw');
// const btnClear = document.getElementById('btn-clear-canvas');
// const btnSave = document.getElementById('btn-save');
// const btnExport = document.getElementById('btn-export');

// // Ajust inicial de resolució del canvas
// function resizeCanvas() {
//   canvas.width = board.clientWidth;
//   canvas.height = board.clientHeight;
// }
// window.addEventListener('resize', resizeCanvas);
// resizeCanvas();

// // --- PAS 1: Coordenades relatives (ajustades al zoom) i monitoratge ---

// function getBoardCoords(e) {
//   // TODO: Retornar { x, y } arrodonits relatius a #planogram-board tenint en compte state.zoom
// }

// TODO: Actualitzar state.cursorCoords en moure el punter pel tauler

// --- PAS 2: Drag & Drop des del catàleg ---
// TODO: Configurar dragstart a .catalog-item, dragover / drop a board i createPlacedItem(data, x, y)

// --- PAS 3: Selecció i moviment lliure (Pointer Events) ---
// TODO: Gestionar pointerdown, pointermove i pointerup per moure .placed-item

// --- PAS 4: Control per teclat (Keyboard Events) ---
// TODO: Moure amb fletxes (+ Shift per salts de 10px) i esborrar amb Delete/Backspace

// --- PAS 5: Dibuix en Canvas i requestAnimationFrame ---
// TODO: Canvi de modes, dibuix de rectangles amb previsualització, etiquetatge i bucle rAF

// --- PAS 6: ResizeObserver (facings) i WheelEvent (Zoom) ---
// TODO: Observar amplada de .placed-item i implementar Ctrl + Roda del ratolí

// --- PAS 7: Menú contextual personalitzat (contextmenu) ---
// TODO: Mostrar #context-menu amb clic dret i implementar duplicar, portar al davant i eliminar

// --- PAS 8: Importació d'imatges locals (dataTransfer.files + ObjectURL) ---
// TODO: Suportar arrossegar fitxers d'imatge des de l'escriptori al drop del board

// --- PAS 9: Persistència (localStorage), beforeunload i Exportació PNG ---
// TODO: Avís de sortida, desar/carregar estat i exportar composició a PNG

// Estat centralitzat de la interfície
const state = {
  mode: 'select', // 'select' | 'draw'
  selectedItem: null,
  isDraggingItem: false,
  dragOffset: { x: 0, y: 0 },
  isDrawing: false,
  drawStart: { x: 0, y: 0 },
  cursorCoords: { x: 0, y: 0 },
  zoom: 1,
  topZIndex: 10,
  zones: [],   // rectangles dibuixats al canvas (PAS 5)
  dirty: false // hi ha canvis sense desar? (PAS 9)
};

// Referències al DOM
const boardViewport = document.querySelector('.board-viewport');
const board = document.getElementById('planogram-board');
const canvas = document.getElementById('zones-canvas');
const ctx = canvas.getContext('2d');
const statusBar = document.getElementById('status-bar');
const contextMenu = document.getElementById('context-menu');

const btnSelect = document.getElementById('btn-mode-select');
const btnDraw = document.getElementById('btn-mode-draw');
const btnClear = document.getElementById('btn-clear-canvas');
const btnSave = document.getElementById('btn-save');
const btnExport = document.getElementById('btn-export');

// Ajust inicial de resolució del canvas
function resizeCanvas() {
  canvas.width = board.clientWidth;
  canvas.height = board.clientHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

function markDirty() {
  state.dirty = true;
}

// --- PAS 1: Coordenades relatives (ajustades al zoom) i monitoratge ---

function getBoardCoords(e) {
  const rect = board.getBoundingClientRect();
  return {
    x: Math.round((e.clientX - rect.left) / state.zoom),
    y: Math.round((e.clientY - rect.top) / state.zoom)
  };
}

function updateStatusBar() {
  const name = state.selectedItem ? state.selectedItem.dataset.label : 'Cap';
  statusBar.textContent =
    `Coords: X: ${state.cursorCoords.x}, Y: ${state.cursorCoords.y} | ` +
    `Zoom: ${Math.round(state.zoom * 100)}% | Seleccionat: ${name}`;
}

board.addEventListener('pointermove', (e) => {
  state.cursorCoords = getBoardCoords(e);
  updateStatusBar();
});

// --- Funcions comunes d'elements col·locats ---

// Observador de mida (PAS 6): calcula els "facings" segons l'amplada
const resizeObserver = new ResizeObserver((entries) => {
  for (const entry of entries) {
    updateFacings(entry.target);
  }
});

function updateFacings(item) {
  const facings = Math.max(1, Math.round(item.offsetWidth / 55));
  item.dataset.facings = facings;
  item.textContent = `${item.dataset.label} ×${facings}`;
}

function selectItem(item) {
  if (state.selectedItem) state.selectedItem.classList.remove('selected');
  state.selectedItem = item;
  if (item) item.classList.add('selected');
  updateStatusBar();
}

// (x, y) és el centre on es vol col·locar l'element
function createPlacedItem(data, x, y, options = {}) {
  const item = document.createElement('div');
  item.className = 'placed-item';
  item.dataset.type = data.type || '';
  item.dataset.color = data.color || '#64748b';
  item.dataset.label = data.label || data.type || 'Element';
  item.style.backgroundColor = item.dataset.color;

  if (data.image) {
    item.dataset.image = data.image;
    item.style.backgroundImage = `url("${data.image}")`;
  }

  item.style.left = Math.max(0, x - 55) + 'px';
  item.style.top = Math.max(0, y - 30) + 'px';
  item.style.zIndex = ++state.topZIndex;

  board.appendChild(item);
  updateFacings(item);
  resizeObserver.observe(item);

  if (!options.silent) {
    selectItem(item);
    markDirty();
  }
  return item;
}

function removeItem(item) {
  resizeObserver.unobserve(item);
  if (state.selectedItem === item) selectItem(null);
  item.remove();
  markDirty();
}

// --- PAS 2: Drag & Drop des del catàleg ---

document.querySelectorAll('.catalog-item').forEach((el) => {
  el.addEventListener('dragstart', (e) => {
    const data = {
      type: el.dataset.type,
      color: el.dataset.color,
      label: el.textContent.trim()
    };
    e.dataTransfer.setData('application/json', JSON.stringify(data));
    e.dataTransfer.effectAllowed = 'copy';
  });
});

board.addEventListener('dragover', (e) => {
  e.preventDefault(); // necessari perquè el drop funcioni
  e.dataTransfer.dropEffect = 'copy';
});

board.addEventListener('drop', (e) => {
  e.preventDefault();
  const { x, y } = getBoardCoords(e);

  // PAS 8: fitxers arrossegats des de l'escriptori
  if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
    handleFiles(e.dataTransfer.files, x, y);
    return;
  }

  const raw = e.dataTransfer.getData('application/json');
  if (!raw) return;
  createPlacedItem(JSON.parse(raw), x, y);
});

// --- PAS 3: Selecció i moviment lliure (Pointer Events) ---

board.addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return; // només clic esquerre

  // PAS 5: mode dibuix
  if (state.mode === 'draw') {
    state.isDrawing = true;
    state.drawStart = getBoardCoords(e);
    board.setPointerCapture(e.pointerId);
    return;
  }

  const item = e.target.closest('.placed-item');
  if (!item) {
    selectItem(null);
    return;
  }

  // Cantonada inferior dreta = control de redimensionat (CSS resize)
  const r = item.getBoundingClientRect();
  if (e.clientX > r.right - 16 && e.clientY > r.bottom - 16) return;

  selectItem(item);
  const c = getBoardCoords(e);
  state.dragOffset = { x: c.x - item.offsetLeft, y: c.y - item.offsetTop };
  state.isDraggingItem = true;
  item.setPointerCapture(e.pointerId);
});

board.addEventListener('pointermove', (e) => {
  if (!state.isDraggingItem || !state.selectedItem) return;
  const c = getBoardCoords(e);
  state.selectedItem.style.left = Math.max(0, c.x - state.dragOffset.x) + 'px';
  state.selectedItem.style.top = Math.max(0, c.y - state.dragOffset.y) + 'px';
});

function endPointerAction(e) {
  if (state.isDraggingItem) {
    state.isDraggingItem = false;
    markDirty();
  }
  if (state.isDrawing) {
    state.isDrawing = false;
    finishZone(getBoardCoords(e));
  }
}
board.addEventListener('pointerup', endPointerAction);
board.addEventListener('pointercancel', () => {
  state.isDraggingItem = false;
  state.isDrawing = false;
});

// --- PAS 4: Control per teclat (Keyboard Events) ---

document.addEventListener('keydown', (e) => {
  const item = state.selectedItem;
  if (!item) return;

  const step = e.shiftKey ? 10 : 1;

  switch (e.key) {
    case 'ArrowLeft':
      item.style.left = Math.max(0, item.offsetLeft - step) + 'px';
      break;
    case 'ArrowRight':
      item.style.left = item.offsetLeft + step + 'px';
      break;
    case 'ArrowUp':
      item.style.top = Math.max(0, item.offsetTop - step) + 'px';
      break;
    case 'ArrowDown':
      item.style.top = item.offsetTop + step + 'px';
      break;
    case 'Delete':
    case 'Backspace':
      removeItem(item);
      break;
    default:
      return;
  }
  e.preventDefault();
  markDirty();
});

// --- PAS 5: Dibuix en Canvas i requestAnimationFrame ---

function setMode(mode) {
  state.mode = mode;
  btnSelect.classList.toggle('active', mode === 'select');
  btnDraw.classList.toggle('active', mode === 'draw');
  board.style.cursor = mode === 'draw' ? 'crosshair' : '';
  if (mode === 'draw') selectItem(null);
}
btnSelect.addEventListener('click', () => setMode('select'));
btnDraw.addEventListener('click', () => setMode('draw'));

btnClear.addEventListener('click', () => {
  state.zones.length = 0;
  markDirty();
});

function normalizeRect(a, b) {
  return {
    x: Math.min(a.x, b.x),
    y: Math.min(a.y, b.y),
    w: Math.abs(a.x - b.x),
    h: Math.abs(a.y - b.y)
  };
}

function finishZone(end) {
  const rect = normalizeRect(state.drawStart, end);
  if (rect.w < 5 || rect.h < 5) return; // massa petita
  const label = prompt('Nom de la zona:', `Zona ${state.zones.length + 1}`);
  if (label === null) return;
  state.zones.push({ ...rect, label: label || `Zona ${state.zones.length + 1}` });
  markDirty();
}

function drawZone(z, preview = false) {
  ctx.fillStyle = preview ? 'rgba(37, 99, 235, 0.10)' : 'rgba(37, 99, 235, 0.18)';
  ctx.strokeStyle = '#2563eb';
  ctx.lineWidth = 2;
  ctx.setLineDash(preview ? [6, 4] : []);
  ctx.fillRect(z.x, z.y, z.w, z.h);
  ctx.strokeRect(z.x, z.y, z.w, z.h);
  ctx.setLineDash([]);
  if (z.label) {
    ctx.fillStyle = '#1e3a8a';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText(z.label, z.x + 6, z.y + 18);
  }
}

function renderLoop() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  state.zones.forEach((z) => drawZone(z));
  if (state.isDrawing) {
    drawZone(normalizeRect(state.drawStart, state.cursorCoords), true);
  }
  requestAnimationFrame(renderLoop);
}
requestAnimationFrame(renderLoop);

// --- PAS 6: ResizeObserver (facings) i WheelEvent (Zoom) ---
// (el ResizeObserver està definit més amunt: resizeObserver / updateFacings)

boardViewport.addEventListener(
  'wheel',
  (e) => {
    if (!e.ctrlKey) return; // sense Ctrl, scroll normal
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.1 : -0.1;
    state.zoom = Math.min(2, Math.max(0.5, Math.round((state.zoom + delta) * 10) / 10));
    board.style.transform = `scale(${state.zoom})`;
    updateStatusBar();
  },
  { passive: false } // necessari per poder fer preventDefault
);

// --- PAS 7: Menú contextual personalitzat (contextmenu) ---

let menuTarget = null;

function hideMenu() {
  contextMenu.hidden = true;
  menuTarget = null;
}

board.addEventListener('contextmenu', (e) => {
  const item = e.target.closest('.placed-item');
  if (!item) {
    hideMenu();
    return;
  }
  e.preventDefault();
  menuTarget = item;
  selectItem(item);
  contextMenu.style.left = e.clientX + 'px';
  contextMenu.style.top = e.clientY + 'px';
  contextMenu.hidden = false;
});

contextMenu.addEventListener('click', (e) => {
  const action = e.target.dataset.action;
  if (!action || !menuTarget) return;

  if (action === 'duplicate') {
    const cx = menuTarget.offsetLeft + menuTarget.offsetWidth / 2 + 20;
    const cy = menuTarget.offsetTop + menuTarget.offsetHeight / 2 + 20;
    const copy = createPlacedItem(
      {
        type: menuTarget.dataset.type,
        color: menuTarget.dataset.color,
        label: menuTarget.dataset.label,
        image: menuTarget.dataset.image
      },
      cx,
      cy
    );
    copy.style.width = menuTarget.offsetWidth + 'px';
  } else if (action === 'front') {
    menuTarget.style.zIndex = ++state.topZIndex;
    markDirty();
  } else if (action === 'delete') {
    removeItem(menuTarget);
  }
  hideMenu();
});

document.addEventListener('pointerdown', (e) => {
  if (!contextMenu.contains(e.target)) hideMenu();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') hideMenu();
});

// --- PAS 8: Importació d'imatges locals (dataTransfer.files + ObjectURL) ---

function handleFiles(files, x, y) {
  let i = 0;
  for (const file of files) {
    if (!file.type.startsWith('image/')) continue;
    const url = URL.createObjectURL(file);
    createPlacedItem(
      { type: 'Imatge', color: '#64748b', label: file.name, image: url },
      x + i * 20,
      y + i * 20
    );
    i++;
  }
}

// Evita que el navegador obri la imatge si es deixa fora del tauler
window.addEventListener('dragover', (e) => e.preventDefault());
window.addEventListener('drop', (e) => e.preventDefault());

// --- PAS 9: Persistència (localStorage), beforeunload i Exportació PNG ---

window.addEventListener('beforeunload', (e) => {
  if (!state.dirty) return;
  e.preventDefault();
  e.returnValue = '';
});

function saveState() {
  const items = [...board.querySelectorAll('.placed-item')].map((it) => ({
    type: it.dataset.type,
    color: it.dataset.color,
    label: it.dataset.label,
    // Els ObjectURL (blob:) no sobreviuen a una recàrrega
    image: it.dataset.image && !it.dataset.image.startsWith('blob:') ? it.dataset.image : null,
    left: it.offsetLeft,
    top: it.offsetTop,
    width: it.offsetWidth,
    zIndex: Number(it.style.zIndex) || 0
  }));
  const data = { items, zones: state.zones, zoom: state.zoom, topZIndex: state.topZIndex };
  localStorage.setItem('planogram-state', JSON.stringify(data));
  state.dirty = false;
}

function loadState() {
  try {
    const raw = localStorage.getItem('planogram-state');
    if (!raw) return;
    const data = JSON.parse(raw);

    state.topZIndex = data.topZIndex || 10;
    state.zoom = data.zoom || 1;
    board.style.transform = `scale(${state.zoom})`;

    (data.zones || []).forEach((z) => state.zones.push(z));

    (data.items || []).forEach((d) => {
      const item = createPlacedItem(d, 0, 0, { silent: true });
      item.style.left = d.left + 'px';
      item.style.top = d.top + 'px';
      item.style.width = d.width + 'px';
      item.style.zIndex = d.zIndex;
    });
    updateStatusBar();
  } catch (err) {
    console.error('No s\'ha pogut carregar l\'estat desat:', err);
  }
  state.dirty = false;
}

btnSave.addEventListener('click', () => {
  saveState();
  const old = btnSave.textContent;
  btnSave.textContent = 'Desat ✓';
  setTimeout(() => (btnSave.textContent = old), 1200);
});

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

async function exportPNG() {
  const out = document.createElement('canvas');
  out.width = board.clientWidth;
  out.height = board.clientHeight;
  const c = out.getContext('2d');

  // Fons
  c.fillStyle = '#ffffff';
  c.fillRect(0, 0, out.width, out.height);

  // Zones (estan per sota dels elements)
  c.drawImage(canvas, 0, 0);

  // Elements, ordenats per z-index
  const items = [...board.querySelectorAll('.placed-item')].sort(
    (a, b) => (Number(a.style.zIndex) || 0) - (Number(b.style.zIndex) || 0)
  );

  for (const it of items) {
    const x = it.offsetLeft;
    const y = it.offsetTop;
    const w = it.offsetWidth;
    const h = it.offsetHeight;

    c.save();
    c.beginPath();
    c.roundRect(x, y, w, h, 6);
    c.clip();
    c.fillStyle = it.dataset.color;
    c.fillRect(x, y, w, h);

    if (it.dataset.image) {
      try {
        const img = await loadImage(it.dataset.image);
        const s = Math.max(w / img.width, h / img.height);
        const dw = img.width * s;
        const dh = img.height * s;
        c.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
      } catch (err) {
        /* imatge no disponible: es deixa el color de fons */
      }
    }
    c.restore();

    c.fillStyle = '#ffffff';
    c.font = '600 13px system-ui, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(it.textContent, x + w / 2, y + h / 2, w - 12);
  }

  out.toBlob((blob) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'planograma.png';
    a.click();
    URL.revokeObjectURL(url);
  }, 'image/png');
}
btnExport.addEventListener('click', exportPNG);

// Càrrega inicial de l'estat desat
loadState();