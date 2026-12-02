/**
 * admin.js — Controlador Completo del Panel /admin de Carnicería Carmelita
 */
document.addEventListener('DOMContentLoaded', () => {
  const adm = {
    db: null,
    stockFilter: 'all',
    stockSearch: '',
    stockCategory: '',
    orderFilter: 'all',
    stockChartInstance: null,
    salesChartInstance: null,
    map: null,
    pickerMarker: null,
    branchMarkers: [],
    uploadedImageBase64: null
  };

  function toast(msg) {
    const box = document.getElementById('adminToastBox');
    if (!box) return;
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(() => el.remove(), 3400);
  }

  function mxn(n) {
    return '$' + Number(n || 0).toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  // Auth Flow
  async function checkSession() {
    const tok = window.StoreService.getToken();
    if (!tok) {
      showLogin();
      return;
    }
    try {
      await refreshAdminData();
      showAdminApp();
    } catch (err) {
      window.StoreService.setToken(null);
      showLogin();
    }
  }

  function showLogin() {
    document.getElementById('loginScreen')?.classList.remove('hidden');
    document.getElementById('adminApp')?.classList.add('hidden');
  }

  function showAdminApp() {
    document.getElementById('loginScreen')?.classList.add('hidden');
    document.getElementById('adminApp')?.classList.remove('hidden');
    setTimeout(() => {
      if (adm.map) adm.map.invalidateSize();
    }, 250);
  }

  document.getElementById('loginForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const u = document.getElementById('loginUser').value.trim();
    const p = document.getElementById('loginPass').value;
    const errBox = document.getElementById('loginError');
    errBox?.classList.add('hidden');

    try {
      await window.StoreService.login(u, p);
      await refreshAdminData();
      showAdminApp();
      toast('🔓 Bienvenido al Panel Administrativo');
    } catch (err) {
      if (errBox) {
        errBox.textContent = err.message || 'Credenciales inválidas';
        errBox.classList.remove('hidden');
      }
    }
  });

  document.getElementById('logoutBtn')?.addEventListener('click', () => {
    window.StoreService.setToken(null);
    showLogin();
  });

  // Tab Navigation
  const tabTitles = {
    dashboard: '📊 Resumen Operativo y Gráficas',
    pos: '💰 Punto de Venta — Registrar Ventas',
    purchases: '🚚 Compras y Reabastecimiento',
    stock: '📦 Inventario de Piezas y Especias',
    calculator: '🧮 Calculadora Inteligente de Abasto',
    orders: '🛵 Pedidos, Apartados y Domicilio',
    payments: '💳 Mercado Pago y Cuentas de Depósito',
    branches: '🗺️ Mapa de Matriz y Sucursales',
    customize: '✨ Personalizar Lobby y Seguridad'
  };

  function switchTab(tabId) {
    document.querySelectorAll('#sidebarNav .nav-item').forEach((b) => {
      b.classList.toggle('active', b.dataset.tab === tabId);
    });
    document.querySelectorAll('.tab-pane').forEach((pane) => {
      pane.classList.toggle('active', pane.id === `tab-${tabId}`);
    });
    const titleEl = document.getElementById('currentTabTitle');
    if (titleEl) titleEl.textContent = tabTitles[tabId] || 'Administración';

    document.querySelector('.sidebar')?.classList.remove('open');

    if (tabId === 'branches') {
      initOrRefreshBranchMap();
    }
  }

  document.getElementById('sidebarNav')?.addEventListener('click', (e) => {
    const btn = e.target.closest('.nav-item');
    if (btn) switchTab(btn.dataset.tab);
  });

  document.querySelectorAll('[data-goto]').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.goto));
  });

  document.getElementById('toggleSidebarBtn')?.addEventListener('click', () => {
    document.querySelector('.sidebar')?.classList.toggle('open');
  });

  // Load & Render All Admin Data
  async function refreshAdminData() {
    adm.db = await window.StoreService.getAdminState();
    const s = adm.db.settings || {};

    document.getElementById('admBrandName').textContent = s.shopName || 'Carnicería Carmelita';
    const waClean = (s.whatsapp || '529512047116').replace(/\D/g, '');
    const qWa = document.getElementById('admQuickWhatsapp');
    if (qWa) qWa.href = `https://wa.me/${waClean}`;

    const activeOrders = (adm.db.orders || []).filter((o) => o.status !== 'entregado' && o.status !== 'cancelado');
    document.getElementById('ordersCountPill').textContent = activeOrders.length;

    renderDashboard();
    renderPosTab();
    renderPurchasesTab();
    renderStockTab();
    await renderRestockCalculator();
    renderOrdersTab();
    renderPaymentsTab();
    renderBranchesList();
    populateCustomizeForm();
  }

  // 1. DASHBOARD & CHARTS
  function renderDashboard() {
    const salesRev = (adm.db.sales || []).reduce((a, x) => a + Number(x.total || 0), 0);
    const ordersRev = (adm.db.orders || [])
      .filter((o) => o.status !== 'cancelado')
      .reduce((a, x) => a + Number(x.total || 0), 0);
    const totalPurchases = (adm.db.purchases || []).reduce((a, x) => a + Number(x.totalCost || 0), 0);

    const lowMeats = (adm.db.products || []).filter((p) => p.stockKg < p.minStockKg);
    const lowSpices = (adm.db.spices || []).filter((sp) => sp.stock < sp.minStock);
    const pendingOrders = (adm.db.orders || []).filter((o) => o.status !== 'entregado' && o.status !== 'cancelado');

    document.getElementById('dashboardKpis').innerHTML = `
      <div class="kpi-box">
        <small>Ingresos Totales (Mostrador + Web)</small>
        <strong style="color:#6ee7b7;">${mxn(salesRev + ordersRev)}</strong>
      </div>
      <div class="kpi-box">
        <small>Ventas Mostrador / Pedidos Web</small>
        <strong>${mxn(salesRev)} / ${mxn(ordersRev)}</strong>
      </div>
      <div class="kpi-box">
        <small>Pedidos y Apartados Activos</small>
        <strong style="color:#fde68a;">${pendingOrders.length} pedidos</strong>
      </div>
      <div class="kpi-box">
        <small>Insumos por Reabastecer</small>
        <strong style="color:#fca5a5;">${lowMeats.length} carnes · ${lowSpices.length} especias</strong>
      </div>
      <div class="kpi-box">
        <small>Inversión Registrada en Compras</small>
        <strong>${mxn(totalPurchases)}</strong>
      </div>
    `;

    // Low stock alerts
    const alertsEl = document.getElementById('lowStockAlertsList');
    const combinedAlerts = [
      ...lowMeats.map((m) => ({ type: '🥩 Corte', name: m.name, curr: m.stockKg, min: m.minStockKg, unit: 'kg' })),
      ...lowSpices.map((s) => ({ type: '🌿 Especia', name: s.name, curr: s.stock, min: s.minStock, unit: s.unit || 'kg' }))
    ];

    alertsEl.innerHTML = combinedAlerts.length
      ? combinedAlerts.map((a) => `
          <div class="alert-item">
            <strong>${a.type}: ${a.name}</strong>
            <div style="margin-top:0.25rem;color:#fecaca;">
              Tienes <strong>${a.curr} ${a.unit}</strong> (Mínimo ideal: ${a.min} ${a.unit}) — Faltan <strong>${(a.min - a.curr).toFixed(1)} ${a.unit}</strong>
            </div>
          </div>
        `).join('')
      : `<div style="color:#6ee7b7;">✅ Todo el inventario de piezas y especias se encuentra en niveles óptimos.</div>`;

    // Charts
    if (typeof Chart !== 'undefined') {
      const ctxStock = document.getElementById('stockChart')?.getContext('2d');
      if (ctxStock) {
        if (adm.stockChartInstance) adm.stockChartInstance.destroy();
        const prods = (adm.db.products || []).slice(0, 8);
        adm.stockChartInstance = new Chart(ctxStock, {
          type: 'bar',
          data: {
            labels: prods.map((p) => p.name.split(' ').slice(0, 2).join(' ')),
            datasets: [
              {
                label: 'Stock Actual (kg)',
                data: prods.map((p) => p.stockKg),
                backgroundColor: 'rgba(232, 69, 44, 0.75)',
                borderRadius: 6
              },
              {
                label: 'Mínimo Ideal (kg)',
                data: prods.map((p) => p.minStockKg),
                backgroundColor: 'rgba(148, 163, 184, 0.35)',
                borderRadius: 6
              }
            ]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { labels: { color: '#e2e8f0' } } },
            scales: {
              x: { ticks: { color: '#cbd5e1' }, grid: { display: false } },
              y: { ticks: { color: '#cbd5e1' }, grid: { color: 'rgba(255,255,255,0.06)' } }
            }
          }
        });
      }

      const ctxSales = document.getElementById('salesChart')?.getContext('2d');
      if (ctxSales) {
        if (adm.salesChartInstance) adm.salesChartInstance.destroy();
        const domCount = (adm.db.orders || []).filter((o) => o.deliveryType === 'domicilio').reduce((a, b) => a + b.total, 0);
        const apCount = (adm.db.orders || []).filter((o) => o.deliveryType === 'apartado').reduce((a, b) => a + b.total, 0);

        adm.salesChartInstance = new Chart(ctxSales, {
          type: 'doughnut',
          data: {
            labels: ['Mostrador POS', 'Entregas a Domicilio', 'Apartados en Sucursal'],
            datasets: [{
              data: [salesRev || 100, domCount || 50, apCount || 50],
              backgroundColor: ['#e8452c', '#f59e0b', '#3b82f6'],
              borderWidth: 0
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { position: 'bottom', labels: { color: '#e2e8f0' } } }
          }
        });
      }
    }
  }

  // 2. POS MOSTRADOR SALES
  function renderPosTab() {
    const sel = document.getElementById('posProduct');
    if (sel) {
      sel.innerHTML = (adm.db.products || []).map((p) => `
        <option value="${p.id}">${p.name} — ${p.saleUnit === 'pieza' ? `${mxn(piecePriceOf(p))}/${p.pieceLabel || 'pieza'}` : `${mxn(p.pricePerKg)}/kg`} (Stock: ${p.stockKg} kg)</option>
      `).join('');
    }
    updatePosPreview();

    const tbody = document.getElementById('salesTableBody');
    if (tbody) {
      tbody.innerHTML = (adm.db.sales || []).slice(0, 15).map((s) => `
        <tr>
          <td><strong>${s.id}</strong><br/><small class="muted">${new Date(s.date).toLocaleDateString('es-MX')}</small></td>
          <td>${s.productName}<br/><small class="muted">${s.note || ''}</small></td>
          <td>${s.weightKg} kg</td>
          <td>${s.paymentMethod}</td>
          <td><strong style="color:#6ee7b7;">${mxn(s.total)}</strong></td>
        </tr>
      `).join('');
    }
  }

  function getPosWeightKg() {
    const pid = document.getElementById('posProduct')?.value;
    const prod = (adm.db?.products || []).find((p) => p.id === pid);
    const mode = document.getElementById('posUnitMode')?.value || 'kg';
    const qty = Math.max(0, Number(document.getElementById('posQty')?.value || 0));
    if (!prod) return { prod: null, kg: 0, mode, qty, total: 0 };
    let kg = qty;
    if (mode === 'gramos') kg = Math.max(10, Math.round(qty / 5) * 5) / 1000;
    else if (mode === 'piezas') kg = qty * (prod.avgPieceWeightKg || 0.25);
    kg = Number(kg.toFixed(3));
    const total = mode === 'piezas' && Number(prod.pricePerPiece) > 0
      ? qty * Number(prod.pricePerPiece)
      : kg * prod.pricePerKg;
    return { prod, kg, mode, qty, total };
  }

  function updatePosPreview() {
    const { prod, kg, total } = getPosWeightKg();
    const box = document.getElementById('posPreviewTotal');
    if (box && prod) {
      box.textContent = `Peso equivalente: ${kg} kg · Total a cobrar: ${mxn(total)}`;
    }
  }

  document.getElementById('posUnitMode')?.addEventListener('change', (e) => {
    const qty = document.getElementById('posQty');
    if (!qty) return;
    const cfg = { gramos: ['10', '5', '250'], piezas: ['1', '1', '1'], kg: ['0.05', '0.05', '1'] }[e.target.value] || ['0.05', '0.05', '1'];
    [qty.min, qty.step, qty.value] = cfg;
  });
  document.getElementById('posQty')?.addEventListener('change', (e) => {
    if (document.getElementById('posUnitMode')?.value === 'gramos') {
      e.target.value = Math.max(10, Math.round(Number(e.target.value || 0) / 5) * 5);
      updatePosPreview();
    }
  });

  ['posProduct', 'posUnitMode', 'posQty'].forEach((id) => {
    document.getElementById(id)?.addEventListener('input', updatePosPreview);
    document.getElementById(id)?.addEventListener('change', updatePosPreview);
  });

  document.getElementById('posSaleForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const { prod, kg, mode, qty } = getPosWeightKg();
    if (!prod || kg <= 0) return;

    await window.StoreService.registerSale({
      productId: prod.id,
      weightKg: kg,
      unitMode: mode,
      quantity: qty,
      paymentMethod: document.getElementById('posPayMethod').value,
      note: document.getElementById('posNote').value.trim()
    });
    document.getElementById('posNote').value = '';
    toast(`✅ Venta registrada: ${mode === 'piezas' ? `${qty} ${prod.pieceLabel || 'pieza'}` : `${kg} kg`} de ${prod.name}`);
    await refreshAdminData();
  });

  // 3. SUPPLIER PURCHASES
  function renderPurchasesTab() {
    populatePurchaseItems();
    const tbody = document.getElementById('purchasesTableBody');
    if (tbody) {
      tbody.innerHTML = (adm.db.purchases || []).slice(0, 15).map((p) => `
        <tr>
          <td><strong>${p.id}</strong><br/><small class="muted">${new Date(p.date).toLocaleDateString('es-MX')}</small></td>
          <td>${p.itemType === 'spice' ? '🌿' : '🥩'} ${p.itemName}</td>
          <td>${p.supplier}</td>
          <td>+${p.quantity} ${p.unit || 'kg'}</td>
          <td><strong style="color:#ffb39e;">${mxn(p.totalCost)}</strong></td>
        </tr>
      `).join('');
    }
  }

  function populatePurchaseItems() {
    const type = document.getElementById('purType')?.value || 'meat';
    const sel = document.getElementById('purItem');
    if (!sel || !adm.db) return;
    if (type === 'spice') {
      sel.innerHTML = (adm.db.spices || []).map((s) => `<option value="${s.id}" data-cost="${s.costPerUnit}">${s.name} (Stock: ${s.stock} kg)</option>`).join('');
    } else {
      sel.innerHTML = (adm.db.products || []).map((p) => `<option value="${p.id}" data-cost="${p.costPerKg}">${p.name} (Stock: ${p.stockKg} kg)</option>`).join('');
    }
  }

  document.getElementById('purType')?.addEventListener('change', populatePurchaseItems);

  document.getElementById('purchaseForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const itemType = document.getElementById('purType').value;
    const itemId = document.getElementById('purItem').value;
    const quantity = Number(document.getElementById('purQty').value);
    const totalCost = Number(document.getElementById('purCost').value);
    const supplier = document.getElementById('purSupplier').value.trim();
    const note = document.getElementById('purNote').value.trim();

    await window.StoreService.registerPurchase({ itemType, itemId, quantity, totalCost, supplier, note });
    toast('📥 Compra registrada y sumada al inventario');
    await refreshAdminData();
  });

  // 4. STOCK & PRODUCTS / SPICES CRUD
  const ZONE_LABELS = {
    cabeza: 'Cabeza', papada: 'Papada', espaldilla: 'Espaldilla', lomo: 'Lomo',
    costillar: 'Costillar', panceta: 'Panceta', pierna: 'Pierna', chamorro: 'Chamorro', varias: 'Varias / Carnitas'
  };
  function piecePriceOf(p) {
    return Number(p.pricePerPiece) > 0 ? Number(p.pricePerPiece) : Number(p.pricePerKg) * (p.avgPieceWeightKg || 0.25);
  }

  ['stockSearch', 'stockCategory'].forEach((id) => {
    document.getElementById(id)?.addEventListener(id === 'stockSearch' ? 'input' : 'change', (e) => {
      if (id === 'stockSearch') adm.stockSearch = e.target.value;
      else adm.stockCategory = e.target.value;
      renderStockTab();
    });
  });

  function renderStockTab() {
    const pBody = document.getElementById('stockProductsBody');
    if (pBody) {
      const all = adm.db.products || [];
      const catSel = document.getElementById('stockCategory');
      if (catSel) {
        const cats = [...new Set(all.map((p) => p.category).filter(Boolean))].sort();
        catSel.innerHTML = '<option value="">Todas las categorías</option>' + cats.map((c) => `<option value="${c}">${c}</option>`).join('');
        catSel.value = cats.includes(adm.stockCategory) ? adm.stockCategory : '';
      }
      const dl = document.getElementById('pfCategoryList');
      if (dl) {
        const base = ['Cerdo Fresco', 'Carnitas', 'Extras de Carnitas', 'Especialidades y Adobados', 'Res y Otros'];
        const cats = [...new Set([...base, ...all.map((p) => p.category).filter(Boolean)])];
        dl.innerHTML = cats.map((c) => `<option value="${c}"></option>`).join('');
      }
      const q = adm.stockSearch.trim().toLowerCase();
      const list = all.filter((p) => {
        if (adm.stockFilter === 'low' && !(p.stockKg < p.minStockKg)) return false;
        if (adm.stockFilter === 'ok' && !(p.stockKg >= p.minStockKg)) return false;
        if (adm.stockCategory && p.category !== adm.stockCategory) return false;
        if (q && !`${p.name} ${p.category} ${p.anatomyZone}`.toLowerCase().includes(q)) return false;
        return true;
      });
      const countEl = document.getElementById('stockCount');
      if (countEl) countEl.textContent = `${list.length} de ${all.length} piezas`;

      pBody.innerHTML = list.map((p) => {
        let badge = `<span class="status-badge st-ok">Suficiente</span>`;
        if (p.stockKg <= 0.2) badge = `<span class="status-badge st-urgent">Agotado</span>`;
        else if (p.stockKg < p.minStockKg) badge = `<span class="status-badge st-warn">Faltan ${(p.minStockKg - p.stockKg).toFixed(1)} kg</span>`;

        return `
          <tr>
            <td><strong>${p.name}</strong><br/><small class="muted">${p.category}</small></td>
            <td>${ZONE_LABELS[p.anatomyZone] || p.anatomyZone}</td>
            <td class="price-cell">
              <div class="price-edit">
                <span class="price-prefix">$</span>
                <input type="number" min="0" step="0.5" class="price-input" data-id="${p.id}" value="${Number(p.pricePerKg)}" aria-label="Precio por kilo de ${p.name}" />
                <button type="button" class="btn btn-primary btn-sm save-price-btn" data-id="${p.id}" title="Guardar precio">💾</button>
              </div>
              <small class="muted price-hint" data-hint="${p.id}">${mxn(p.pricePerKg / 10)} por 100 g · ${mxn(piecePriceOf(p))} por ${p.pieceLabel || 'pieza'}${Number(p.pricePerPiece) > 0 ? ' (precio fijo)' : ''}</small>
            </td>
            <td><strong>${p.stockKg} kg</strong></td>
            <td>${p.minStockKg} kg</td>
            <td>${badge}</td>
            <td>
              <button class="btn btn-ghost btn-sm edit-prod-btn" data-id="${p.id}">✏️</button>
              <button class="btn btn-danger-soft btn-sm del-prod-btn" data-id="${p.id}">🗑️</button>
            </td>
          </tr>
        `;
      }).join('');
    }

    const sBody = document.getElementById('stockSpicesBody');
    if (sBody) {
      sBody.innerHTML = (adm.db.spices || []).map((sp) => {
        const badge = sp.stock < sp.minStock
          ? `<span class="status-badge st-urgent">Faltan ${(sp.minStock - sp.stock).toFixed(1)} kg</span>`
          : `<span class="status-badge st-ok">Óptimo</span>`;

        return `
          <tr>
            <td><strong>${sp.name}</strong></td>
            <td><small class="muted">${sp.usageNote || ''}</small></td>
            <td><strong>${sp.stock} ${sp.unit || 'kg'}</strong></td>
            <td>${sp.minStock} ${sp.unit || 'kg'}</td>
            <td>${badge}</td>
            <td>
              <button class="btn btn-ghost btn-sm edit-spice-btn" data-id="${sp.id}">✏️</button>
              <button class="btn btn-danger-soft btn-sm del-spice-btn" data-id="${sp.id}">🗑️</button>
            </td>
          </tr>
        `;
      }).join('');
    }
  }

  document.querySelectorAll('[data-sfilter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-sfilter]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      adm.stockFilter = btn.dataset.sfilter;
      renderStockTab();
    });
  });

  // Product Modal
  document.getElementById('openNewProductBtn')?.addEventListener('click', () => {
    adm.uploadedImageBase64 = null;
    document.getElementById('productForm').reset();
    document.getElementById('pfId').value = '';
    document.getElementById('prodModalTitle').textContent = '🥩 Agregar Nueva Pieza al Catálogo';
    document.getElementById('productModal').classList.remove('hidden');
  });

  document.getElementById('closeProdModal')?.addEventListener('click', () => {
    document.getElementById('productModal').classList.add('hidden');
  });

  document.getElementById('pfFile')?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      adm.uploadedImageBase64 = reader.result;
      toast('📸 Imagen cargada lista para guardar');
    };
    reader.readAsDataURL(file);
  });

  // ---- Ajuste rápido de precios ----
  async function savePrice(id, value) {
    const price = Number(value);
    if (!Number.isFinite(price) || price <= 0) {
      toast('⚠️ Escribe un precio válido mayor a 0');
      return false;
    }
    await window.StoreService.saveProduct({ pricePerKg: Number(price.toFixed(2)) }, id);
    return true;
  }

  document.getElementById('stockProductsBody')?.addEventListener('input', (e) => {
    const input = e.target.closest('.price-input');
    if (!input) return;
    const p = adm.db.products.find((x) => x.id === input.dataset.id);
    const hint = document.querySelector(`[data-hint="${input.dataset.id}"]`);
    const v = Number(input.value) || 0;
    if (p && hint) hint.textContent = `${mxn(v / 10)} por 100 g · ${mxn(Number(p.pricePerPiece) > 0 ? Number(p.pricePerPiece) : v * (p.avgPieceWeightKg || 0.25))} por ${p.pieceLabel || 'pieza'}`;
    input.classList.toggle('price-dirty', p && v !== Number(p.pricePerKg));
  });

  document.getElementById('stockProductsBody')?.addEventListener('keydown', async (e) => {
    const input = e.target.closest('.price-input');
    if (input && e.key === 'Enter') {
      e.preventDefault();
      if (await savePrice(input.dataset.id, input.value)) {
        toast('💲 Precio actualizado en la tienda');
        await refreshAdminData();
      }
    }
  });

  document.getElementById('bulkPriceBtn')?.addEventListener('click', async () => {
    const pct = Number(document.getElementById('bulkPricePct').value);
    if (!Number.isFinite(pct) || pct === 0 || pct < -90 || pct > 300) {
      toast('⚠️ Escribe un porcentaje entre -90 y 300 (ej. 5 o -10)');
      return;
    }
    const list = adm.db.products || [];
    if (!confirm(`¿Ajustar el precio de ${list.length} piezas en ${pct > 0 ? '+' : ''}${pct}%?`)) return;
    for (const p of list) {
      const next = Math.round(Number(p.pricePerKg) * (1 + pct / 100) * 2) / 2; // redondeo a 50 centavos
      await window.StoreService.saveProduct({ pricePerKg: next }, p.id);
    }
    document.getElementById('bulkPricePct').value = '';
    toast(`💲 Precios ajustados ${pct > 0 ? '+' : ''}${pct}%`);
    await refreshAdminData();
  });

  document.getElementById('stockProductsBody')?.addEventListener('click', async (e) => {
    const saveBtn = e.target.closest('.save-price-btn');
    if (saveBtn) {
      const input = document.querySelector(`.price-input[data-id="${saveBtn.dataset.id}"]`);
      if (input && await savePrice(saveBtn.dataset.id, input.value)) {
        toast('💲 Precio actualizado en la tienda');
        await refreshAdminData();
      }
      return;
    }

    const editBtn = e.target.closest('.edit-prod-btn');
    if (editBtn) {
      const p = adm.db.products.find((x) => x.id === editBtn.dataset.id);
      if (!p) return;
      adm.uploadedImageBase64 = null;
      document.getElementById('pfId').value = p.id;
      document.getElementById('pfName').value = p.name;
      document.getElementById('pfCategory').value = p.category;
      document.getElementById('pfZone').value = p.anatomyZone || 'lomo';
      document.getElementById('pfBadge').value = p.badge || '';
      document.getElementById('pfPrice').value = p.pricePerKg;
      document.getElementById('pfCost').value = p.costPerKg || 95;
      document.getElementById('pfPieceWeight').value = p.avgPieceWeightKg || 0.25;
      document.getElementById('pfPieceLabel').value = p.pieceLabel || 'pieza';
      document.getElementById('pfSaleUnit').value = p.saleUnit || 'ambos';
      document.getElementById('pfPricePiece').value = Number(p.pricePerPiece) || 0;
      document.getElementById('pfStock').value = p.stockKg;
      document.getElementById('pfMinStock').value = p.minStockKg;
      document.getElementById('pfImage').value = p.image || 'assets/img/cortes-cerdo.jpg';
      document.getElementById('pfDesc').value = p.shortDesc || '';
      document.getElementById('pfHowToAsk').value = p.howToAsk || '';
      document.getElementById('pfCuts').value = (p.cutOptions || []).join(', ');
      document.getElementById('prodModalTitle').textContent = `✏️ Editar: ${p.name}`;
      document.getElementById('productModal').classList.remove('hidden');
    }

    const delBtn = e.target.closest('.del-prod-btn');
    if (delBtn && confirm('¿Seguro que deseas eliminar esta pieza del catálogo?')) {
      await window.StoreService.deleteProduct(delBtn.dataset.id);
      toast('🗑️ Producto eliminado');
      await refreshAdminData();
    }
  });

  document.getElementById('productForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('pfId').value || null;
    const payload = {
      name: document.getElementById('pfName').value.trim(),
      category: document.getElementById('pfCategory').value.trim() || 'Cerdo Fresco',
      anatomyZone: document.getElementById('pfZone').value,
      badge: document.getElementById('pfBadge').value.trim(),
      pricePerKg: Number(document.getElementById('pfPrice').value),
      costPerKg: Number(document.getElementById('pfCost').value),
      avgPieceWeightKg: Number(document.getElementById('pfPieceWeight').value),
      pieceLabel: document.getElementById('pfPieceLabel').value.trim(),
      saleUnit: document.getElementById('pfSaleUnit').value,
      pricePerPiece: Number(document.getElementById('pfPricePiece').value) || 0,
      stockKg: Number(document.getElementById('pfStock').value),
      minStockKg: Number(document.getElementById('pfMinStock').value),
      image: adm.uploadedImageBase64 || document.getElementById('pfImage').value.trim(),
      shortDesc: document.getElementById('pfDesc').value.trim(),
      howToAsk: document.getElementById('pfHowToAsk').value.trim(),
      cutOptions: document.getElementById('pfCuts').value.split(',').map((s) => s.trim()).filter(Boolean)
    };

    await window.StoreService.saveProduct(payload, id);
    document.getElementById('productModal').classList.add('hidden');
    toast('💾 Pieza guardada correctamente');
    await refreshAdminData();
  });

  // Spice Modal
  document.getElementById('openNewSpiceBtn')?.addEventListener('click', () => {
    document.getElementById('spiceForm').reset();
    document.getElementById('sfId').value = '';
    document.getElementById('spiceModal').classList.remove('hidden');
  });
  document.getElementById('closeSpiceModal')?.addEventListener('click', () => {
    document.getElementById('spiceModal').classList.add('hidden');
  });

  document.getElementById('stockSpicesBody')?.addEventListener('click', async (e) => {
    const eb = e.target.closest('.edit-spice-btn');
    if (eb) {
      const sp = adm.db.spices.find((s) => s.id === eb.dataset.id);
      if (!sp) return;
      document.getElementById('sfId').value = sp.id;
      document.getElementById('sfName').value = sp.name;
      document.getElementById('sfStock').value = sp.stock;
      document.getElementById('sfMin').value = sp.minStock;
      document.getElementById('sfCost').value = sp.costPerUnit || 120;
      document.getElementById('sfNote').value = sp.usageNote || '';
      document.getElementById('spiceModal').classList.remove('hidden');
    }
    const dbBtn = e.target.closest('.del-spice-btn');
    if (dbBtn && confirm('¿Eliminar esta especia?')) {
      await window.StoreService.deleteSpice(dbBtn.dataset.id);
      await refreshAdminData();
    }
  });

  document.getElementById('spiceForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('sfId').value || null;
    await window.StoreService.saveSpice({
      name: document.getElementById('sfName').value.trim(),
      stock: Number(document.getElementById('sfStock').value),
      minStock: Number(document.getElementById('sfMin').value),
      costPerUnit: Number(document.getElementById('sfCost').value),
      usageNote: document.getElementById('sfNote').value.trim()
    }, id);
    document.getElementById('spiceModal').classList.add('hidden');
    toast('🌿 Especia actualizada');
    await refreshAdminData();
  });

  // 5. SMART RESTOCK CALCULATOR (WHAT MEAT OR SPICE IS NEEDED MOST)
  async function renderRestockCalculator() {
    const mult = Number(document.getElementById('restockMultiplier')?.value || 1);
    const plan = await window.StoreService.calculateRestock(mult);

    const sum = plan.summary || {};
    document.getElementById('restockSummaryCards').innerHTML = `
      <div class="kpi-box">
        <small>🥇 Pieza que MÁS Necesitas Comprar</small>
        <strong style="color:#ffb39e;font-size:1.18rem;">${sum.topMeatNeeded?.name || 'Todo al día'}</strong>
        <small>Sugerido pedir: <strong>${sum.topMeatNeeded?.neededQty || 0} kg</strong></small>
      </div>
      <div class="kpi-box">
        <small>🌿 Especia que MÁS Necesitas Surtir</small>
        <strong style="color:#fde68a;font-size:1.18rem;">${sum.topSpiceNeeded?.name || 'Todo al día'}</strong>
        <small>Sugerido pedir: <strong>${sum.topSpiceNeeded?.neededQty || 0} kg</strong></small>
      </div>
      <div class="kpi-box">
        <small>Inversión Total Recomendada</small>
        <strong style="color:#6ee7b7;">${mxn(sum.totalEstimatedInvestment)}</strong>
      </div>
    `;

    const badgeCls = (pr) => pr === 'Urgente' ? 'st-urgent' : pr === 'Prioritario' ? 'st-warn' : 'st-ok';

    document.getElementById('meatRestockList').innerHTML = (plan.meatRecommendations || []).map((m) => `
      <div class="restock-card">
        <div>
          <span class="status-badge ${badgeCls(m.priority)}">${m.priority}</span>
          <strong style="margin-left:0.4rem;">${m.name}</strong>
          <div class="muted" style="margin-top:0.25rem;">
            Stock: ${m.currentStock} kg · Ventas recientes: ${m.recentDemandKg} kg · Meta ideal: ${m.targetStockKg} kg
          </div>
          ${m.neededQty > 0 ? `<div style="color:#ffb39e;font-size:0.84rem;margin-top:0.2rem;">👉 Comprar <strong>${m.neededQty} kg</strong> (Est. ${mxn(m.estimatedCost)})</div>` : `<div style="color:#6ee7b7;font-size:0.82rem;">Stock cubierto</div>`}
        </div>
        ${m.neededQty > 0 ? `<button class="btn btn-primary btn-sm quick-restock-btn" data-type="meat" data-id="${m.id}" data-qty="${m.neededQty}" data-cost="${m.estimatedCost}">⚡ Surtir</button>` : ''}
      </div>
    `).join('');

    document.getElementById('spiceRestockList').innerHTML = (plan.spiceRecommendations || []).map((s) => `
      <div class="restock-card">
        <div>
          <span class="status-badge ${badgeCls(s.priority)}">${s.priority}</span>
          <strong style="margin-left:0.4rem;">${s.name}</strong>
          <div class="muted" style="margin-top:0.25rem;">
            Stock: ${s.currentStock} kg · Consumo extra adobos: +${s.extraPrepDemandKg} kg · Meta: ${s.targetStock} kg
          </div>
          ${s.neededQty > 0 ? `<div style="color:#fde68a;font-size:0.84rem;margin-top:0.2rem;">👉 Comprar <strong>${s.neededQty} kg</strong> (Est. ${mxn(s.estimatedCost)})</div>` : `<div style="color:#6ee7b7;font-size:0.82rem;">Stock cubierto</div>`}
        </div>
        ${s.neededQty > 0 ? `<button class="btn btn-primary btn-sm quick-restock-btn" data-type="spice" data-id="${s.id}" data-qty="${s.neededQty}" data-cost="${s.estimatedCost}">⚡ Surtir</button>` : ''}
      </div>
    `).join('');
  }

  document.getElementById('restockMultiplier')?.addEventListener('change', renderRestockCalculator);

  document.getElementById('tab-calculator')?.addEventListener('click', async (e) => {
    const btn = e.target.closest('.quick-restock-btn');
    if (!btn) return;
    await window.StoreService.registerPurchase({
      itemType: btn.dataset.type,
      itemId: btn.dataset.id,
      quantity: Number(btn.dataset.qty),
      totalCost: Number(btn.dataset.cost),
      supplier: 'Compra Inteligente Calculadora',
      note: 'Reabastecimiento automático sugerido'
    });
    toast('✅ Insumo reabastecido y sumado al stock');
    await refreshAdminData();
  });

  // 6. ORDERS, APARTADOS & HOME DELIVERY
  function renderOrdersTab() {
    const box = document.getElementById('ordersAdminList');
    if (!box) return;

    const filtered = (adm.db.orders || []).filter((o) => {
      if (adm.orderFilter === 'all') return true;
      return o.deliveryType === adm.orderFilter;
    });

    if (!filtered.length) {
      box.innerHTML = `<p class="muted">No hay pedidos en este filtro.</p>`;
      return;
    }

    box.innerHTML = filtered.map((o) => {
      const custPhone = String(o.customerPhone || '').replace(/\D/g, '');
      const fullCustWa = custPhone.length === 10 ? '52' + custPhone : custPhone;
      const msg = `Hola ${o.customerName}, te saludamos de Carnicería Carmelita 🥩 respecto a tu pedido *${o.id}* (${mxn(o.total)}). Estado actual: *${o.status.toUpperCase()}*.`;
      const waLink = fullCustWa ? `https://wa.me/${fullCustWa}?text=${encodeURIComponent(msg)}` : '#';

      return `
        <div class="order-adm-card">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <strong>Folio ${o.id}</strong>
            <span class="status-badge ${o.deliveryType === 'domicilio' ? 'st-warn' : 'st-ok'}">
              ${o.deliveryType === 'domicilio' ? '🛵 A Domicilio' : '🏪 Apartado'}
            </span>
          </div>
          <div style="font-size:0.85rem;">
            <strong>👤 ${o.customerName}</strong> · 📱 ${o.customerPhone}<br/>
            📍 ${o.address}<br/>
            🕒 ${o.scheduledTime}
          </div>
          <div style="background:rgba(0,0,0,0.28);padding:0.6rem;border-radius:8px;font-size:0.8rem;">
            ${(o.items || []).map((i) => `• ${i.weightKg} kg ${i.name} (${i.cutOption})`).join('<br/>')}
          </div>
          <div style="display:flex;justify-content:space-between;font-size:0.84rem;">
            <span>💳 ${o.paymentAccountName || o.paymentMethod}</span>
            <strong style="color:#6ee7b7;">Total: ${mxn(o.total)}</strong>
          </div>
          <div class="row-2">
            <select class="order-status-sel" data-oid="${o.id}">
              ${['pendiente', 'apartado', 'en_preparacion', 'en_camino', 'entregado', 'cancelado'].map((st) => `
                <option value="${st}" ${o.status === st ? 'selected' : ''}>Estado: ${st.replace('_', ' ')}</option>
              `).join('')}
            </select>
            ${fullCustWa ? `<a href="${waLink}" target="_blank" rel="noopener" class="btn btn-whatsapp-sm" style="text-align:center;">📲 Avisar Cliente</a>` : ''}
          </div>
          <div class="order-actions">
            ${o.status !== 'cancelado' ? `<button type="button" class="btn btn-ghost btn-sm cancel-order-btn" data-oid="${o.id}">❌ Cancelar pedido</button>` : '<span class="status-badge st-urgent">Cancelado</span>'}
            <button type="button" class="btn btn-danger-soft btn-sm delete-order-btn" data-oid="${o.id}">🗑️ Eliminar</button>
          </div>
        </div>
      `;
    }).join('');
  }

  document.querySelectorAll('[data-ofilter]').forEach((b) => {
    b.addEventListener('click', () => {
      document.querySelectorAll('[data-ofilter]').forEach((x) => x.classList.remove('active'));
      b.classList.add('active');
      adm.orderFilter = b.dataset.ofilter;
      renderOrdersTab();
    });
  });

  document.getElementById('ordersAdminList')?.addEventListener('click', async (e) => {
    const cancelBtn = e.target.closest('.cancel-order-btn');
    if (cancelBtn) {
      if (!confirm(`¿Cancelar el pedido ${cancelBtn.dataset.oid}? Los kilos regresan al inventario.`)) return;
      await window.StoreService.updateOrder(cancelBtn.dataset.oid, { status: 'cancelado' });
      toast('❌ Pedido cancelado y stock devuelto');
      await refreshAdminData();
      return;
    }
    const delBtn = e.target.closest('.delete-order-btn');
    if (delBtn) {
      if (!confirm(`¿Eliminar definitivamente el pedido ${delBtn.dataset.oid}? No se puede deshacer.`)) return;
      await window.StoreService.deleteOrder(delBtn.dataset.oid);
      toast('🗑️ Pedido eliminado');
      await refreshAdminData();
    }
  });

  document.getElementById('deleteAllOrdersBtn')?.addEventListener('click', async () => {
    const n = (adm.db.orders || []).length;
    if (!n) return toast('No hay pedidos para borrar');
    if (!confirm(`¿Borrar los ${n} pedidos? No se puede deshacer.`)) return;
    await window.StoreService.deleteAllOrders();
    toast('🗑️ Todos los pedidos fueron eliminados');
    await refreshAdminData();
  });

  document.getElementById('ordersAdminList')?.addEventListener('change', async (e) => {
    if (e.target.classList.contains('order-status-sel')) {
      await window.StoreService.updateOrder(e.target.dataset.oid, { status: e.target.value });
      toast('📦 Estado del pedido actualizado');
      await refreshAdminData();
    }
  });

  // 7. PAYMENTS: MERCADO PAGO API KEY & DEPOSIT BANK ACCOUNTS
  function renderPaymentsTab() {
    const mp = adm.db.settings?.mercadoPago || {};
    document.getElementById('mpEnabled').checked = mp.enabled !== false;
    document.getElementById('mpSandbox').checked = mp.sandboxMode !== false;
    document.getElementById('mpPublicKey').value = mp.publicKey || '';
    document.getElementById('mpAccessToken').value = mp.accessToken || '';
    document.getElementById('mpDescriptor').value = mp.statementDescriptor || 'CARNICERIA CARMELITA';

    const listEl = document.getElementById('bankAccountsAdminList');
    if (listEl) {
      listEl.innerHTML = (adm.db.bankAccounts || []).map((acc) => `
        <div class="restock-card">
          <div>
            <strong>🏦 ${acc.bankName}</strong>
            ${acc.isPrimary ? '<span class="status-badge st-ok">Principal</span>' : ''}
            ${!acc.active ? '<span class="status-badge st-urgent">Oculta</span>' : ''}
            <div class="muted" style="margin-top:0.2rem;">
              Titular: ${acc.holderName}<br/>
              ${acc.clabe ? `CLABE: ${acc.clabe} ` : ''}${acc.cardNumber ? `· Tarjeta: ${acc.cardNumber}` : ''}
            </div>
          </div>
          <div class="btn-group">
            <button class="btn btn-ghost btn-sm edit-bank-btn" data-id="${acc.id}">✏️</button>
            <button class="btn btn-danger-soft btn-sm del-bank-btn" data-id="${acc.id}">🗑️</button>
          </div>
        </div>
      `).join('');
    }
  }

  document.getElementById('mpSettingsForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    await window.StoreService.updateSettings({
      mercadoPago: {
        enabled: document.getElementById('mpEnabled').checked,
        sandboxMode: document.getElementById('mpSandbox').checked,
        publicKey: document.getElementById('mpPublicKey').value.trim(),
        accessToken: document.getElementById('mpAccessToken').value.trim(),
        statementDescriptor: document.getElementById('mpDescriptor').value.trim()
      }
    });
    toast('💳 Credenciales de Mercado Pago guardadas');
    await refreshAdminData();
  });

  document.getElementById('openNewBankBtn')?.addEventListener('click', () => {
    document.getElementById('bankForm').reset();
    document.getElementById('bfId').value = '';
    document.getElementById('bfActive').checked = true;
    document.getElementById('bankModal').classList.remove('hidden');
  });
  document.getElementById('closeBankModal')?.addEventListener('click', () => {
    document.getElementById('bankModal').classList.add('hidden');
  });

  document.getElementById('bankAccountsAdminList')?.addEventListener('click', async (e) => {
    const eb = e.target.closest('.edit-bank-btn');
    if (eb) {
      const acc = adm.db.bankAccounts.find((a) => a.id === eb.dataset.id);
      if (!acc) return;
      document.getElementById('bfId').value = acc.id;
      document.getElementById('bfBank').value = acc.bankName;
      document.getElementById('bfHolder').value = acc.holderName;
      document.getElementById('bfClabe').value = acc.clabe || '';
      document.getElementById('bfCard').value = acc.cardNumber || '';
      document.getElementById('bfAccount').value = acc.accountNumber || '';
      document.getElementById('bfInstructions').value = acc.instructions || '';
      document.getElementById('bfPrimary').checked = Boolean(acc.isPrimary);
      document.getElementById('bfActive').checked = acc.active !== false;
      document.getElementById('bankModal').classList.remove('hidden');
    }
    const db = e.target.closest('.del-bank-btn');
    if (db && confirm('¿Eliminar esta cuenta bancaria de depósito?')) {
      await window.StoreService.deleteBankAccount(db.dataset.id);
      toast('🗑️ Cuenta eliminada');
      await refreshAdminData();
    }
  });

  document.getElementById('bankForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('bfId').value || null;
    await window.StoreService.saveBankAccount({
      bankName: document.getElementById('bfBank').value.trim(),
      holderName: document.getElementById('bfHolder').value.trim(),
      clabe: document.getElementById('bfClabe').value.trim(),
      cardNumber: document.getElementById('bfCard').value.trim(),
      accountNumber: document.getElementById('bfAccount').value.trim(),
      instructions: document.getElementById('bfInstructions').value.trim(),
      isPrimary: document.getElementById('bfPrimary').checked,
      active: document.getElementById('bfActive').checked
    }, id);
    document.getElementById('bankModal').classList.add('hidden');
    toast('🏦 Cuenta bancaria guardada');
    await refreshAdminData();
  });

  // 8. INTERACTIVE ADMIN MAP FOR MATRIZ & SUCURSALES
  function renderBranchesList() {
    const el = document.getElementById('adminBranchesList');
    if (!el) return;
    el.innerHTML = (adm.db.branches || []).map((b) => `
      <div class="restock-card">
        <div>
          <span class="status-badge ${b.type === 'matriz' ? 'st-warn' : 'st-ok'}">${b.type.toUpperCase()}</span>
          <strong style="margin-left:0.4rem;">${b.name}</strong>
          <div class="muted" style="margin-top:0.2rem;">${b.address} (${b.lat.toFixed(4)}, ${b.lng.toFixed(4)})</div>
        </div>
        <div class="btn-group">
          <button class="btn btn-ghost btn-sm edit-branch-btn" data-id="${b.id}">📍 Editar</button>
          <button class="btn btn-danger-soft btn-sm del-branch-btn" data-id="${b.id}">🗑️</button>
        </div>
      </div>
    `).join('');

    if (adm.map) drawAdminBranchMarkers();
  }

  function initOrRefreshBranchMap() {
    if (typeof L === 'undefined') return;
    const mapBox = document.getElementById('adminBranchMap');
    if (!mapBox) return;

    if (!adm.map) {
      const def = adm.db?.branches?.[0] || { lat: 17.0581, lng: -96.7266 };
      adm.map = L.map('adminBranchMap').setView([def.lat, def.lng], 13);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap'
      }).addTo(adm.map);

      adm.pickerMarker = L.marker([def.lat, def.lng], { draggable: true }).addTo(adm.map)
        .bindPopup('📍 Pin de selección: arrástrame o haz clic en el mapa');

      adm.pickerMarker.on('dragend', () => {
        const pos = adm.pickerMarker.getLatLng();
        document.getElementById('brLat').value = pos.lat.toFixed(6);
        document.getElementById('brLng').value = pos.lng.toFixed(6);
      });

      adm.map.on('click', (e) => {
        const { lat, lng } = e.latlng;
        adm.pickerMarker.setLatLng([lat, lng]).openPopup();
        document.getElementById('brLat').value = lat.toFixed(6);
        document.getElementById('brLng').value = lng.toFixed(6);
        toast(`📍 Coordenadas seleccionadas: ${lat.toFixed(4)}, ${lng.toFixed(4)}`);
      });
    }

    setTimeout(() => {
      adm.map.invalidateSize();
      drawAdminBranchMarkers();
    }, 180);
  }

  function drawAdminBranchMarkers() {
    if (!adm.map) return;
    adm.branchMarkers.forEach((m) => m.remove());
    adm.branchMarkers = [];

    (adm.db?.branches || []).forEach((b) => {
      const circle = L.circleMarker([b.lat, b.lng], {
        radius: 9,
        color: '#fff',
        fillColor: b.type === 'matriz' ? '#e8452c' : '#3b82f6',
        fillOpacity: 0.9,
        weight: 2
      }).addTo(adm.map).bindPopup(`<strong>${b.name}</strong> (${b.type})`);
      adm.branchMarkers.push(circle);
    });
  }

  document.getElementById('adminBranchesList')?.addEventListener('click', async (e) => {
    const eb = e.target.closest('.edit-branch-btn');
    if (eb) {
      const b = adm.db.branches.find((x) => x.id === eb.dataset.id);
      if (!b) return;
      document.getElementById('brId').value = b.id;
      document.getElementById('brName').value = b.name;
      document.getElementById('brType').value = b.type;
      document.getElementById('brAddress').value = b.address;
      document.getElementById('brPhone').value = b.phone || '';
      document.getElementById('brSchedule').value = b.schedule || '';
      document.getElementById('brLat').value = b.lat;
      document.getElementById('brLng').value = b.lng;
      document.getElementById('brRadius').value = b.deliveryRadiusKm || 5;
      document.getElementById('brNotes').value = b.notes || '';
      document.getElementById('branchFormTitle').textContent = `✏️ Editando: ${b.name}`;

      if (adm.map && adm.pickerMarker) {
        adm.map.flyTo([b.lat, b.lng], 15);
        adm.pickerMarker.setLatLng([b.lat, b.lng]);
      }
    }

    const dbBtn = e.target.closest('.del-branch-btn');
    if (dbBtn && confirm('¿Eliminar esta ubicación del mapa?')) {
      await window.StoreService.deleteBranch(dbBtn.dataset.id);
      toast('🗑️ Sucursal eliminada');
      await refreshAdminData();
    }
  });

  document.getElementById('resetBranchFormBtn')?.addEventListener('click', () => {
    document.getElementById('branchForm').reset();
    document.getElementById('brId').value = '';
    document.getElementById('branchFormTitle').textContent = '📍 Agregar Nueva Sucursal o Matriz';
  });

  document.getElementById('branchForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('brId').value || null;
    await window.StoreService.saveBranch({
      name: document.getElementById('brName').value.trim(),
      type: document.getElementById('brType').value,
      address: document.getElementById('brAddress').value.trim(),
      phone: document.getElementById('brPhone').value.trim(),
      schedule: document.getElementById('brSchedule').value.trim(),
      lat: Number(document.getElementById('brLat').value),
      lng: Number(document.getElementById('brLng').value),
      deliveryRadiusKm: Number(document.getElementById('brRadius').value),
      notes: document.getElementById('brNotes').value.trim()
    }, id);
    document.getElementById('brId').value = '';
    document.getElementById('branchFormTitle').textContent = '📍 Agregar / Editar Punto en el Mapa';
    toast('🗺️ Ubicación guardada y publicada en el mapa');
    await refreshAdminData();
  });

  // 9. CUSTOMIZE LOBBY & SECURITY
  function populateCustomizeForm() {
    const s = adm.db.settings || {};
    document.getElementById('setShopName').value = s.shopName || 'Carnicería Carmelita';
    document.getElementById('setSlogan').value = s.slogan || '';
    document.getElementById('setHeroBadge').value = s.heroBadge || '';
    document.getElementById('setHeroTitle').value = s.heroTitle || '';
    document.getElementById('setHeroSub').value = s.heroSubtitle || '';
    document.getElementById('setWhatsappClean').value = s.whatsapp || '529512047116';
    document.getElementById('setWhatsappDisplay').value = s.whatsappDisplay || '+52 951 204 7116';
    document.getElementById('setDeliveryFee').value = s.deliveryFee ?? 35;
    document.getElementById('setFreeMin').value = s.freeDeliveryMin ?? 450;
    document.getElementById('setSchedule').value = s.schedule || '';
    document.getElementById('setEnableCash').checked = s.enableCashOnDelivery !== false;
  }

  document.getElementById('customizeForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      shopName: document.getElementById('setShopName').value.trim(),
      slogan: document.getElementById('setSlogan').value.trim(),
      heroBadge: document.getElementById('setHeroBadge').value.trim(),
      heroTitle: document.getElementById('setHeroTitle').value.trim(),
      heroSubtitle: document.getElementById('setHeroSub').value.trim(),
      whatsapp: document.getElementById('setWhatsappClean').value.trim().replace(/\D/g, ''),
      whatsappDisplay: document.getElementById('setWhatsappDisplay').value.trim(),
      deliveryFee: Number(document.getElementById('setDeliveryFee').value),
      freeDeliveryMin: Number(document.getElementById('setFreeMin').value),
      schedule: document.getElementById('setSchedule').value.trim(),
      enableCashOnDelivery: document.getElementById('setEnableCash').checked
    };

    await window.StoreService.updateSettings(payload);
    toast('✨ Personalización guardada y reflejada en el Lobby');
    await refreshAdminData();
  });

  document.getElementById('passwordForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const msg = document.getElementById('pwMsg');
    const show = (text, ok) => {
      msg.textContent = text;
      msg.style.color = ok ? '#4ade80' : '#f87171';
      msg.classList.remove('hidden');
    };
    const current = document.getElementById('pwCurrent').value;
    const newU = document.getElementById('setNewUser').value.trim();
    const newP = document.getElementById('setNewPass').value;
    const confirmP = document.getElementById('pwConfirm').value;
    if (newP.length < 8) return show('La nueva contraseña debe tener al menos 8 caracteres.', false);
    if (newP !== confirmP) return show('La confirmación no coincide con la nueva contraseña.', false);
    try {
      const res = await window.StoreService.changePassword(current, newU, newP);
      e.target.reset();
      show(`Contraseña actualizada. Usuario: ${res.username}`, true);
      toast('🔑 Contraseña actualizada');
    } catch (err) {
      show(err.message || 'No se pudo cambiar la contraseña.', false);
    }
  });

  checkSession();
});
