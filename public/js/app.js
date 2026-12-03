/**
 * app.js — Lógica Principal del Lobby Público de Carnicería Carmelita
 */
document.addEventListener('DOMContentLoaded', async () => {
  const state = {
    settings: {},
    products: [],
    recipes: [],
    spices: [],
    pageSize: 12,
    activeZone: 'all',
    branches: [],
    bankAccounts: [],
    activeCategory: 'all',
    searchQuery: '',
    activeAnatomyZone: 'lomo',
    cardUnitState: {}, // productId -> { mode: 'kg'|'gramos'|'piezas', val: number, cutOption: string }
    cart: JSON.parse(localStorage.getItem('carmelita_cart') || '[]'),
    lastCalculatedPack: [],
    map: null,
    mapMarkers: {}
  };

  function showToast(msg) {
    const wrap = document.getElementById('toastContainer');
    if (!wrap) return;
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    wrap.appendChild(el);
    setTimeout(() => el.remove(), 3400);
  }

  function formatMXN(num) {
    return '$' + Number(num || 0).toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function saveCart() {
    localStorage.setItem('carmelita_cart', JSON.stringify(state.cart));
    updateCartUI();
  }

  // Load initial data from Backend / StoreService
  async function init() {
    const data = await window.StoreService.getBootstrap();
    state.settings = data.settings || {};
    state.products = data.products || [];
    state.recipes = data.recipes || [];
    state.spices = data.spices || [];
    state.branches = data.branches || [];
    state.bankAccounts = data.bankAccounts || [];

    // Initialize default unit selection per product
    state.products.forEach((p) => {
      state.cardUnitState[p.id] = {
        mode: defaultMode(p),
        val: defaultMode(p) === 'piezas' ? 1 : 1,
        cutOption: (p.cutOptions && p.cutOptions[0]) || 'Corte estándar'
      };
    });

    renderCategoryPills();
    applySettingsToDOM();
    renderProducts();
    initPigAnatomy();
    renderRecipes();
    runPortionCalculator();
    initPublicMap();
    populateCheckoutSelectors();
    updateCartUI();
    checkMercadoPagoReturn();
  }

  function applySettingsToDOM() {
    const s = state.settings;
    const waClean = (s.whatsapp || '529512047116').replace(/\D/g, '');
    const waDisp = s.whatsappDisplay || '+52 951 204 7116';

    const setTxt = (id, val) => {
      const el = document.getElementById(id);
      if (el && val) el.textContent = val;
    };

    setTxt('navShopName', s.shopName);
    setTxt('footerShopName', s.shopName);
    setTxt('navSlogan', s.slogan);
    setTxt('heroBadge', '✨ ' + (s.heroBadge || 'Calidad Artesanal Garantizada'));
    // Título con la parte final resaltada en el color de la marca
    const heroEl = document.getElementById('heroTitle');
    if (heroEl && s.heroTitle) {
      const esc = (t) => t.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
      const t = s.heroTitle.trim();
      const cut = t.includes(',') ? t.lastIndexOf(',') + 1 : t.split(' ').slice(0, -3).join(' ').length;
      heroEl.innerHTML = cut > 0
        ? `${esc(t.slice(0, cut))} <span class="accent-word">${esc(t.slice(cut).trim())}</span>`
        : esc(t);
    }
    setTxt('topSchedule', `🕒 ${s.schedule || 'Lun - Dom 6:30 AM - 6:00 PM'} · Cortes recién salidos`);
    setTxt('footerSchedule', `🕒 ${s.schedule || 'Lun - Dom 6:30 AM - 6:00 PM'}`);
    setTxt('topWhatsappText', waDisp);
    setTxt('heroDeliveryNote', `Envío gratis desde $${s.freeDeliveryMin || 450}`);
    setTxt('bannerDeliveryNote', `Envío gratis desde $${s.freeDeliveryMin || 450}`);

    const heroSub = document.getElementById('heroSubtitle');
    if (heroSub && s.heroSubtitle) heroSub.textContent = s.heroSubtitle;

    const waUrl = `https://wa.me/${waClean}?text=${encodeURIComponent(`Hola ${s.shopName || 'Carnicería Carmelita'}, me gustaría realizar una consulta o pedido.`)}`;
    ['topWhatsappLink', 'heroWhatsappBtn', 'fabWhatsapp', 'footerWhatsapp'].forEach((id) => {
      const a = document.getElementById(id);
      if (a) a.href = waUrl;
    });
    const fw = document.getElementById('footerWhatsapp');
    if (fw) fw.textContent = `📱 WhatsApp: ${waDisp}`;

    const cashWrap = document.getElementById('cashOptionWrap');
    if (cashWrap && s.enableCashOnDelivery === false) {
      cashWrap.classList.add('hidden');
    }
  }

  // ---- Disponibilidad y precios ----
  const isOut = (p) => (p.stockStatus ? p.stockStatus === 'out' : Number(p.stockKg) <= 0.05);
  const isLow = (p) => (p.stockStatus ? p.stockStatus === 'low' : Number(p.stockKg) < Number(p.minStockKg));
  const saleUnitOf = (p) => p.saleUnit || 'ambos';
  const allowedModes = (p) => (saleUnitOf(p) === 'kg' ? ['gramos', 'kg'] : saleUnitOf(p) === 'pieza' ? ['piezas'] : ['gramos', 'kg', 'piezas']);
  const defaultMode = (p) => (saleUnitOf(p) === 'pieza' ? 'piezas' : 'kg');

  // Precio de una línea: usa el precio propio por pieza si existe; si no, peso × precio por kilo
  function linePrice(p, mode, qty, weightKg) {
    const ppp = Number(p.pricePerPiece || 0);
    if (mode === 'piezas' && ppp > 0) return Number(qty || 0) * ppp;
    return Number(weightKg || 0) * Number(p.pricePerKg || 0);
  }

  // Gramos: mínimo 10 g, de 5 en 5, sin límite máximo
  const MIN_GRAMS = 10;
  const GRAM_STEP = 5;
  function normalizeGrams(v) {
    const n = Math.round(Number(v || 0) / GRAM_STEP) * GRAM_STEP;
    return Math.max(MIN_GRAMS, n);
  }

  // Convert grams / kilos / pieces into exact weightKg
  function computeWeightKg(prod, unitState) {
    const v = Math.max(0, Number(unitState.val || 0));
    if (unitState.mode === 'gramos') return Number((normalizeGrams(v) / 1000).toFixed(3));
    if (unitState.mode === 'piezas') return Number((v * (prod.avgPieceWeightKg || 0.25)).toFixed(3));
    return Number(v.toFixed(3));
  }

  function renderProducts() {
    const grid = document.getElementById('productsGrid');
    if (!grid) return;

    const filtered = state.products.filter((p) => {
      if (state.activeCategory === 'available' && isOut(p)) return false;
      if (state.activeZone && state.activeZone !== 'all' && p.anatomyZone !== state.activeZone) return false;
      if (state.activeCategory !== 'all' && state.activeCategory !== 'available' && p.category !== state.activeCategory) {
        return false;
      }
      if (state.searchQuery) {
        const q = state.searchQuery.toLowerCase();
        const hay = `${p.name} ${p.shortDesc} ${p.howToAsk} ${p.category} ${p.badge || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (!filtered.length) {
      grid.innerHTML = `<div class="glass-card" style="padding:2rem;grid-column:1/-1;text-align:center;">
        No encontramos cortes con ese filtro. Prueba otra búsqueda o escríbenos por WhatsApp.
      </div>`;
      return;
    }

    const visible = filtered.slice(0, state.pageSize);
    const moreBox = document.getElementById('catalogMore');
    if (moreBox) {
      const rest = filtered.length - visible.length;
      moreBox.innerHTML = rest > 0
        ? `<button type="button" class="btn btn-crystal" id="loadMoreBtn">Ver más cortes (${rest} más)</button>`
        : `<small class="muted">Mostrando ${filtered.length} de ${state.products.length} productos</small>`;
    }

    grid.innerHTML = visible.map((p) => {
      const u = state.cardUnitState[p.id] || { mode: defaultMode(p), val: 1, cutOption: p.cutOptions?.[0] || 'Estándar' };
      if (!allowedModes(p).includes(u.mode)) u.mode = defaultMode(p);
      const weightKg = computeWeightKg(p, u);
      const calcPrice = linePrice(p, u.mode, u.val, weightKg);
      const outOfStock = isOut(p);
      const lowStock = !outOfStock && isLow(p);

      // Al cliente solo se le avisa cuando quedan pocos kilos o se agotó; nunca se muestran kilos
      let stockBadge = '';
      if (outOfStock) stockBadge = `<span class="stock-pill stock-out">Agotado hoy</span>`;
      else if (lowStock) stockBadge = `<span class="stock-pill stock-low">Pocos kilos</span>`;

      let quickChips = '';
      let inputStep = '0.25';
      let unitLabel = 'kg';

      if (u.mode === 'gramos') {
        quickChips = [50, 100, 250, 500, 1000]
          .map((g) => `<button type="button" class="qty-chip" data-pid="${p.id}" data-val="${g}">${g}g</button>`)
          .join('');
        inputStep = '5';
        unitLabel = 'gramos';
      } else if (u.mode === 'piezas') {
        quickChips = [1, 2, 4, 6]
          .map((n) => `<button type="button" class="qty-chip" data-pid="${p.id}" data-val="${n}">${n} pza${n > 1 ? 's' : ''}</button>`)
          .join('');
        inputStep = '1';
        unitLabel = `${p.pieceLabel || 'pieza'} (≈${weightKg} kg)`;
      } else {
        quickChips = [0.5, 1, 1.5, 2]
          .map((k) => `<button type="button" class="qty-chip" data-pid="${p.id}" data-val="${k}">${k} kg</button>`)
          .join('');
        inputStep = '0.25';
        unitLabel = 'kilos';
      }

      const cutOpts = (p.cutOptions || ['Corte estándar'])
        .map((opt) => `<option value="${opt}" ${u.cutOption === opt ? 'selected' : ''}>🔪 ${opt}</option>`)
        .join('');

      return `
        <article class="product-card glass-card">
          <div class="prod-img-wrap">
            <img src="${p.image || 'assets/img/cortes-cerdo.jpg'}" alt="${p.name}" loading="lazy" />
            <span class="prod-badge">${p.badge || p.category}</span>
            ${stockBadge}
          </div>
          <div class="prod-body">
            <div class="prod-title-row">
              <h3>${p.name}</h3>
              <div class="prod-price">
                ${saleUnitOf(p) === 'pieza' && Number(p.pricePerPiece) > 0
                  ? `<strong>${formatMXN(p.pricePerPiece)}</strong><small>por ${p.pieceLabel || 'pieza'}</small>`
                  : `<strong>${formatMXN(p.pricePerKg)}</strong><small>por kilo</small>
                     ${saleUnitOf(p) === 'ambos' && Number(p.pricePerPiece) > 0 ? `<small class="piece-price">${formatMXN(p.pricePerPiece)} por ${p.pieceLabel || 'pieza'}</small>` : ''}`}
              </div>
            </div>
            <p class="prod-desc">${p.shortDesc}</p>
            <div class="how-to-ask-tip">
              <strong>💡 Cómo pedirlo:</strong> ${p.howToAsk}
            </div>

            <div class="unit-selector-box">
              <div class="unit-tabs">
                ${allowedModes(p).map((m) => `<button type="button" class="unit-tab ${u.mode === m ? 'active' : ''}" data-pid="${p.id}" data-mode="${m}">${{ gramos: 'Gramos', kg: 'Kilos', piezas: 'Piezas' }[m]}</button>`).join('')}
              </div>

              <div class="qty-Quick-row">${quickChips}</div>
              ${u.mode === 'gramos' ? `<small class="qty-hint">Desde ${MIN_GRAMS} g, de 5 en 5 g, sin límite.</small>` : ''}

              <div class="qty-input-row">
                ${u.mode === 'gramos' ? `<button type="button" class="qty-step" data-pid="${p.id}" data-delta="-5" aria-label="Quitar 5 gramos">−5</button>` : ''}
                <input type="number" min="${u.mode === 'gramos' ? MIN_GRAMS : u.mode === 'piezas' ? 1 : 0.1}" step="${inputStep}" value="${u.val}" data-pid="${p.id}" class="prod-qty-input" inputmode="${u.mode === 'kg' ? 'decimal' : 'numeric'}" />
                ${u.mode === 'gramos' ? `<button type="button" class="qty-step" data-pid="${p.id}" data-delta="5" aria-label="Agregar 5 gramos">+5</button>` : ''}
                <span class="qty-unit-lbl">${unitLabel}</span>
              </div>

              <select class="cut-select" data-pid="${p.id}">
                ${cutOpts}
              </select>

              <button type="button" class="btn btn-primary btn-block add-cart-btn" data-pid="${p.id}" ${outOfStock ? 'disabled style="opacity:0.5;cursor:not-allowed;"' : ''}>
                ${outOfStock ? 'Temporalmente Agotado' : `🛒 Agregar · ${formatMXN(calcPrice)}`}
              </button>
            </div>
          </div>
        </article>
      `;
    }).join('');
  }

  // Event delegation on product grid
  document.getElementById('productsGrid')?.addEventListener('click', (e) => {
    const modeBtn = e.target.closest('.unit-tab');
    if (modeBtn) {
      const pid = modeBtn.dataset.pid;
      const mode = modeBtn.dataset.mode;
      const curr = state.cardUnitState[pid];
      curr.mode = mode;
      curr.val = mode === 'gramos' ? 500 : mode === 'piezas' ? 2 : 1;
      renderProducts();
      return;
    }

    const stepBtn = e.target.closest('.qty-step');
    if (stepBtn) {
      const u = state.cardUnitState[stepBtn.dataset.pid];
      u.val = normalizeGrams(normalizeGrams(u.val) + Number(stepBtn.dataset.delta));
      renderProducts();
      return;
    }

    const chip = e.target.closest('.qty-chip');
    if (chip) {
      const pid = chip.dataset.pid;
      state.cardUnitState[pid].val = Number(chip.dataset.val);
      renderProducts();
      return;
    }

    const addBtn = e.target.closest('.add-cart-btn');
    if (addBtn) {
      const pid = addBtn.dataset.pid;
      const prod = state.products.find((x) => x.id === pid);
      if (!prod || isOut(prod)) return;
      const u = state.cardUnitState[pid];
      if (u.mode === 'gramos') u.val = normalizeGrams(u.val);
      const weightKg = computeWeightKg(prod, u);
      if (weightKg <= 0) return;

      addToCart({
        productId: prod.id,
        name: prod.name,
        unitMode: u.mode,
        quantityInput: u.val,
        weightKg,
        pricePerKg: prod.pricePerKg,
        pricePerPiece: Number(prod.pricePerPiece || 0),
        cutOption: u.cutOption
      });
    }
  });

  document.getElementById('productsGrid')?.addEventListener('input', (e) => {
    if (e.target.classList.contains('prod-qty-input')) {
      const pid = e.target.dataset.pid;
      const prod = state.products.find((x) => x.id === pid);
      state.cardUnitState[pid].val = Math.max(0.05, Number(e.target.value || 0));
      const weightKg = computeWeightKg(prod, state.cardUnitState[pid]);
      const card = e.target.closest('.product-card');
      const btn = card?.querySelector('.add-cart-btn');
      if (btn && !isOut(prod)) {
        btn.textContent = `🛒 Agregar · ${formatMXN(linePrice(prod, state.cardUnitState[pid].mode, state.cardUnitState[pid].val, weightKg))}`;
      }
      if (state.cardUnitState[pid].mode === 'piezas') {
        const lbl = card?.querySelector('.qty-unit-lbl');
        if (lbl) lbl.textContent = `${prod.pieceLabel || 'pieza'} (≈${weightKg} kg)`;
      }
    }
  });

  document.getElementById('productsGrid')?.addEventListener('change', (e) => {
    if (e.target.classList.contains('prod-qty-input')) {
      const u = state.cardUnitState[e.target.dataset.pid];
      if (u && u.mode === 'gramos') {
        u.val = normalizeGrams(e.target.value);
        renderProducts();
      }
      return;
    }
    if (e.target.classList.contains('cut-select')) {
      const pid = e.target.dataset.pid;
      state.cardUnitState[pid].cutOption = e.target.value;
    }
  });

  document.getElementById('catalogMore')?.addEventListener('click', (e) => {
    if (e.target.closest('#loadMoreBtn')) {
      state.pageSize += 12;
      renderProducts();
    }
  });

  document.getElementById('zoneFilter')?.addEventListener('change', (e) => {
    state.activeZone = e.target.value;
    state.pageSize = 12;
    renderProducts();
  });

  // Píldoras de categoría generadas desde los productos (Cerdo Fresco, Carnitas, etc.)
  function renderCategoryPills() {
    const box = document.getElementById('categoryFilters');
    if (!box) return;
    const cats = [...new Set(state.products.map((p) => p.category).filter(Boolean))];
    box.innerHTML = [
      `<button class="pill active" data-cat="all">Todos</button>`,
      ...cats.map((c) => `<button class="pill" data-cat="${c}">${c}</button>`),
      `<button class="pill" data-cat="available">Disponibles hoy</button>`
    ].join('');
    const zf = document.getElementById('zoneFilter');
    if (zf && window.PigAnatomy) {
      const zones = window.PigAnatomy.zones;
      zf.innerHTML = `<option value="all">🐷 Todas las partes del puerquito</option>` +
        Object.values(zones).map((z) => `<option value="${z.id}">${z.title}</option>`).join('') +
        `<option value="varias">Varias partes / Carnitas</option>`;
    }
  }

  // Search & Category Filters
  document.getElementById('searchInput')?.addEventListener('input', (e) => {
    state.searchQuery = e.target.value.trim();
    state.pageSize = 12;
    renderProducts();
  });

  document.getElementById('categoryFilters')?.addEventListener('click', (e) => {
    const btn = e.target.closest('.pill');
    if (!btn) return;
    document.querySelectorAll('#categoryFilters .pill').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    state.activeCategory = btn.dataset.cat;
    state.pageSize = 12;
    renderProducts();
  });

  // Pig Anatomy Interactive Diagram
  function initPigAnatomy() {
    renderAnatomyView(state.activeAnatomyZone);
  }

  function renderAnatomyView(zoneKey) {
    state.activeAnatomyZone = zoneKey;
    const svgBox = document.getElementById('pigSvgContainer');
    const quickBox = document.getElementById('zoneQuickButtons');
    const detailBox = document.getElementById('anatomyDetailPanel');
    if (!svgBox || !detailBox) return;

    svgBox.innerHTML = window.PigAnatomy.getSVGMarkup(zoneKey);

    const zones = window.PigAnatomy.zones;
    quickBox.innerHTML = Object.values(zones).map((z) => `
      <button type="button" class="zone-btn ${z.id === zoneKey ? 'active' : ''}" data-zone="${z.id}">
        ${z.title.replace(/^\d+\.\s*/, '')}
      </button>
    `).join('');

    const info = zones[zoneKey] || zones.lomo;
    const matchedProducts = state.products.filter((p) => p.anatomyZone === zoneKey);

    detailBox.innerHTML = `
      <div>
        <span class="eyebrow">Región Anatómica Seleccionada</span>
        <h3>${info.title}</h3>
        <p style="color:var(--text-muted);font-size:0.9rem;">${info.subtitle}</p>
      </div>

      <div>
        <strong style="font-size:0.84rem;display:block;margin-bottom:0.45rem;">🥩 Piezas que salen de esta parte:</strong>
        <div class="anatomy-cuts-tags">
          ${info.cutsList.map((c) => `<span class="cut-tag">${c}</span>`).join('')}
        </div>
      </div>

      <div class="anatomy-info-block">
        <p style="margin-bottom:0.45rem;"><strong>🍳 Ideal para preparar:</strong> ${info.bestFor}</p>
        <p><strong>🔪 Consejo del carnicero:</strong> ${info.butcherTip}</p>
      </div>

      <div class="anatomy-matched-prods">
        <strong style="font-size:0.84rem;">Cortes disponibles de esta zona en tienda:</strong>
        ${matchedProducts.length ? matchedProducts.map((mp) => `
          <div class="mini-prod-row">
            <div>
              <strong>${mp.name}</strong>
              <small style="display:block;color:var(--text-muted);">${saleUnitOf(mp) === 'pieza' && Number(mp.pricePerPiece) > 0 ? `${formatMXN(mp.pricePerPiece)} por ${mp.pieceLabel || 'pieza'}` : `${formatMXN(mp.pricePerKg)}/kg`}${isOut(mp) ? ' · Agotado hoy' : isLow(mp) ? ' · Pocos kilos' : ''}</small>
            </div>
            <button type="button" class="btn btn-primary btn-sm quick-anatomy-add" data-pid="${mp.id}" ${isOut(mp) ? 'disabled' : ''}>
              ${saleUnitOf(mp) === 'pieza' ? '+ 1 al carrito' : '+ 1 kg al carrito'}
            </button>
          </div>
        `).join('') : '<small style="color:var(--text-muted);">Consulta disponibilidad directa por WhatsApp para cortes especiales sobre pedido.</small>'}
      </div>
    `;

    // Bind SVG clicks
    svgBox.querySelectorAll('.pig-zone').forEach((el) => {
      el.addEventListener('click', () => renderAnatomyView(el.dataset.zone));
    });
  }

  document.getElementById('zoneQuickButtons')?.addEventListener('click', (e) => {
    const btn = e.target.closest('.zone-btn');
    if (btn) renderAnatomyView(btn.dataset.zone);
  });

  document.getElementById('anatomyDetailPanel')?.addEventListener('click', (e) => {
    const btn = e.target.closest('.quick-anatomy-add');
    if (!btn) return;
    const prod = state.products.find((p) => p.id === btn.dataset.pid);
    if (!prod) return;
    const byPiece = saleUnitOf(prod) === 'pieza';
    addToCart({
      productId: prod.id,
      name: prod.name,
      unitMode: byPiece ? 'piezas' : 'kg',
      quantityInput: 1,
      weightKg: byPiece ? Number(prod.avgPieceWeightKg || 0.25) : 1,
      pricePerKg: prod.pricePerKg,
      pricePerPiece: Number(prod.pricePerPiece || 0),
      cutOption: prod.cutOptions?.[0] || 'Corte estándar'
    });
  });

  // Recipes Section
  function renderRecipes() {
    const grid = document.getElementById('recipesGrid');
    if (!grid) return;

    grid.innerHTML = state.recipes.map((r) => {
      const prod = state.products.find((p) => p.id === r.productId);
      const priceEst = prod ? prod.pricePerKg * r.recommendedKg : 0;
      return `
        <article class="recipe-card glass-card">
          <div class="recipe-meta">
            <span>⏱️ ${r.prepTime}</span>
            <span>👥 ${r.servings}</span>
            <span>⭐ ${r.difficulty}</span>
          </div>
          <h3>${r.title}</h3>
          <div class="recipe-tip-box">
            <strong>🗣️ Cómo pedir la pieza:</strong><br/>
            ${r.howToOrderTip}
          </div>
          <p style="font-size:0.82rem;color:#fde68a;"><strong>🌿 Especias clave:</strong> ${r.spicesSummary}</p>
          <ol class="recipe-steps">
            ${(r.steps || []).map((st) => `<li>${st}</li>`).join('')}
          </ol>
          ${prod ? `
            <button type="button" class="btn btn-crystal btn-block add-recipe-btn" data-rid="${r.id}" style="margin-top:auto;">
              🛒 Agregar ${r.recommendedKg} kg de ${prod.name} (${formatMXN(priceEst)})
            </button>
          ` : ''}
        </article>
      `;
    }).join('');
  }

  document.getElementById('recipesGrid')?.addEventListener('click', (e) => {
    const btn = e.target.closest('.add-recipe-btn');
    if (!btn) return;
    const rec = state.recipes.find((r) => r.id === btn.dataset.rid);
    const prod = state.products.find((p) => p.id === rec?.productId);
    if (!rec || !prod) return;
    addToCart({
      productId: prod.id,
      name: prod.name,
      unitMode: 'kg',
      quantityInput: rec.recommendedKg,
      weightKg: rec.recommendedKg,
      pricePerKg: prod.pricePerKg,
      cutOption: prod.cutOptions?.[0] || 'Para receta'
    });
  });

  // Smart Portion & Spices Calculator
  function runPortionCalculator() {
    const adults = Math.max(1, Number(document.getElementById('calcAdults')?.value || 6));
    const kids = Math.max(0, Number(document.getElementById('calcKids')?.value || 0));
    const meal = document.getElementById('calcMealType')?.value || 'parrillada';
    const mult = Number(document.getElementById('calcAppetite')?.value || 1);

    const rawKgPerAdult = 0.26 * mult;
    const rawKgPerKid = 0.14 * mult;
    const totalKg = Number(Math.max(0.5, adults * rawKgPerAdult + kids * rawKgPerKid).toFixed(2));

    const presets = {
      parrillada: {
        cuts: [
          { id: 'prod-costilla', ratio: 0.45, cut: 'Tira entera para asar / BBQ' },
          { id: 'prod-chuleta', ratio: 0.35, cut: 'Corte grueso para parrilla' },
          { id: 'prod-chorizo', ratio: 0.20, cut: 'En bolitas tradicionales' }
        ],
        spices: [
          { name: 'Sal de grano artesanal', gPerKg: 18 },
          { name: 'Pimienta negra quebrada', gPerKg: 6 },
          { name: 'Ajo granulado / fresco', gPerKg: 10 }
        ]
      },
      pastor: {
        cuts: [
          { id: 'prod-aguja', ratio: 0.65, cut: 'Bistec delgado para pastor/tacos' },
          { id: 'prod-cecina', ratio: 0.35, cut: 'Cortada en fajitas para tacos' }
        ],
        spices: [
          { name: 'Pasta de Achiote puro', gPerKg: 28 },
          { name: 'Chile Guajillo limpio', gPerKg: 25 },
          { name: 'Ajo y Orégano Oaxaqueño', gPerKg: 14 }
        ]
      },
      carnitas: {
        cuts: [
          { id: 'prod-costilla', ratio: 0.35, cut: 'En trozos para guisado (4 cm)' },
          { id: 'prod-panceta', ratio: 0.30, cut: 'Tiras con piel cuadriculada (chicharrón)' },
          { id: 'prod-chamorro', ratio: 0.35, cut: 'Chamorro entero rayado para adobo' }
        ],
        spices: [
          { name: 'Sal de grano artesanal', gPerKg: 20 },
          { name: 'Hojas de Laurel y Tomillo', gPerKg: 5 },
          { name: 'Ajo criollo entero', gPerKg: 15 }
        ]
      },
      pozole: {
        cuts: [
          { id: 'prod-cabeza', ratio: 0.45, cut: 'Porción pozolera limpia' },
          { id: 'prod-pierna', ratio: 0.55, cut: 'Trozo entero para hornear/deshebrar' }
        ],
        spices: [
          { name: 'Orégano Oaxaqueño aromático', gPerKg: 12 },
          { name: 'Chile Guajillo (para pozole rojo)', gPerKg: 22 },
          { name: 'Laurel y Ajo', gPerKg: 14 }
        ]
      },
      guisado: {
        cuts: [
          { id: 'prod-costilla', ratio: 0.6, cut: 'En trozos para guisado (4 cm)' },
          { id: 'prod-pierna', ratio: 0.4, cut: 'Trozos para guisado' }
        ],
        spices: [
          { name: 'Chile Guajillo / Morita', gPerKg: 24 },
          { name: 'Comino entero molido', gPerKg: 5 },
          { name: 'Ajo y Sal de grano', gPerKg: 16 }
        ]
      },
      horno: {
        cuts: [
          { id: 'prod-lomo', ratio: 0.6, cut: 'Caña entera para horno' },
          { id: 'prod-pierna', ratio: 0.4, cut: 'Trozo entero para hornear/deshebrar' }
        ],
        spices: [
          { name: 'Chile Guajillo y Ancho (adobo)', gPerKg: 26 },
          { name: 'Pimienta negra y Laurel', gPerKg: 8 },
          { name: 'Ajo y Sal de grano', gPerKg: 18 }
        ]
      }
    };

    const plan = presets[meal] || presets.parrillada;
    let estTotalCost = 0;
    state.lastCalculatedPack = [];

    const cutsHtml = plan.cuts.map((c) => {
      const prod = state.products.find((p) => p.id === c.id) || state.products[0];
      if (!prod) return '';
      const kg = Number((totalKg * c.ratio).toFixed(2));
      const cost = kg * prod.pricePerKg;
      estTotalCost += cost;
      state.lastCalculatedPack.push({
        productId: prod.id,
        name: prod.name,
        unitMode: 'kg',
        quantityInput: kg,
        weightKg: kg,
        pricePerKg: prod.pricePerKg,
        cutOption: c.cut
      });
      return `<li>🥩 <strong>${kg} kg</strong> de ${prod.name} <small style="color:var(--text-muted);">(${c.cut}) — ${formatMXN(cost)}</small></li>`;
    }).join('');


    const box = document.getElementById('calcResultBox');
    if (box) {
      box.innerHTML = `
        <div class="calc-kpi-row">
          <div class="calc-kpi">
            <small>Carne Total Sugerida</small>
            <strong>${totalKg} kg</strong>
          </div>
          <div class="calc-kpi">
            <small>Presupuesto Estimado</small>
            <strong>${formatMXN(estTotalCost)}</strong>
          </div>
        </div>
        <h4 style="margin-bottom:0.45rem;font-size:0.92rem;">Piezas ideales recomendadas:</h4>
        <ul class="calc-list">${cutsHtml}</ul>
        <button type="button" class="btn btn-primary btn-block" id="addPackToCartBtn">
          🛒 Agregar este paquete completo al carrito
        </button>
      `;

      document.getElementById('addPackToCartBtn')?.addEventListener('click', () => {
        state.lastCalculatedPack.forEach((item) => addToCart(item, false));
        showToast('✅ Paquete calculado agregado a tu pedido');
        openCartDrawer();
      });
    }
  }

  document.getElementById('portionCalcForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    runPortionCalculator();
  });

  // Public Leaflet Map (Matriz & Sucursales)
  function initPublicMap() {
    const listEl = document.getElementById('publicBranchesList');
    const mapEl = document.getElementById('publicMap');
    if (!listEl || !mapEl) return;

    const branches = state.branches.length ? state.branches : [
      { id: 'b1', name: 'Carnicería Carmelita — Matriz', type: 'matriz', address: 'Oaxaca de Juárez', phone: '+52 951 204 7116', schedule: '6:30 AM - 6:00 PM', lat: 17.0581, lng: -96.7266, deliveryRadiusKm: 8 }
    ];

    listEl.innerHTML = branches.map((b, idx) => `
      <div class="branch-card glass-card ${idx === 0 ? 'active' : ''}" data-bid="${b.id}">
        <span class="branch-type-badge ${b.type === 'matriz' ? 'badge-matriz' : 'badge-sucursal'}">
          ${b.type === 'matriz' ? '⭐ Matriz Principal' : '📍 Sucursal'}
        </span>
        <h3>${b.name}</h3>
        <p style="font-size:0.86rem;color:var(--text-muted);margin:0.3rem 0;">${b.address}</p>
        <p style="font-size:0.82rem;">🕒 ${b.schedule} · 📱 ${b.phone}</p>
        ${b.notes ? `<small style="display:block;color:#ffb39e;margin-top:0.35rem;">${b.notes}</small>` : ''}
        <div style="margin-top:0.65rem;display:flex;gap:0.5rem;flex-wrap:wrap;">
          <a href="https://www.google.com/maps?q=${b.lat},${b.lng}" target="_blank" rel="noopener" class="btn btn-crystal btn-sm">🗺️ Cómo llegar</a>
        </div>
      </div>
    `).join('');

    if (typeof L === 'undefined') return;
    const first = branches[0];

    // El mapa (y sus mosaicos de internet) se carga solo cuando la sección está cerca de la pantalla
    const drawMap = () => {
    if (state.map) return;
    state.map = L.map('publicMap').setView([first.lat, first.lng], 13);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap'
    }).addTo(state.map);

    branches.forEach((b) => {
      const iconHtml = `<div style="background:${b.type === 'matriz' ? '#e8452c' : '#2563eb'};color:#fff;width:34px;height:34px;border-radius:50%;display:grid;place-items:center;font-size:16px;border:3px solid #fff;box-shadow:0 4px 12px rgba(0,0,0,0.45);">${b.type === 'matriz' ? '🥩' : '📍'}</div>`;
      const customIcon = L.divIcon({ html: iconHtml, className: '', iconSize: [34, 34], iconAnchor: [17, 17] });

      const marker = L.marker([b.lat, b.lng], { icon: customIcon })
        .addTo(state.map)
        .bindPopup(`<strong>${b.name}</strong><br/>${b.address}<br/><small>${b.schedule}</small>`);

      if (b.type === 'matriz' && b.deliveryRadiusKm) {
        L.circle([b.lat, b.lng], {
          radius: Number(b.deliveryRadiusKm) * 1000,
          color: '#e8452c',
          fillColor: '#ff5c3d',
          fillOpacity: 0.08,
          weight: 1.5
        }).addTo(state.map);
      }

      state.mapMarkers[b.id] = { marker, branch: b };
    });
    };
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        if (entries.some((en) => en.isIntersecting)) { io.disconnect(); drawMap(); }
      }, { rootMargin: '300px' });
      io.observe(mapEl);
    } else {
      drawMap();
    }

    listEl.addEventListener('click', (e) => {
      const card = e.target.closest('.branch-card');
      if (!card) return;
      listEl.querySelectorAll('.branch-card').forEach((c) => c.classList.remove('active'));
      card.classList.add('active');
      if (!state.map) drawMap();
      const entry = state.mapMarkers[card.dataset.bid];
      if (entry && state.map) {
        state.map.flyTo([entry.branch.lat, entry.branch.lng], 15, { duration: 0.8 });
        entry.marker.openPopup();
      }
    });
  }

  // Cart & Checkout Logic
  function addToCart(item, notify = true) {
    const existing = state.cart.find(
      (x) => x.productId === item.productId && x.cutOption === item.cutOption && x.unitMode === item.unitMode
    );
    if (existing) {
      existing.quantityInput = Number((Number(existing.quantityInput) + Number(item.quantityInput)).toFixed(2));
      existing.weightKg = Number((existing.weightKg + item.weightKg).toFixed(3));
    } else {
      state.cart.push({ ...item, cartItemId: 'ci-' + Date.now() + Math.random().toString(16).slice(2, 6) });
    }
    saveCart();
    if (notify) showToast(`🛒 Agregado: ${item.name} (${item.weightKg} kg)`);
  }

  function populateCheckoutSelectors() {
    const branchSel = document.getElementById('chkBranch');
    if (branchSel) {
      branchSel.innerHTML = state.branches.map((b) => `
        <option value="${b.id}">${b.type === 'matriz' ? '⭐ ' : '📍 '}${b.name} (${b.address})</option>
      `).join('');
    }

    const bankSel = document.getElementById('chkBankSelect');
    if (bankSel) {
      if (state.bankAccounts.length) {
        bankSel.innerHTML = state.bankAccounts.map((acc) => `
          <option value="${acc.id}" ${acc.isPrimary ? 'selected' : ''}>${acc.bankName} — ${acc.holderName}</option>
        `).join('');
        renderSelectedBankDetails();
      } else {
        bankSel.innerHTML = `<option value="">Confirmar cuenta directamente por WhatsApp</option>`;
      }
    }
  }

  function renderSelectedBankDetails() {
    const bankSel = document.getElementById('chkBankSelect');
    const detailEl = document.getElementById('selectedBankDetails');
    if (!bankSel || !detailEl) return;

    const acc = state.bankAccounts.find((a) => a.id === bankSel.value) || state.bankAccounts[0];
    if (!acc) {
      detailEl.innerHTML = '<small>Solicita los datos de transferencia por WhatsApp al confirmar.</small>';
      return;
    }

    detailEl.innerHTML = `
      <div><strong>🏦 Banco:</strong> ${acc.bankName}</div>
      <div><strong>👤 Beneficiario:</strong> ${acc.holderName}</div>
      ${acc.clabe ? `<div><strong>🔢 CLABE (18 dígitos):</strong> <code>${acc.clabe}</code> <button type="button" class="qty-chip" id="copyClabeBtn" data-copy="${acc.clabe}">Copiar</button></div>` : ''}
      ${acc.cardNumber ? `<div><strong>💳 Tarjeta / Depósito OXXO:</strong> <code>${acc.cardNumber}</code></div>` : ''}
      ${acc.accountNumber ? `<div><strong>📄 Cuenta:</strong> <code>${acc.accountNumber}</code></div>` : ''}
      <div style="color:#a7f3d0;margin-top:0.25rem;">ℹ️ ${acc.instructions}</div>
    `;

    document.getElementById('copyClabeBtn')?.addEventListener('click', (e) => {
      navigator.clipboard?.writeText(e.target.dataset.copy);
      showToast('📋 CLABE copiada al portapapeles');
    });
  }

  document.getElementById('chkBankSelect')?.addEventListener('change', renderSelectedBankDetails);

  function updateCartUI() {
    const badge = document.getElementById('cartCountBadge');
    const itemsBox = document.getElementById('cartItemsContainer');
    const form = document.getElementById('checkoutForm');
    const successBox = document.getElementById('orderSuccessBox');

    if (badge) badge.textContent = state.cart.length;

    if (!itemsBox || !form) return;

    if (!state.cart.length) {
      itemsBox.innerHTML = `
        <div style="text-align:center;padding:2.2rem 1rem;color:var(--text-muted);">
          <div style="font-size:2.4rem;margin-bottom:0.5rem;">🥩</div>
          <p>Tu carrito aún está vacío.</p>
          <small>Agrega tus piezas por gramos, kilos o piezas desde el catálogo.</small>
        </div>
      `;
      form.classList.add('hidden');
      return;
    }

    successBox?.classList.add('hidden');
    form.classList.remove('hidden');

    let subtotal = 0;
    itemsBox.innerHTML = state.cart.map((it) => {
      const line = linePrice(it, it.unitMode, it.quantityInput, it.weightKg);
      subtotal += line;
      const unitDesc = it.unitMode === 'gramos'
        ? `${it.quantityInput} g (${it.weightKg} kg)`
        : it.unitMode === 'piezas'
          ? `${it.quantityInput} pza(s) (≈${it.weightKg} kg)`
          : `${it.weightKg} kg`;

      return `
        <div class="cart-item">
          <div>
            <div class="cart-item-title">${it.name}</div>
            <div class="cart-item-sub">${unitDesc} · 🔪 ${it.cutOption}</div>
            <strong style="color:#ffb39e;font-size:0.88rem;">${formatMXN(line)}</strong>
          </div>
          <button type="button" class="btn-remove-item" data-cid="${it.cartItemId}" title="Quitar">✕</button>
        </div>
      `;
    }).join('');

    const deliveryType = document.querySelector('input[name="deliveryType"]:checked')?.value || 'domicilio';
    const freeMin = Number(state.settings.freeDeliveryMin || 450);
    const fee = deliveryType === 'domicilio'
      ? (subtotal >= freeMin ? 0 : Number(state.settings.deliveryFee || 35))
      : 0;
    const total = subtotal + fee;

    document.getElementById('sumSubtotal').textContent = formatMXN(subtotal);
    document.getElementById('sumDelivery').textContent = deliveryType === 'apartado'
      ? 'Sin costo (Apartado)'
      : (fee === 0 ? '¡GRATIS!' : formatMXN(fee));
    document.getElementById('sumTotal').textContent = formatMXN(total);

    const payMethod = document.querySelector('input[name="paymentMethod"]:checked')?.value || 'mercadopago';
    const submitBtn = document.getElementById('submitOrderBtn');
    if (submitBtn) {
      if (payMethod === 'mercadopago') {
        submitBtn.textContent = `💳 Pagar y Confirmar con Mercado Pago (${formatMXN(total)})`;
      } else if (payMethod === 'deposito') {
        submitBtn.textContent = `🏦 Generar Folio para Depósito (${formatMXN(total)})`;
      } else {
        submitBtn.textContent = `✅ Confirmar Pedido (${formatMXN(total)})`;
      }
    }
  }

  document.getElementById('cartItemsContainer')?.addEventListener('click', (e) => {
    const rm = e.target.closest('.btn-remove-item');
    if (!rm) return;
    state.cart = state.cart.filter((x) => x.cartItemId !== rm.dataset.cid);
    saveCart();
  });

  // Delivery vs Apartado toggle
  document.querySelectorAll('input[name="deliveryType"]').forEach((radio) => {
    radio.addEventListener('change', () => {
      const val = document.querySelector('input[name="deliveryType"]:checked')?.value;
      document.getElementById('lblDomicilio')?.classList.toggle('active', val === 'domicilio');
      document.getElementById('lblApartado')?.classList.toggle('active', val === 'apartado');
      document.getElementById('deliveryAddressFields')?.classList.toggle('hidden', val === 'apartado');
      updateCartUI();
    });
  });

  // Payment method toggle
  document.querySelectorAll('input[name="paymentMethod"]').forEach((radio) => {
    radio.addEventListener('change', () => {
      const val = document.querySelector('input[name="paymentMethod"]:checked')?.value;
      document.querySelectorAll('.pay-option').forEach((lbl) => {
        lbl.classList.toggle('active', lbl.dataset.pay === val);
      });
      document.getElementById('bankDepositBox')?.classList.toggle('hidden', val !== 'deposito');
      updateCartUI();
    });
  });

  // Open / Close Cart Drawer
  function openCartDrawer() {
    document.getElementById('cartDrawer')?.classList.add('open');
    document.getElementById('cartBackdrop')?.classList.add('open');
    if (state.map) setTimeout(() => state.map.invalidateSize(), 200);
  }
  function closeCartDrawer() {
    document.getElementById('cartDrawer')?.classList.remove('open');
    document.getElementById('cartBackdrop')?.classList.remove('open');
  }
  document.getElementById('openCartBtn')?.addEventListener('click', openCartDrawer);
  document.getElementById('closeCartBtn')?.addEventListener('click', closeCartDrawer);
  document.getElementById('cartBackdrop')?.addEventListener('click', closeCartDrawer);

  // Mobile Menu
  document.getElementById('mobileMenuBtn')?.addEventListener('click', () => {
    document.getElementById('navLinks')?.classList.toggle('open');
  });

  // Submit Order + Mercado Pago / Deposit / WhatsApp Flow
  document.getElementById('checkoutForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!state.cart.length) return;

    const deliveryType = document.querySelector('input[name="deliveryType"]:checked')?.value || 'domicilio';
    const paymentMethod = document.querySelector('input[name="paymentMethod"]:checked')?.value || 'mercadopago';
    const customerName = document.getElementById('chkName').value.trim();
    const customerPhone = document.getElementById('chkPhone').value.trim();
    const branchId = document.getElementById('chkBranch').value;
    const branchObj = state.branches.find((b) => b.id === branchId);
    const address = deliveryType === 'domicilio'
      ? document.getElementById('chkAddress').value.trim()
      : `Apartado en ${branchObj?.name || 'Sucursal'}`;

    if (deliveryType === 'domicilio' && !address) {
      showToast('⚠️ Ingresa tu dirección para la entrega a domicilio');
      return;
    }

    const bankId = document.getElementById('chkBankSelect')?.value;
    const bankAcc = state.bankAccounts.find((b) => b.id === bankId) || state.bankAccounts[0];

    const submitBtn = document.getElementById('submitOrderBtn');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Procesando pedido...';

    try {
      const payload = {
        customerName,
        customerPhone,
        deliveryType,
        branchId,
        address,
        reference: document.getElementById('chkReference').value.trim(),
        scheduledTime: document.getElementById('chkTime').value.trim(),
        paymentMethod,
        paymentAccountName: paymentMethod === 'deposito'
          ? (bankAcc?.bankName || 'Depósito Bancario')
          : paymentMethod === 'mercadopago'
            ? 'Mercado Pago'
            : 'Efectivo',
        notes: document.getElementById('chkNotes').value.trim(),
        items: state.cart
      };

      const res = await window.StoreService.createOrder(payload);
      const order = res.order;

      // Refresh stock locally
      const fresh = await window.StoreService.getBootstrap();
      state.products = fresh.products || state.products;
      renderProducts();

      // Handle Mercado Pago Preference
      let mpInfoHtml = '';
      if (paymentMethod === 'mercadopago') {
        const mpPref = await window.StoreService.createMercadoPagoPreference({
          orderId: order.id,
          items: order.items,
          deliveryFee: order.deliveryFee,
          payerName: customerName,
          originUrl: window.location.origin
        });

        if (mpPref.checkoutUrl) {
          mpInfoHtml = `
            <a href="${mpPref.checkoutUrl}" target="_blank" rel="noopener" class="btn btn-primary btn-block">
              💳 Abrir Pasarela Segura de Mercado Pago
            </a>
          `;
          window.open(mpPref.checkoutUrl, '_blank');
        } else {
          mpInfoHtml = `
            <div style="background:rgba(59,130,246,0.16);border:1px solid rgba(59,130,246,0.45);padding:0.75rem;border-radius:10px;font-size:0.82rem;">
              💳 <strong>Preferencia Mercado Pago Generada (${mpPref.preferenceId})</strong><br/>
              Modo Sandbox/Demo activo. Cuando el administrador configure su Access Token de producción en <code>/admin</code>, redirigirá automáticamente al checkout oficial de Mercado Pago.
            </div>
          `;
        }
      } else if (paymentMethod === 'deposito' && bankAcc) {
        mpInfoHtml = `
          <div style="background:rgba(0,0,0,0.28);padding:0.8rem;border-radius:10px;text-align:left;font-size:0.82rem;">
            <strong>🏦 Datos para tu depósito (${bankAcc.bankName}):</strong><br/>
            Titular: ${bankAcc.holderName}<br/>
            ${bankAcc.clabe ? `CLABE: <code>${bankAcc.clabe}</code><br/>` : ''}
            ${bankAcc.cardNumber ? `Tarjeta/OXXO: <code>${bankAcc.cardNumber}</code><br/>` : ''}
            <strong>Concepto sugerido:</strong> ${order.id}
          </div>
        `;
      }

      // Build WhatsApp message link to +52 951 204 7116
      const waClean = (state.settings.whatsapp || '529512047116').replace(/\D/g, '');
      const lines = order.items.map((i) => `• ${i.name}: ${i.weightKg} kg (${i.cutOption}) - ${formatMXN(i.subtotal)}`).join('\n');
      const waMsg = [
        `🥩 *NUEVO PEDIDO ${order.id} — ${state.settings.shopName || 'Carnicería Carmelita'}*`,
        `👤 Cliente: ${order.customerName} (${order.customerPhone})`,
        `📦 Modalidad: ${order.deliveryType === 'apartado' ? 'APARTADO EN SUCURSAL' : 'ENTREGA A DOMICILIO'}`,
        `📍 Ubicación: ${order.address}`,
        `🕒 Horario: ${order.scheduledTime}`,
        `💳 Pago: ${order.paymentAccountName} — *Total: ${formatMXN(order.total)}*`,
        `\n*Detalle de cortes:*`,
        lines,
        order.notes ? `\n📝 Nota: ${order.notes}` : ''
      ].filter(Boolean).join('\n');

      const waOrderUrl = `https://wa.me/${waClean}?text=${encodeURIComponent(waMsg)}`;

      // Clear cart
      state.cart = [];
      saveCart();

      const successBox = document.getElementById('orderSuccessBox');
      document.getElementById('checkoutForm')?.classList.add('hidden');
      document.getElementById('cartItemsContainer').innerHTML = '';
      successBox.classList.remove('hidden');
      successBox.innerHTML = `
        <div style="font-size:2.4rem;">🎉</div>
        <h3>¡Pedido Registrado con Éxito!</h3>
        <p>Tu folio de seguimiento es <strong style="color:#fde68a;font-size:1.1rem;">${order.id}</strong></p>
        ${mpInfoHtml}
        <a href="${waOrderUrl}" target="_blank" rel="noopener" class="btn btn-whatsapp btn-block btn-lg">
          📲 Enviar Pedido / Comprobante por WhatsApp
        </a>
        <button type="button" class="btn btn-crystal btn-sm" id="newOrderResetBtn">Hacer otro pedido</button>
      `;

      document.getElementById('newOrderResetBtn')?.addEventListener('click', () => {
        successBox.classList.add('hidden');
        closeCartDrawer();
        updateCartUI();
      });
    } catch (err) {
      showToast('❌ Error al procesar: ' + err.message);
    } finally {
      submitBtn.disabled = false;
      updateCartUI();
    }
  });

  function checkMercadoPagoReturn() {
    const params = new URLSearchParams(window.location.search);
    const mpStatus = params.get('mp_status');
    const orderId = params.get('order');
    if (mpStatus && orderId) {
      showToast(`💳 Estado de pago Mercado Pago (${orderId}): ${mpStatus.toUpperCase()}`);
    }
  }

  // Virtual Butcher Assistant ("Don Carmelo")
  const chatWidget = document.getElementById('chatWidget');
  const chatMsgs = document.getElementById('chatMessages');

  document.getElementById('toggleChatBtn')?.addEventListener('click', () => {
    chatWidget?.classList.toggle('hidden');
  });
  document.getElementById('closeChatBtn')?.addEventListener('click', () => {
    chatWidget?.classList.add('hidden');
  });

  async function sendAssistantQuery(text) {
    if (!text.trim()) return;
    const uDiv = document.createElement('div');
    uDiv.className = 'msg user';
    uDiv.textContent = text;
    chatMsgs.appendChild(uDiv);
    chatMsgs.scrollTop = chatMsgs.scrollHeight;

    const res = await window.StoreService.askAssistant(text);
    const bDiv = document.createElement('div');
    bDiv.className = 'msg bot';
    bDiv.innerHTML = (res.reply || '').replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>').replace(/\n/g, '<br/>');
    chatMsgs.appendChild(bDiv);
    chatMsgs.scrollTop = chatMsgs.scrollHeight;
  }

  document.getElementById('chatForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const inp = document.getElementById('chatInput');
    const q = inp.value;
    inp.value = '';
    sendAssistantQuery(q);
  });

  document.querySelectorAll('.chip-q').forEach((chip) => {
    chip.addEventListener('click', () => sendAssistantQuery(chip.dataset.q));
  });

  init();
});
