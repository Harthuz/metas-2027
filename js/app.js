(() => {
  'use strict';

  const STORAGE_KEY = 'metas2027.dados';
  const THEME_KEY = 'metas2027.tema';
  const TYPE_TICKS = 80;   // quantos "toques" a escrita leva no total
  const TYPE_TICK_MS = 30; // intervalo entre toques

  // Gesto de riscar: vai-e-volta horizontal sobre a meta
  const STRIKE = {
    turnsNeeded: 3,  // quantas inversões de direção concluem a meta
    minSwing: 28,    // amplitude mínima (px) entre duas inversões
    maxVertical: 22, // se o dedo descer mais que isso, é rolagem, não riscar
  };

  const $ = (sel) => document.querySelector(sel);
  const el = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  };
  const reduceMotion = () =>
    !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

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
          done: g.done === true,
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
  function ensureCategory(categoryName) {
    const name = categoryName.replace(/\s+/g, ' ').trim();
    let cat = state.categories.find((c) => c.name.toLowerCase() === name.toLowerCase());
    if (!cat) {
      cat = { id: uid(), name };
      state.categories.push(cat);
    }
    return cat;
  }

  // Categoria sem metas some da folha e da lista de sugestões
  function pruneCategories() {
    state.categories = state.categories.filter((c) =>
      state.goals.some((g) => g.categoryId === c.id));
  }

  function addGoal(categoryName, title, description) {
    const cat = ensureCategory(categoryName);
    state.goals.push({ id: uid(), categoryId: cat.id, title, description, done: false });
    save();
    render();
  }

  function updateGoal(id, { categoryName, title, description, done }) {
    const goal = state.goals.find((g) => g.id === id);
    if (!goal) return;
    goal.categoryId = ensureCategory(categoryName).id;
    goal.title = title;
    goal.description = description;
    goal.done = done;
    pruneCategories();
    save();
    render();
  }

  function setDone(id, done, animate = false) {
    const goal = state.goals.find((g) => g.id === id);
    if (!goal) return;
    goal.done = done;
    save();
    render(animate ? id : null);
  }

  function removeGoal(id) {
    const goal = state.goals.find((g) => g.id === id);
    if (!goal) return;
    if (!confirm(`Excluir a meta "${goal.title}"?`)) return;

    state.goals = state.goals.filter((g) => g.id !== id);
    pruneCategories();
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

  // animateId: meta recém-riscada, que deve tocar a animação de riscar
  function render(animateId = null) {
    for (const t of typers.values()) clearTimeout(t);
    typers.clear();

    const list = $('#list');
    list.replaceChildren();

    for (const cat of state.categories) {
      const goals = state.goals.filter((g) => g.categoryId === cat.id);
      if (!goals.length) continue;
      list.append(el('h2', 'category', cat.name));
      for (const g of goals) list.append(renderGoal(g, g.id === animateId));
    }

    $('#empty').hidden = state.goals.length > 0;
  }

  function renderGoal(g, animate) {
    const isOpen = openIds.has(g.id);
    const classes = ['goal'];
    if (isOpen) classes.push('open');
    if (g.done) classes.push('done');
    if (animate && !reduceMotion()) classes.push('anim');
    const item = el('div', classes.join(' '));
    item.dataset.id = g.id;

    const head = el('button', 'goal-head');
    head.type = 'button';
    head.setAttribute('aria-expanded', String(isOpen));

    const title = el('span', 'goal-title', g.title);
    title.append(el('span', 'strike'));
    head.append(el('span', 'dash', '-'), title);

    head.addEventListener('click', () => {
      if (Date.now() - lastDragAt < 400) return; // o fim de um arrastar não abre a meta
      toggle(g.id);
    });
    if (!g.done) bindStrikeGesture(head, item, g.id);

    const body = el('p', 'detail-text');
    // ao re-renderizar um item já aberto, mostra o texto completo sem animar
    body.textContent = isOpen ? g.description : '';

    const actions = el('div', 'detail-actions');
    const edit = el('button', 'link-btn', 'editar');
    edit.type = 'button';
    edit.addEventListener('click', () => openForm(g.id));
    actions.append(edit);
    if (g.done) {
      const undo = el('button', 'link-btn', 'desmarcar como concluída');
      undo.type = 'button';
      undo.addEventListener('click', () => setDone(g.id, false));
      actions.append(undo);
    }

    const detail = el('div', 'detail');
    detail.append(body, actions);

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
    if (reduceMotion()) {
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

  // ---------- Gesto de riscar ----------

  let lastDragAt = 0;

  // Conta as inversões de direção horizontal. Cada inversão com amplitude suficiente
  // vale uma "ida e volta". Ao atingir turnsNeeded, a meta é concluída.
  function bindStrikeGesture(head, item, id) {
    const strike = head.querySelector('.strike');
    let g = null;

    const setPreview = (p, animate) => {
      strike.style.transition = animate ? 'transform 0.25s ease-out' : 'none';
      strike.style.transform = `scaleX(${p})`;
    };
    const clearPreview = () => {
      strike.style.transition = '';
      strike.style.transform = '';
    };

    head.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      g = {
        startX: e.clientX, startY: e.clientY,
        lastX: e.clientX, dir: 0, extreme: e.clientX, turnX: e.clientX,
        turns: 0, moved: false, active: true,
      };
    });

    head.addEventListener('pointermove', (e) => {
      if (!g || !g.active) return;
      const x = e.clientX;
      const y = e.clientY;

      // rolagem vertical cancela o gesto
      if (Math.abs(y - g.startY) > STRIKE.maxVertical && Math.abs(y - g.startY) > Math.abs(x - g.startX)) {
        g.active = false;
        setPreview(0, true);
        return;
      }

      const dx = x - g.lastX;
      g.lastX = x;
      if (Math.abs(dx) < 2) return; // ignora tremor do dedo

      if (Math.abs(x - g.startX) > 8) g.moved = true;

      const sx = Math.sign(dx);
      if (g.dir === 0) {
        g.dir = sx;
        g.extreme = x;
        g.turnX = x;
      } else if (sx === g.dir) {
        g.extreme = x; // segue na mesma direção
      } else {
        // o dedo inverteu: conta se a ida anterior foi grande o bastante
        if (Math.abs(g.extreme - g.turnX) >= STRIKE.minSwing) {
          g.turns += 1;
          g.turnX = g.extreme;
        }
        g.dir = sx;
        g.extreme = x;
      }

      setPreview(Math.min(1, g.turns / STRIKE.turnsNeeded), false);
    });

    const finish = (completed) => {
      if (!g) return;
      const was = g;
      g = null;
      if (was.moved) lastDragAt = Date.now();
      if (completed && was.turns >= STRIKE.turnsNeeded) {
        clearPreview();
        setDone(id, true, true);
      } else {
        setPreview(0, true);
        setTimeout(clearPreview, 260);
      }
    };

    head.addEventListener('pointerup', () => finish(true));
    head.addEventListener('pointercancel', () => finish(false));
    head.addEventListener('pointerleave', (e) => {
      // dedo saiu da meta: não conclui, só cancela o gesto
      if (e.pointerType !== 'mouse') return;
      finish(false);
    });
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

  // ---------- Formulário: nova meta e edição ----------

  let editingId = null;

  // goalId ausente = nova meta; presente = editar
  function openForm(goalId = null) {
    const dl = $('#category-list');
    dl.replaceChildren(...state.categories.map((c) => {
      const opt = el('option');
      opt.value = c.name;
      return opt;
    }));

    const form = $('#form-add');
    form.reset();
    editingId = goalId;

    const editing = goalId ? state.goals.find((g) => g.id === goalId) : null;
    if (editing) {
      const cat = state.categories.find((c) => c.id === editing.categoryId);
      $('#inp-category').value = cat ? cat.name : '';
      $('#inp-title').value = editing.title;
      $('#inp-desc').value = editing.description;
      $('#inp-done').checked = editing.done;
    }
    $('#form-title').textContent = editing ? 'Editar meta' : 'Nova meta';
    $('#field-done').hidden = !editing;
    $('#btn-delete').hidden = !editing;

    openOverlay('#overlay-add');
    $('#inp-category').focus();
  }

  $('#btn-add').addEventListener('click', () => openForm(null));

  $('#form-add').addEventListener('submit', (e) => {
    e.preventDefault();
    const categoryName = $('#inp-category').value.trim();
    const title = $('#inp-title').value.trim();
    const description = $('#inp-desc').value.trim();
    if (!categoryName || !title) return;

    if (editingId) {
      updateGoal(editingId, {
        categoryName, title, description, done: $('#inp-done').checked,
      });
    } else {
      addGoal(categoryName, title, description);
    }
    closeOverlay($('#overlay-add'));
  });

  $('#btn-delete').addEventListener('click', () => {
    if (!editingId) return;
    const id = editingId;
    closeOverlay($('#overlay-add'));
    removeGoal(id);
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
