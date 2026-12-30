(() => {
  'use strict';

  const STORAGE_KEY = 'metas2027.dados';
  const THEME_KEY = 'metas2027.tema';
  const TYPE_TICKS = 80;   // quantos "toques" a escrita leva no total
  const TYPE_TICK_MS = 30; // intervalo entre toques

  const $ = (sel) => document.querySelector(sel);
  const el = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  };

  // ---------- Dados ----------

  const emptyState = () => ({ categories: [], goals: [] });

  // Garante a forma dos dados (usado ao carregar e ao importar)
  function sanitize(raw) {
    const out = emptyState();
    if (!raw || typeof raw !== 'object') return out;

    for (const c of Array.isArray(raw.categories) ? raw.categories : []) {
      if (c && typeof c.id === 'string' && typeof c.name === 'string' && c.name.trim()) {
        out.categories.push({ id: c.id, name: c.name.trim() });
      }
    }

    const catIds = new Set(out.categories.map((c) => c.id));
    for (const g of Array.isArray(raw.goals) ? raw.goals : []) {
      if (g && typeof g.id === 'string' && catIds.has(g.categoryId)
          && typeof g.title === 'string' && g.title.trim()) {
        out.goals.push({
          id: g.id,
          categoryId: g.categoryId,
          title: g.title.trim(),
          description: typeof g.description === 'string' ? g.description : '',
        });
      }
    }
    return out;
  }

  function load() {
    try {
      return sanitize(JSON.parse(localStorage.getItem(STORAGE_KEY)));
    } catch (e) {
      return emptyState();
    }
  }

  let state = load();

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      alert('Não foi possível salvar. Exporte seus dados e verifique o armazenamento do aparelho.');
    }
  }

  const uid = () =>
    (window.crypto && crypto.randomUUID)
      ? crypto.randomUUID()
      : Date.now().toString(36) + Math.random().toString(36).slice(2);

  // Categoria é criada no momento em que a primeira meta dela é salva
  function addGoal(categoryName, title, description) {
    const name = categoryName.replace(/\s+/g, ' ').trim();
    let cat = state.categories.find((c) => c.name.toLowerCase() === name.toLowerCase());
    if (!cat) {
      cat = { id: uid(), name };
      state.categories.push(cat);
    }
    state.goals.push({ id: uid(), categoryId: cat.id, title, description });
    save();
    render();
  }

  function removeGoal(id) {
    const goal = state.goals.find((g) => g.id === id);
    if (!goal) return;
    if (!confirm(`Apagar a meta "${goal.title}"?`)) return;

    state.goals = state.goals.filter((g) => g.id !== id);
    // categoria sem metas some da folha e da lista de sugestões
    if (!state.goals.some((g) => g.categoryId === goal.categoryId)) {
      state.categories = state.categories.filter((c) => c.id !== goal.categoryId);
    }
    openIds.delete(id);
    save();
    render();
  }

  // ---------- Renderização ----------

  const openIds = new Set();
  const typers = new Map(); // goalId -> timeout da escrita

  function stopTyping(id) {
    clearTimeout(typers.get(id));
    typers.delete(id);
  }

  function render() {
    for (const t of typers.values()) clearTimeout(t);
    typers.clear();

    const list = $('#list');
    list.replaceChildren();

    for (const cat of state.categories) {
      const goals = state.goals.filter((g) => g.categoryId === cat.id);
      if (!goals.length) continue;
      list.append(el('h2', 'category', cat.name));
      for (const g of goals) list.append(renderGoal(g));
    }

    $('#empty').hidden = state.goals.length > 0;
  }

  function renderGoal(g) {
    const isOpen = openIds.has(g.id);
    const item = el('div', 'goal' + (isOpen ? ' open' : ''));
    item.dataset.id = g.id;

    const head = el('button', 'goal-head');
    head.type = 'button';
    head.setAttribute('aria-expanded', String(isOpen));
    head.append(el('span', 'dash', '-'), el('span', 'goal-title', g.title));
    head.addEventListener('click', () => toggle(g.id));

    const body = el('p', 'detail-text');
    // ao re-renderizar um item já aberto, mostra o texto completo sem animar
    body.textContent = isOpen ? g.description : '';

    const del = el('button', 'link-btn danger', 'apagar meta');
    del.type = 'button';
    del.addEventListener('click', () => removeGoal(g.id));

    const detail = el('div', 'detail');
    detail.append(body, el('div', 'detail-actions'));
    detail.lastChild.append(del);

    const wrap = el('div', 'detail-wrap');
    wrap.append(detail);

    item.append(head, wrap);
    return item;
  }

  // Escreve o texto letra por letra, como caneta no papel
  function typeInto(p, text, id) {
    stopTyping(id);
    if (!text) {
      p.replaceChildren();
      return;
    }
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) {
      p.replaceChildren(text);
      return;
    }

    const node = document.createTextNode('');
    const caret = el('span', 'caret');
    p.replaceChildren(node, caret);

    const step = Math.max(1, Math.ceil(text.length / TYPE_TICKS));
    let i = 0;
    const tick = () => {
      i = Math.min(text.length, i + step);
      node.data = text.slice(0, i);
      if (i < text.length) {
        typers.set(id, setTimeout(tick, TYPE_TICK_MS));
      } else {
        typers.delete(id);
        caret.remove();
      }
    };
    typers.set(id, setTimeout(tick, TYPE_TICK_MS));
  }

  function toggle(id) {
    const item = document.querySelector(`.goal[data-id="${CSS.escape(id)}"]`);
    if (!item) return;
    const head = item.querySelector('.goal-head');

    if (openIds.has(id)) {
      openIds.delete(id);
      item.classList.remove('open');
      head.setAttribute('aria-expanded', 'false');
      stopTyping(id);
    } else {
      openIds.add(id);
      item.classList.add('open');
      head.setAttribute('aria-expanded', 'true');
      const goal = state.goals.find((g) => g.id === id);
      typeInto(item.querySelector('.detail-text'), goal ? goal.description : '', id);
    }
  }

  // ---------- Overlays ----------

  const openOverlay = (sel) => { $(sel).hidden = false; };
  const closeOverlay = (ov) => { ov.hidden = true; };

  document.querySelectorAll('.overlay').forEach((ov) => {
    ov.addEventListener('click', (e) => { if (e.target === ov) closeOverlay(ov); });
    ov.querySelectorAll('[data-close]').forEach((b) =>
      b.addEventListener('click', () => closeOverlay(ov)));
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      document.querySelectorAll('.overlay:not([hidden])').forEach(closeOverlay);
    }
  });

  // ---------- Nova meta ----------

  $('#btn-add').addEventListener('click', () => {
    const dl = $('#category-list');
    dl.replaceChildren(...state.categories.map((c) => {
      const opt = el('option');
      opt.value = c.name;
      return opt;
    }));
    $('#form-add').reset();
    openOverlay('#overlay-add');
    $('#inp-category').focus();
  });

  $('#form-add').addEventListener('submit', (e) => {
    e.preventDefault();
    const cat = $('#inp-category').value.trim();
    const title = $('#inp-title').value.trim();
    const desc = $('#inp-desc').value.trim();
    if (!cat || !title) return;
    addGoal(cat, title, desc);
    closeOverlay($('#overlay-add'));
  });

  // ---------- Data e tema ----------

  function refreshDate() {
    $('#btn-date').textContent = new Date()
      .toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' })
      .replace(/\./g, '');
  }

  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    $('#meta-theme').content = theme === 'dark' ? '#000000' : '#ffffff';
    localStorage.setItem(THEME_KEY, theme);
    if (window.AndroidBridge) {
      try { AndroidBridge.setDarkMode(theme === 'dark'); } catch (e) { /* ignora */ }
    }
    document.querySelectorAll('input[name="theme"]').forEach((r) => {
      r.checked = r.value === theme;
    });
  }

  $('#btn-date').addEventListener('click', () => {
    refreshDate();
    openOverlay('#overlay-settings');
  });

  document.querySelectorAll('input[name="theme"]').forEach((r) =>
    r.addEventListener('change', () => applyTheme(r.value)));

  // ---------- Exportar / importar ----------

  $('#btn-export').addEventListener('click', () => {
    const payload = {
      app: 'metas-2027',
      version: 1,
      exportedAt: new Date().toISOString(),
      categories: state.categories,
      goals: state.goals,
    };
    const filename = `metas-2027-${new Date().toISOString().slice(0, 10)}.json`;
    const text = JSON.stringify(payload, null, 2);

    // No APK, o download por <a download> não funciona na WebView: a ponte salva em Downloads
    if (window.AndroidBridge) {
      try { AndroidBridge.saveFile(filename, text); return; } catch (e) { /* cai no navegador */ }
    }

    const blob = new Blob([text], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = el('a');
    a.href = url;
    a.download = filename;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  $('#btn-import').addEventListener('click', () => $('#file-import').click());

  $('#file-import').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;

    let data;
    try {
      data = JSON.parse(await file.text());
    } catch (err) {
      alert('Arquivo inválido. Escolha um JSON exportado por este app.');
      return;
    }
    if (!data || !Array.isArray(data.categories) || !Array.isArray(data.goals)) {
      alert('Arquivo inválido. Escolha um JSON exportado por este app.');
      return;
    }

    const clean = sanitize(data);
    if (!confirm(`Importar ${clean.goals.length} metas? Isso substitui as metas atuais.`)) return;

    for (const t of typers.values()) clearTimeout(t);
    typers.clear();
    state = clean;
    openIds.clear();
    save();
    render();
    closeOverlay($('#overlay-settings'));
  });

  // ---------- Início ----------

  applyTheme(localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light');
  refreshDate();
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) refreshDate();
  });
  render();
})();
