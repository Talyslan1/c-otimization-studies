/* ============================================================
   Deck navigation + live compiler / benchmark demo
   ============================================================ */

const slides = Array.from(document.querySelectorAll('.slide'));
const viewport = document.getElementById('viewport');
const prevBtn = document.getElementById('prevBtn');
const nextBtn = document.getElementById('nextBtn');
const counter = document.getElementById('slideCounter');
const progressBar = document.getElementById('progressBar');
const dotNav = document.getElementById('dotNav');
const notesDrawer = document.getElementById('notesDrawer');
const notesBody = document.getElementById('notesBody');
const notesTitle = document.getElementById('notesTitle');
const notesBtn = document.getElementById('notesBtn');
const notesClose = document.getElementById('notesClose');
const footerLabel = document.getElementById('footerLabel');
let current = -1;
const FOOTER_H = 64;
const NOTES_H = 280;

/* ---------- fit the 1600×900 stage into the viewport ---------- */
function fitStage() {
  const notesH = document.body.classList.contains('notes-open') ? NOTES_H : 0;
  const availH = Math.max(120, window.innerHeight - FOOTER_H - notesH);
  const scale = Math.min(window.innerWidth / 1600, availH / 900);
  document.documentElement.style.setProperty('--scale', String(scale));
}
window.addEventListener('resize', fitStage);
fitStage();

/* ---------- speaker notes (closed by default; opens only when clicked) ---------- */
function renderNotes() {
  const slide = slides[current];
  if (!slide || !notesBody) return;
  const notes = slide.querySelector('.notes');
  notesBody.innerHTML = notes ? notes.innerHTML : '';
  notesBody.scrollTop = 0;
  if (notesTitle) notesTitle.textContent = slide.dataset.label || '';
  if (footerLabel) footerLabel.textContent = slide.dataset.label || '';
}

function toggleNotes(force) {
  const open = typeof force === 'boolean' ? force : !document.body.classList.contains('notes-open');
  document.body.classList.toggle('notes-open', open);
  notesDrawer?.classList.toggle('closed', !open);
  notesDrawer?.setAttribute('aria-hidden', open ? 'false' : 'true');
  if (notesBtn) {
    notesBtn.classList.toggle('active', open);
    notesBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    notesBtn.setAttribute('aria-label', open ? 'Fechar notas do apresentador' : 'Abrir notas do apresentador');
  }
  fitStage();
  window.setTimeout(fitStage, 320);
}
notesBtn?.addEventListener('click', () => toggleNotes());
notesClose?.addEventListener('click', () => toggleNotes(false));

/* ---------- slides / navigation ---------- */
slides.forEach((slide, i) => {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.setAttribute('aria-label', `Ir para slide ${i + 1}: ${slide.dataset.label || ''}`);
  btn.title = `${i + 1}. ${slide.dataset.label || ''}`;
  btn.addEventListener('click', () => go(i));
  dotNav.appendChild(btn);
});
const dots = Array.from(dotNav.children);

function pad(n) { return String(n).padStart(2, '0'); }

function go(index, pushHash = true) {
  const next = Math.max(0, Math.min(slides.length - 1, index));
  if (next === current && slides[current]?.classList.contains('active')) return;
  if (current >= 0) {
    slides[current].classList.remove('active');
    dots[current]?.classList.remove('active');
  }
  current = next;
  slides[current].classList.add('active');
  dots[current]?.classList.add('active');
  counter.textContent = `${pad(current + 1)} / ${pad(slides.length)}`;
  progressBar.style.width = `${((current + 1) / slides.length) * 100}%`;
  prevBtn.disabled = current === 0;
  nextBtn.disabled = current === slides.length - 1;
  if (pushHash) history.replaceState(null, '', `#slide-${current + 1}`);
  renderNotes();
  // lazy init demo as soon as a demo slide is shown
  if (current === 16 || current === 17) {
    setAsm(current === 16);
    preflightDemo();
  }
}

prevBtn.addEventListener('click', () => go(current - 1));
nextBtn.addEventListener('click', () => go(current + 1));

window.addEventListener('keydown', (e) => {
  const tag = (e.target && e.target.tagName) || '';
  if (tag === 'INPUT' || tag === 'TEXTAREA') return;
  if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' ') {
    e.preventDefault();
    go(current + 1);
  } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
    e.preventDefault();
    go(current - 1);
  } else if (e.key === 'Home') {
    e.preventDefault();
    go(0);
  } else if (e.key === 'End') {
    e.preventDefault();
    go(slides.length - 1);
  } else if (e.key.toLowerCase() === 'f') {
    e.preventDefault();
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.();
    else document.exitFullscreen?.();
  } else if (e.key.toLowerCase() === 'n') {
    e.preventDefault();
    toggleNotes();
  } else if (e.key === 'Escape') {
    if (document.body.classList.contains('notes-open')) {
      e.preventDefault();
      toggleNotes(false);
    }
  }
});

/* touch swipe */
let touchStartX = 0;
let touchStartY = 0;
window.addEventListener('touchstart', (e) => {
  if (!e.touches[0]) return;
  touchStartX = e.touches[0].clientX;
  touchStartY = e.touches[0].clientY;
}, { passive: true });
window.addEventListener('touchend', (e) => {
  if (!e.changedTouches[0]) return;
  const dx = e.changedTouches[0].clientX - touchStartX;
  const dy = e.changedTouches[0].clientY - touchStartY;
  if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.5) {
    go(current + (dx < 0 ? 1 : -1));
  }
}, { passive: true });

/* ---------- demo helpers ---------- */
const FALLBACK_ASM = {
  O0: [
    'push   %rbp',
    'mov    %rsp,%rbp',
    'mov    %edi,-0x14(%rbp)',
    'movl   $0xc,-0x4(%rbp)       ; a = 12',
    'mov    -0x4(%rbp),%eax',
    'add    $0x8,%eax             ; b = a + 8',
    'mov    %eax,-0x8(%rbp)',
    'mov    -0x8(%rbp),%eax',
    'add    %eax,%eax             ; c = b * 2',
    'mov    %eax,-0xc(%rbp)',
    'mov    -0x8(%rbp),%eax',
    'add    $0x64,%eax            ; d = b + 100 (morto)',
    'mov    %eax,-0x10(%rbp)',
    'mov    -0x14(%rbp),%edx',
    'mov    -0xc(%rbp),%eax',
    'add    %edx,%eax',
    'pop    %rbp',
    'ret',
  ].join('\n'),
  O1: 'lea    0x28(%rdi),%eax\nret',
  O2: 'lea    0x28(%rdi),%eax\nret',
  O3: 'lea    0x28(%rdi),%eax\nret',
};

let liveData = null;

function escHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function highlightAsm(text) {
  return escHtml(text).split('\n').map((line) => {
    if (/^\s*(;|#)/.test(line)) return `<span class="tok-c">${line}</span>`;
    const semi = line.indexOf(';');
    const code = semi >= 0 ? line.slice(0, semi) : line;
    const comment = semi >= 0 ? `<span class="tok-c">${escHtml(line.slice(semi))}</span>` : '';
    let first = true;
    const html = code.split(/(\s+)/).map((tok) => {
      if (!tok) return '';
      if (/^\s+$/.test(tok)) return tok;
      if (first) {
        first = false;
        if (/^[a-z][a-z0-9]*$/i.test(tok)) return `<span class="tok-k">${escHtml(tok)}</span>`;
      }
      if (/^%/.test(tok)) return `<span class="tok-t">${escHtml(tok)}</span>`;
      if (/^\$?-?0x[0-9a-f]+/i.test(tok) || /^\$?-?\d+/.test(tok)) return `<span class="tok-n">${escHtml(tok)}</span>`;
      return escHtml(tok);
    }).join('');
    return html + (comment ? '  ' + comment : '');
  }).join('\n');
}

const asmPanel = document.getElementById('asmPanel');
const asmLevelLabel = document.getElementById('asmLevelLabel');
const tabs = Array.from(document.querySelectorAll('#levelTabs .tab'));
const status1 = document.getElementById('status1');
const status2 = document.getElementById('status2');
const compileBtn1 = document.getElementById('compileBtn1');
const runBtn = document.getElementById('runBtn');
const liveSpeedup = document.getElementById('liveSpeedup');
const liveMeta = document.getElementById('liveMeta');
const benchSource = document.getElementById('benchSource');
const benchRows = Array.from(document.querySelectorAll('#benchRows .bench-row'));
let selectedLevel = 'O0';

function getAsm(level) {
  if (liveData && Array.isArray(liveData.levels)) {
    const item = liveData.levels.find((l) => l.level === level || l.code === level);
    if (item && item.asm) return item.asm;
  }
  return FALLBACK_ASM[level] || '';
}

function setAsm(slideIsDemo1 = true) {
  if (!asmPanel) return;
  const level = selectedLevel;
  const code = getAsm(level);
  asmPanel.innerHTML = highlightAsm(code);
  asmLevelLabel.textContent = `-${level}`;
  if (!slideIsDemo1) return;
  // update tab selection visuals
  tabs.forEach((t) => {
    const active = t.dataset.level === level;
    t.classList.toggle('active', active);
    t.setAttribute('aria-selected', active ? 'true' : 'false');
  });
}

tabs.forEach((tab) => {
  tab.addEventListener('click', () => {
    selectedLevel = tab.dataset.level || 'O0';
    setAsm(true);
  });
});

function setStatus(el, state, text) {
  if (!el) return;
  el.classList.remove('ok', 'err', 'running');
  if (state) el.classList.add(state);
  const span = el.querySelector('span:last-child');
  if (span) span.textContent = text;
}

function fmtMs(v) {
  return Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 3, maximumFractionDigits: 3 });
}

function fmtNumber(n) {
  return Number(n).toLocaleString('pt-BR');
}

function updateBench(levels, live) {
  if (!levels || !levels.length) return;
  const byLevel = {};
  levels.forEach((l) => { byLevel[l.level.replace('-', '')] = l; });
  const o0 = byLevel.O0 || levels[0];
  const o3 = byLevel.O3 || levels[levels.length - 1];
  const maxMs = Math.max(...levels.map((l) => l.medianMs || 0.001));
  benchRows.forEach((row) => {
    const level = row.dataset.level;
    const item = byLevel[level];
    if (!item) return;
    const pct = Math.max(4, Math.min(100, (item.medianMs / maxMs) * 100));
    const fill = row.querySelector('.bench-fill');
    const val = row.querySelector('.bench-value');
    fill.style.width = `${pct}%`;
    const textBytes = item.textBytes ? `<small>${fmtNumber(item.textBytes)} bytes de texto</small>` : '';
    val.innerHTML = `${fmtMs(item.medianMs)} ms${textBytes}`;
    row.classList.toggle('fast', level === 'O3');
  });
  if (o0 && o3 && o0.medianMs > 0) {
    liveSpeedup.textContent = `${(o0.medianMs / o3.medianMs).toFixed(2).replace('.', ',')}×`;
  }
  if (live && live.gcc) {
    liveMeta.innerHTML = `${escHtml(live.gcc)}<br>${escHtml(live.cpu || 'CPU local')}`;
    benchSource.textContent = 'ao vivo · GCC da máquina';
  }
  if (live && live.checksum) {
    const cs = document.querySelector('.bench-checksum .ok');
    if (cs && live.checksum !== '6060462.005945') cs.textContent = live.checksum;
  }
}

function medianOf(values) {
  const v = [...values].sort((a, b) => a - b);
  return v[Math.floor(v.length / 2)];
}

/* Real C benchmark compiled to WebAssembly (-O0..-O3) for static hosting (GitHub Pages).
   Each module exports memory and saxpy(float *y, const float *x, float a, int n). */
async function runWasmBenchmark() {
  const N = 1000000;
  const REP = 9;
  const Y_OFFSET = 8388608; // 8 MiB, aligned and disjoint from x[0..4MB)
  const levels = [];
  let lastY = null;
  for (const code of ['O0', 'O1', 'O2', 'O3']) {
    const res = await fetch(`demo/saxpy_${code}.wasm`);
    if (!res.ok) throw new Error(`wasm HTTP ${res.status}`);
    const bytes = await res.arrayBuffer();
    const { instance } = await WebAssembly.instantiate(bytes, {});
    const { memory, saxpy } = instance.exports;
    const xv = new Float32Array(memory.buffer, 0, N);
    const yv = new Float32Array(memory.buffer, Y_OFFSET, N);
    const yInit = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      xv[i] = (i % 97) * 0.01;
      yInit[i] = (i % 31) * 0.02;
    }
    const a = Math.fround(1.0001);
    yv.set(yInit);
    saxpy(Y_OFFSET, 0, a, N); // aquecimento
    const times = [];
    for (let r = 0; r < REP; r++) {
      yv.set(yInit);
      const t0 = performance.now();
      saxpy(Y_OFFSET, 0, a, N);
      times.push(performance.now() - t0);
    }
    levels.push({
      level: `-${code}`,
      code,
      medianMs: Number(medianOf(times).toFixed(3)),
      textBytes: null,
    });
    if (code === 'O3') lastY = Float32Array.from(yv);
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
  let soma = 0;
  if (lastY) for (let i = 0; i < N; i++) soma += lastY[i];
  return { levels, checksum: soma.toFixed(6), engine: 'wasm' };
}

/* JS fallback if WebAssembly assets are unavailable. */
async function runBrowserBenchmark() {
  const N = 1000000;
  const REP = 5;
  const x = new Float32Array(N);
  const yInit = new Float32Array(N);
  const y = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    x[i] = (i % 97) * 0.01;
    yInit[i] = (i % 31) * 0.02;
  }
  const a = Math.fround(1.0001);
  const variants = {
    O0(yy, xx, n) {
      const dx = new DataView(xx.buffer);
      const dy = new DataView(yy.buffer);
      for (let i = 0; i < n; i++) {
        const k = i << 2;
        dy.setFloat32(k, Math.fround(a * dx.getFloat32(k, true) + dy.getFloat32(k, true)), true);
      }
    },
    O1(yy, xx, n) {
      for (let i = 0; i < n; i++) yy[i] = a * xx[i] + yy[i];
    },
    O2(yy, xx, n) {
      let i = 0;
      for (; i + 3 < n; i += 4) {
        yy[i] = a * xx[i] + yy[i];
        yy[i + 1] = a * xx[i + 1] + yy[i + 1];
        yy[i + 2] = a * xx[i + 2] + yy[i + 2];
        yy[i + 3] = a * xx[i + 3] + yy[i + 3];
      }
      for (; i < n; i++) yy[i] = a * xx[i] + yy[i];
    },
    O3(yy, xx, n) {
      let i = 0;
      for (; i + 7 < n; i += 8) {
        yy[i] = a * xx[i] + yy[i];
        yy[i + 1] = a * xx[i + 1] + yy[i + 1];
        yy[i + 2] = a * xx[i + 2] + yy[i + 2];
        yy[i + 3] = a * xx[i + 3] + yy[i + 3];
        yy[i + 4] = a * xx[i + 4] + yy[i + 4];
        yy[i + 5] = a * xx[i + 5] + yy[i + 5];
        yy[i + 6] = a * xx[i + 6] + yy[i + 6];
        yy[i + 7] = a * xx[i + 7] + yy[i + 7];
      }
      for (; i < n; i++) yy[i] = a * xx[i] + yy[i];
    },
  };
  const levels = [];
  for (const code of ['O0', 'O1', 'O2', 'O3']) {
    y.set(yInit);
    variants[code](y, x, N);
    const times = [];
    for (let r = 0; r < REP; r++) {
      y.set(yInit);
      const t0 = performance.now();
      variants[code](y, x, N);
      times.push(performance.now() - t0);
    }
    levels.push({
      level: `-${code}`,
      code,
      medianMs: Number(medianOf(times).toFixed(3)),
      textBytes: null,
    });
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
  let soma = 0;
  for (let i = 0; i < N; i++) soma += y[i];
  return { levels, checksum: soma.toFixed(6) };
}

let livePromise = null;
let offlineMode = false;
let preflightStarted = false;

async function loadLive() {
  if (livePromise) return livePromise;
  livePromise = (async () => {
    const res = await fetch('api/demo.json', { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (!data || !data.ok) throw new Error(data.error || 'resposta inválida');
    liveData = data;
    return data;
  })();
  return livePromise;
}

function applyLiveData(data) {
  offlineMode = false;
  setAsm(true);
  updateBench(data.levels, data);
  const o0 = data.levels.find((l) => l.level === '-O0');
  const o3 = data.levels.find((l) => l.level === '-O3');
  const speed = o0 && o3 ? (o0.medianMs / o3.medianMs).toFixed(2).replace('.', ',') : '—';
  setStatus(status1, 'ok', `Compilado ao vivo · ${data.gcc || 'GCC local'}`);
  setStatus(status2, 'ok', `Executado agora com GCC · -O0 ${fmtMs(o0?.medianMs)} ms → -O3 ${fmtMs(o3?.medianMs)} ms (${speed}×)`);
  if (compileBtn1) compileBtn1.textContent = '⚡ Compilar com GCC real';
}

async function applyBrowserBenchmark() {
  offlineMode = true;
  setStatus(status1, 'running', 'Preparando assembly real do GCC 16.2.1...');
  setStatus(status2, 'running', 'Executando benchmark no navegador...');
  let res;
  let usedWasm = true;
  try {
    res = await runWasmBenchmark();
  } catch {
    usedWasm = false;
    res = await runBrowserBenchmark();
  }
  updateBench(res.levels, null);
  const o0 = res.levels.find((l) => l.level === '-O0');
  const o3 = res.levels.find((l) => l.level === '-O3');
  const speed = o0 && o3 ? (o0.medianMs / o3.medianMs).toFixed(2).replace('.', ',') : '—';
  if (liveSpeedup) liveSpeedup.textContent = `${speed}×`;
  if (liveMeta) liveMeta.innerHTML = `N = 1.000.000 números reais<br>${usedWasm ? 'C compilado para WebAssembly' : 'modo navegador · sem servidor GCC'}`;
  if (benchSource) benchSource.textContent = usedWasm ? 'executado no navegador · WebAssembly' : 'executado no navegador · JS';
  const cs = document.querySelector('.bench-checksum .ok');
  if (cs) cs.textContent = res.checksum;
  setAsm(true);
  setStatus(status1, 'ok', 'Assembly real do GCC 16.2.1 (referência) · compilação ao vivo disponível no servidor local.');
  setStatus(status2, 'ok', `Executado no navegador (${usedWasm ? 'C → WebAssembly' : 'JS'}) · -O0 ${fmtMs(o0?.medianMs)} ms → -O3 ${fmtMs(o3?.medianMs)} ms (${speed}×)`);
  if (compileBtn1) compileBtn1.textContent = '⚡ Recompilar exemplo';
}

async function preflightDemo() {
  if (preflightStarted) return;
  preflightStarted = true;
  try {
    const data = await loadLive();
    applyLiveData(data);
  } catch {
    offlineMode = true;
    if (compileBtn1) compileBtn1.textContent = '⚡ Recompilar exemplo';
    setStatus(status1, null, 'Assembly real do GCC 16.2.1 (pré-compilado) · modo estático');
    setStatus(status2, null, 'Pronto · benchmark será executado no navegador');
  }
}

async function runLive() {
  if (compileBtn1) compileBtn1.disabled = true;
  if (runBtn) runBtn.disabled = true;
  setStatus(status1, 'running', 'Compilando com o GCC da máquina...');
  setStatus(status2, 'running', 'Preparando benchmark...');
  try {
    const data = await loadLive();
    applyLiveData(data);
  } catch {
    try {
      await applyBrowserBenchmark();
    } catch (e2) {
      setStatus(status1, 'err', 'Não foi possível carregar o assembly.');
      setStatus(status2, 'err', 'Não foi possível executar o benchmark.');
    }
  } finally {
    if (compileBtn1) compileBtn1.disabled = false;
    if (runBtn) runBtn.disabled = false;
  }
}

compileBtn1?.addEventListener('click', runLive);
runBtn?.addEventListener('click', runLive);

/* initial slide from hash */
const hashMatch = location.hash.match(/slide-(\d+)/);
const initial = hashMatch ? Number(hashMatch[1]) - 1 : 0;
go(Math.max(0, Math.min(slides.length - 1, initial)), false);
setAsm(true);

window.addEventListener('hashchange', () => {
  const m = location.hash.match(/slide-(\d+)/);
  if (m) go(Number(m[1]) - 1, false);
});
