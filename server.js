const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const os = require('os');

const app = express();
const PORT = process.env.PORT || 3000;
const SEED_DB_PATH = path.join(__dirname, 'data', 'db.json');

// La base de datos de trabajo vive FUERA de la carpeta del código (por defecto ~/carniceria-data),
// así ventas, pedidos, productos y la contraseña cambiada no se pierden cuando el hosting
// vuelve a desplegar el repositorio. data/db.json solo sirve como datos iniciales.
function resolveDbPath() {
  const dir = process.env.DATA_DIR || path.join(os.homedir(), 'carniceria-data');
  try {
    fs.mkdirSync(dir, { recursive: true });
    const target = path.join(dir, 'db.json');
    if (!fs.existsSync(target)) fs.copyFileSync(SEED_DB_PATH, target);
    fs.accessSync(target, fs.constants.W_OK);
    return target;
  } catch (err) {
    console.warn('No se pudo usar DATA_DIR, se usa data/db.json:', err.message);
    return SEED_DB_PATH;
  }
}
const DB_PATH = resolveDbPath();
console.log('Base de datos:', DB_PATH);

// Productos de carnitas agregados una sola vez a los datos existentes (versión 2 del catálogo)
const CARNITAS_SEED = [
  {
    "id": "prod-carnitas-maciza",
    "name": "Carnitas de Maciza",
    "category": "Carnitas",
    "anatomyZone": "pierna",
    "pricePerKg": 260,
    "pricePerPiece": 0,
    "saleUnit": "kg",
    "avgPieceWeightKg": 0.25,
    "pieceLabel": "porción (~250g)",
    "stockKg": 8,
    "minStockKg": 4,
    "costPerKg": 170,
    "image": "assets/img/especialidades-oaxaca.jpg",
    "badge": "Carnitas",
    "shortDesc": "Carne maciza de pierna cocida lentamente en su propia manteca, suave y jugosa.",
    "howToAsk": "Pídela por kilo o medio kilo; dinos si la quieres picada para tacos.",
    "cutOptions": [
      "Entera",
      "Picada para tacos",
      "Deshebrada"
    ],
    "spicesUsed": [],
    "active": true
  },
  {
    "id": "prod-carnitas-surtida",
    "name": "Carnitas Surtidas",
    "category": "Carnitas",
    "anatomyZone": "varias",
    "pricePerKg": 240,
    "pricePerPiece": 0,
    "saleUnit": "kg",
    "avgPieceWeightKg": 0.25,
    "pieceLabel": "porción (~250g)",
    "stockKg": 10,
    "minStockKg": 5,
    "costPerKg": 155,
    "image": "assets/img/especialidades-oaxaca.jpg",
    "badge": "Carnitas",
    "shortDesc": "Mezcla de maciza, costilla, cuerito y buche: el surtido tradicional.",
    "howToAsk": "Pídelas 'surtidas' y dinos si quieres más maciza o más cuerito.",
    "cutOptions": [
      "Surtido de la casa",
      "Más maciza",
      "Más cuerito"
    ],
    "spicesUsed": [],
    "active": true
  },
  {
    "id": "prod-carnitas-costilla",
    "name": "Costilla de Carnitas",
    "category": "Carnitas",
    "anatomyZone": "costillar",
    "pricePerKg": 250,
    "pricePerPiece": 0,
    "saleUnit": "kg",
    "avgPieceWeightKg": 0.25,
    "pieceLabel": "porción (~250g)",
    "stockKg": 6,
    "minStockKg": 3,
    "costPerKg": 165,
    "image": "assets/img/costillas-especias.jpg",
    "badge": "Carnitas",
    "shortDesc": "Costilla dorada en cazo, con hueso y mucho sabor.",
    "howToAsk": "Pídela por kilo; ideal para acompañar con tortillas y salsa verde.",
    "cutOptions": [
      "En trozos",
      "Entera"
    ],
    "spicesUsed": [],
    "active": true
  },
  {
    "id": "prod-carnitas-cuerito",
    "name": "Cuerito de Carnitas",
    "category": "Carnitas",
    "anatomyZone": "panceta",
    "pricePerKg": 200,
    "pricePerPiece": 0,
    "saleUnit": "kg",
    "avgPieceWeightKg": 0.25,
    "pieceLabel": "porción (~250g)",
    "stockKg": 4,
    "minStockKg": 2,
    "costPerKg": 120,
    "image": "assets/img/especialidades-oaxaca.jpg",
    "badge": "Extra de carnitas",
    "shortDesc": "Cuerito suave cocido en manteca, perfecto como extra para tus tacos.",
    "howToAsk": "Agrégalo como extra a tus carnitas, por cuarto o medio kilo.",
    "cutOptions": [
      "Picado",
      "En tiras"
    ],
    "spicesUsed": [],
    "active": true
  },
  {
    "id": "prod-carnitas-buche",
    "name": "Buche de Carnitas",
    "category": "Carnitas",
    "anatomyZone": "varias",
    "pricePerKg": 220,
    "pricePerPiece": 0,
    "saleUnit": "kg",
    "avgPieceWeightKg": 0.25,
    "pieceLabel": "porción (~250g)",
    "stockKg": 3,
    "minStockKg": 2,
    "costPerKg": 130,
    "image": "assets/img/especialidades-oaxaca.jpg",
    "badge": "Extra de carnitas",
    "shortDesc": "Buche bien cocido y suave, el extra favorito de los conocedores.",
    "howToAsk": "Pídelo picado para tacos o mezclado con tu surtido.",
    "cutOptions": [
      "Picado",
      "Entero"
    ],
    "spicesUsed": [],
    "active": true
  },
  {
    "id": "prod-carnitas-orden",
    "name": "Orden de Carnitas (con tortillas y salsa)",
    "category": "Carnitas",
    "anatomyZone": "varias",
    "pricePerKg": 240,
    "pricePerPiece": 95,
    "saleUnit": "pieza",
    "avgPieceWeightKg": 0.25,
    "pieceLabel": "orden",
    "stockKg": 10,
    "minStockKg": 3,
    "costPerKg": 150,
    "image": "assets/img/especialidades-oaxaca.jpg",
    "badge": "Precio por orden",
    "shortDesc": "Un cuarto de carnitas surtidas con tortillas, cebolla, cilantro y salsa.",
    "howToAsk": "Pide cuántas órdenes quieres; el precio es por orden.",
    "cutOptions": [
      "Surtida",
      "Solo maciza"
    ],
    "spicesUsed": [],
    "active": true
  }
];
(function addCarnitasOnce() {
  try {
    const db = JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
    db.settings = db.settings || {};
    if ((db.settings.catalogVersion || 1) < 2) {
      const ids = new Set((db.products || []).map((p) => p.id));
      const toAdd = CARNITAS_SEED.filter((p) => !ids.has(p.id));
      db.products = [...(db.products || []), ...toAdd];
      db.settings.catalogVersion = 2;
      fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf8');
      console.log(`Carnitas agregadas al catálogo: ${toAdd.length}`);
    }
  } catch (err) {
    console.warn('No se pudo agregar carnitas:', err.message);
  }
})();

// Limpieza única (2 dic 2026): borrar los pedidos de prueba guardados en el servidor
const ORDERS_RESET_VERSION = 1;
(function cleanDemoOrdersOnce() {
  try {
    const db = JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
    db.settings = db.settings || {};
    if ((db.settings.ordersResetVersion || 0) < ORDERS_RESET_VERSION) {
      const removed = (db.orders || []).length;
      db.orders = [];
      db.settings.ordersResetVersion = ORDERS_RESET_VERSION;
      fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf8');
      console.log(`Pedidos de prueba eliminados: ${removed}`);
    }
  } catch (err) {
    console.warn('No se pudo limpiar pedidos:', err.message);
  }
})();

app.use(cors());
app.use(express.json({ limit: '10mb' }));
// Ruta limpia /admin (antes del estatico para evitar la redireccion a /admin/)
app.get(['/admin', '/admin/'], (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});
// Recursos para agentes de IA (robots, sitemap, llms.txt, Markdown, MCP)
require('./agents').mountAgentRoutes(app, { loadDB, publicProduct });
app.use(express.static(path.join(__dirname, 'public'), { extensions: ['html'] }));

// In-memory cache + disk persistence (safe for both local/VPS and serverless)
let memoryDB = null;

// ---- Seguridad del panel administrativo ----
// Contraseña guardada como hash scrypt ("scrypt$salt$hash"). Si db.json trae la
// contraseña en texto plano (primer arranque), se convierte a hash al iniciar sesión.
// Los tokens de sesión van firmados con HMAC y caducan en 12 horas, así sobreviven
// a reinicios del servidor sin guardar sesiones en disco.
const TOKEN_TTL_MS = 12 * 60 * 60 * 1000;

function hashPassword(plain) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(plain), salt, 64).toString('hex');
  return `scrypt$${salt}$${hash}`;
}

function verifyPassword(plain, stored) {
  if (!stored) return false;
  if (!String(stored).startsWith('scrypt$')) {
    const a = Buffer.from(String(plain));
    const b = Buffer.from(String(stored));
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  }
  const [, salt, hash] = stored.split('$');
  const test = crypto.scryptSync(String(plain), salt, 64);
  const ref = Buffer.from(hash, 'hex');
  return ref.length === test.length && crypto.timingSafeEqual(ref, test);
}

function getSessionSecret(db) {
  if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET;
  if (!db.settings.sessionSecret) {
    db.settings.sessionSecret = crypto.randomBytes(32).toString('hex');
    saveDB(db);
  }
  return db.settings.sessionSecret;
}

function signToken(db, username) {
  const payload = Buffer.from(JSON.stringify({ u: username, exp: Date.now() + TOKEN_TTL_MS })).toString('base64url');
  const sig = crypto.createHmac('sha256', getSessionSecret(db)).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(db, token) {
  const [payload, sig] = String(token || '').split('.');
  if (!payload || !sig) return false;
  const expected = crypto.createHmac('sha256', getSessionSecret(db)).update(payload).digest('base64url');
  if (expected.length !== sig.length || !crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(sig))) return false;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return data.exp > Date.now();
  } catch (e) {
    return false;
  }
}

// Credenciales vigentes: si el administrador ya cambió su contraseña desde el panel, esa manda.
// Si no, se usan ADMIN_USER / ADMIN_PASSWORD del hosting (si existen) o la contraseña inicial.
function currentCredentials(db) {
  const auth = db.settings?.adminAuth || {};
  if (!auth.changedInPanel && process.env.ADMIN_PASSWORD) {
    return { username: process.env.ADMIN_USER || auth.username || 'admin', password: process.env.ADMIN_PASSWORD, fromEnv: true };
  }
  return { username: auth.username || 'admin', password: auth.passwordHash || 'carmelita2026', fromEnv: false };
}

// Quita datos sensibles antes de enviarlos al navegador del administrador
function adminSafeDB(db) {
  const { adminAuth, sessionSecret, ...settings } = db.settings || {};
  return { ...db, settings: { ...settings, adminAuth: { username: adminAuth?.username || 'admin' } } };
}

function loadDB() {
  if (memoryDB) return memoryDB;
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf8');
    memoryDB = JSON.parse(raw);
    return memoryDB;
  } catch (err) {
    console.error('Error loading db.json:', err.message);
    memoryDB = {
      settings: { shopName: 'Carnicería Carmelita', whatsapp: '529512047116' },
      bankAccounts: [],
      branches: [],
      products: [],
      spices: [],
      recipes: [],
      orders: [],
      sales: [],
      purchases: []
    };
    return memoryDB;
  }
}

function saveDB(db) {
  memoryDB = db;
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf8');
  } catch (err) {
    // Read-only filesystem fallback (e.g., serverless preview) keeps memoryDB active
    console.warn('Persist warning (using memory cache):', err.message);
  }
}

function requireAdmin(req, res, next) {
  const auth = req.headers.authorization || '';
  const token = auth.replace('Bearer ', '').trim();
  if (!token || !verifyToken(loadDB(), token)) {
    return res.status(401).json({ error: 'Sesión administrativa no autorizada. Inicia sesión nuevamente.' });
  }
  next();
}

function sanitizePublicSettings(settings) {
  return {
    shopName: settings.shopName,
    slogan: settings.slogan,
    heroBadge: settings.heroBadge,
    heroTitle: settings.heroTitle,
    heroSubtitle: settings.heroSubtitle,
    whatsapp: settings.whatsapp,
    whatsappDisplay: settings.whatsappDisplay,
    schedule: settings.schedule,
    deliveryFee: settings.deliveryFee,
    freeDeliveryMin: settings.freeDeliveryMin,
    enableHomeDelivery: settings.enableHomeDelivery,
    enablePickup: settings.enablePickup,
    enableCashOnDelivery: settings.enableCashOnDelivery,
    accentColor: settings.accentColor,
    mercadoPago: {
      enabled: settings.mercadoPago?.enabled ?? true,
      sandboxMode: settings.mercadoPago?.sandboxMode ?? true,
      publicKey: settings.mercadoPago?.publicKey || '',
      hasAccessToken: Boolean(settings.mercadoPago?.accessToken && settings.mercadoPago.accessToken.trim().length > 10)
    }
  };
}

// Smart Restock & Demand Calculator Engine
function computeRestockPlan(db, multiplier = 1.0) {
  const salesByProduct = {};
  (db.sales || []).forEach((s) => {
    salesByProduct[s.productId] = (salesByProduct[s.productId] || 0) + Number(s.weightKg || 0);
  });
  (db.orders || []).forEach((o) => {
    if (o.status !== 'cancelado') {
      (o.items || []).forEach((it) => {
        salesByProduct[it.productId] = (salesByProduct[it.productId] || 0) + Number(it.weightKg || 0);
      });
    }
  });

  const meatRecommendations = (db.products || []).map((p) => {
    const recentSoldKg = Number((salesByProduct[p.id] || 0).toFixed(2));
    const targetStockKg = Number(((p.minStockKg + recentSoldKg * 0.65) * multiplier).toFixed(1));
    const currentKg = Number(p.stockKg || 0);
    const neededKg = Math.max(0, Number((targetStockKg - currentKg).toFixed(1)));
    const urgencyRatio = p.minStockKg > 0 ? (p.minStockKg - currentKg) / p.minStockKg : 0;
    let priority = 'Óptimo';
    if (currentKg <= 0.5 || currentKg < p.minStockKg * 0.45) priority = 'Urgente';
    else if (currentKg < p.minStockKg || neededKg > 3) priority = 'Prioritario';
    else if (neededKg > 0) priority = 'Sugerido';

    return {
      id: p.id,
      name: p.name,
      category: p.category,
      currentStock: currentKg,
      minStock: p.minStockKg,
      recentDemandKg: recentSoldKg,
      targetStockKg,
      neededQty: neededKg,
      unit: 'kg',
      estimatedCost: Number((neededKg * (p.costPerKg || p.pricePerKg * 0.7)).toFixed(2)),
      priority,
      score: Number((urgencyRatio * 100 + recentSoldKg * 3 + neededKg * 2).toFixed(1))
    };
  }).sort((a, b) => b.score - a.score);

  // Calculate spice demand based on meat sales + needed meat prep + spice minStock
  const projectedSpiceGrams = {};
  meatRecommendations.forEach((mr) => {
    const prod = db.products.find((x) => x.id === mr.id);
    if (prod && Array.isArray(prod.spicesUsed)) {
      const baseKg = mr.neededQty + mr.recentDemandKg * 0.5;
      prod.spicesUsed.forEach((spUse) => {
        projectedSpiceGrams[spUse.spiceId] =
          (projectedSpiceGrams[spUse.spiceId] || 0) + baseKg * Number(spUse.gramsPerKg || 0);
      });
    }
  });

  const spiceRecommendations = (db.spices || []).map((sp) => {
    const extraKgFromPrep = Number(((projectedSpiceGrams[sp.id] || 0) / 1000).toFixed(2));
    const targetStock = Number(((sp.minStock + extraKgFromPrep) * multiplier).toFixed(2));
    const current = Number(sp.stock || 0);
    const neededQty = Math.max(0, Number((targetStock - current).toFixed(2)));
    let priority = 'Óptimo';
    if (current < sp.minStock * 0.45) priority = 'Urgente';
    else if (current < sp.minStock || neededQty > 0.5) priority = 'Prioritario';
    else if (neededQty > 0) priority = 'Sugerido';

    const score = Number((((sp.minStock - current) / (sp.minStock || 1)) * 100 + extraKgFromPrep * 25).toFixed(1));
    return {
      id: sp.id,
      name: sp.name,
      usageNote: sp.usageNote,
      currentStock: current,
      minStock: sp.minStock,
      extraPrepDemandKg: extraKgFromPrep,
      targetStock,
      neededQty,
      unit: sp.unit || 'kg',
      estimatedCost: Number((neededQty * (sp.costPerUnit || 100)).toFixed(2)),
      priority,
      score
    };
  }).sort((a, b) => b.score - a.score);

  const totalMeatCost = meatRecommendations.reduce((acc, x) => acc + x.estimatedCost, 0);
  const totalSpiceCost = spiceRecommendations.reduce((acc, x) => acc + x.estimatedCost, 0);

  return {
    multiplier,
    meatRecommendations,
    spiceRecommendations,
    summary: {
      topMeatNeeded: meatRecommendations[0] || null,
      topSpiceNeeded: spiceRecommendations[0] || null,
      urgentMeatsCount: meatRecommendations.filter((x) => x.priority === 'Urgente' || x.priority === 'Prioritario').length,
      urgentSpicesCount: spiceRecommendations.filter((x) => x.priority === 'Urgente' || x.priority === 'Prioritario').length,
      totalEstimatedInvestment: Number((totalMeatCost + totalSpiceCost).toFixed(2))
    }
  };
}


// Vista pública de un producto: nunca muestra kilos restantes, costos ni especias.
// stockStatus: 'out' (agotado), 'low' (pocos kilos) u 'ok' (sin aviso).
function stockStatusOf(p) {
  const kg = Number(p.stockKg || 0);
  if (kg <= 0.05) return 'out';
  if (kg < Number(p.minStockKg || 0)) return 'low';
  return 'ok';
}

function publicProduct(p) {
  const { stockKg, minStockKg, costPerKg, spicesUsed, ...rest } = p;
  return { ...rest, stockStatus: stockStatusOf(p) };
}

// Precio de una línea: por pieza si el producto tiene precio propio por pieza, si no por kilo
function linePrice(prod, unitMode, quantity, weightKg) {
  const ppp = Number(prod.pricePerPiece || 0);
  if (unitMode === 'piezas' && ppp > 0) return Number((Number(quantity || 0) * ppp).toFixed(2));
  return Number((Number(weightKg || 0) * Number(prod.pricePerKg || 0)).toFixed(2));
}

const PRODUCT_NUMBER_FIELDS = ['pricePerKg', 'pricePerPiece', 'avgPieceWeightKg', 'stockKg', 'minStockKg', 'costPerKg'];
function cleanSaleUnit(v) {
  return ['kg', 'pieza', 'ambos'].includes(v) ? v : 'ambos';
}

// Public Bootstrap Endpoint
app.get('/api/bootstrap', (req, res) => {
  const db = loadDB();
  res.json({
    settings: sanitizePublicSettings(db.settings),
    bankAccounts: (db.bankAccounts || []).filter((b) => b.active),
    branches: (db.branches || []).filter((b) => b.active !== false),
    products: (db.products || []).filter((p) => p.active !== false).map(publicProduct),
    recipes: db.recipes || []
  });
});

// Admin Login
app.post('/api/auth/login', (req, res) => {
  const db = loadDB();
  const { username, password } = req.body || {};
  // En producción, ADMIN_USER / ADMIN_PASSWORD (variables de entorno del hosting) tienen prioridad:
  // así la contraseña real nunca está en el repositorio y sobrevive a cada redespliegue.
  const creds = currentCredentials(db);
  const validUser = creds.username;
  const storedPass = creds.password;

  if (username === validUser && verifyPassword(password || '', storedPass)) {
    if (!creds.fromEnv && !String(storedPass).startsWith('scrypt$')) {
      db.settings.adminAuth = { username: validUser, passwordHash: hashPassword(password) };
      saveDB(db);
    }
    const token = signToken(db, validUser);
    return res.json({
      ok: true,
      token,
      username: validUser
    });
  }
  return res.status(401).json({ error: 'Usuario o contraseña incorrectos.' });
});

// Full Admin State
app.get('/api/admin/state', requireAdmin, (req, res) => {
  const db = loadDB();
  const restock = computeRestockPlan(db, 1.0);
  res.json({
    ...adminSafeDB(db),
    restock
  });
});

// Restock Calculator Endpoint
app.post('/api/calculator/restock', (req, res) => {
  const db = loadDB();
  const multiplier = Math.max(0.5, Math.min(3.5, Number(req.body?.multiplier || 1.0)));
  res.json(computeRestockPlan(db, multiplier));
});

// Update Settings & Mercado Pago Keys
app.put('/api/admin/settings', requireAdmin, (req, res) => {
  const db = loadDB();
  const incoming = req.body || {};

  db.settings = {
    ...db.settings,
    shopName: incoming.shopName ?? db.settings.shopName,
    slogan: incoming.slogan ?? db.settings.slogan,
    heroBadge: incoming.heroBadge ?? db.settings.heroBadge,
    heroTitle: incoming.heroTitle ?? db.settings.heroTitle,
    heroSubtitle: incoming.heroSubtitle ?? db.settings.heroSubtitle,
    whatsapp: incoming.whatsapp ?? db.settings.whatsapp,
    whatsappDisplay: incoming.whatsappDisplay ?? db.settings.whatsappDisplay,
    schedule: incoming.schedule ?? db.settings.schedule,
    deliveryFee: Number(incoming.deliveryFee ?? db.settings.deliveryFee),
    freeDeliveryMin: Number(incoming.freeDeliveryMin ?? db.settings.freeDeliveryMin),
    enableHomeDelivery: incoming.enableHomeDelivery ?? db.settings.enableHomeDelivery,
    enablePickup: incoming.enablePickup ?? db.settings.enablePickup,
    enableCashOnDelivery: incoming.enableCashOnDelivery ?? db.settings.enableCashOnDelivery,
    mercadoPago: {
      ...db.settings.mercadoPago,
      ...(incoming.mercadoPago || {})
    }
  };

  saveDB(db);
  res.json({ ok: true, settings: adminSafeDB(db).settings });
});

// Cambiar usuario / contraseña del administrador (pide la contraseña actual)
app.post('/api/admin/password', requireAdmin, (req, res) => {
  const db = loadDB();
  const { currentPassword, newUsername, newPassword } = req.body || {};
  const creds = currentCredentials(db);
  if (!verifyPassword(currentPassword || '', creds.password)) {
    return res.status(400).json({ error: 'La contraseña actual no es correcta.' });
  }
  if (!newPassword || String(newPassword).length < 8) {
    return res.status(400).json({ error: 'La nueva contraseña debe tener al menos 8 caracteres.' });
  }
  const username = String(newUsername || '').trim() || creds.username;
  db.settings.adminAuth = { username, passwordHash: hashPassword(newPassword), changedInPanel: true };
  // Nuevo secreto de sesión: cierra todas las sesiones abiertas con la contraseña anterior
  db.settings.sessionSecret = crypto.randomBytes(32).toString('hex');
  saveDB(db);
  res.json({ ok: true, username, token: signToken(db, username) });
});

// Products CRUD
app.post('/api/admin/products', requireAdmin, (req, res) => {
  const db = loadDB();
  const body = req.body || {};
  const newProd = {
    id: 'prod-' + Date.now(),
    name: body.name || 'Nuevo Corte',
    category: body.category || 'Cerdo Fresco',
    anatomyZone: body.anatomyZone || 'lomo',
    pricePerKg: Number(body.pricePerKg || 140),
    pricePerPiece: Number(body.pricePerPiece || 0),
    saleUnit: cleanSaleUnit(body.saleUnit),
    avgPieceWeightKg: Number(body.avgPieceWeightKg || 0.25),
    pieceLabel: body.pieceLabel || 'pieza (~250g)',
    stockKg: Number(body.stockKg || 0),
    minStockKg: Number(body.minStockKg || 8),
    costPerKg: Number(body.costPerKg || 95),
    image: body.image || 'assets/img/cortes-cerdo.jpg',
    badge: body.badge || 'Fresco del Día',
    shortDesc: body.shortDesc || 'Corte fresco seleccionado de Carnicería Carmelita.',
    howToAsk: body.howToAsk || 'Pídelo al gusto: entero, en bistec o en trozos.',
    cutOptions: Array.isArray(body.cutOptions) && body.cutOptions.length
      ? body.cutOptions
      : ['Corte estándar', 'En trozos', 'En bistec delgado'],
    spicesUsed: Array.isArray(body.spicesUsed) ? body.spicesUsed : [],
    active: body.active !== false
  };
  db.products.unshift(newProd);
  saveDB(db);
  res.json({ ok: true, product: newProd });
});

app.put('/api/admin/products/:id', requireAdmin, (req, res) => {
  const db = loadDB();
  const idx = db.products.findIndex((p) => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Producto no encontrado' });

  const b = req.body || {};
  db.products[idx] = {
    ...db.products[idx],
    ...b,
    pricePerKg: b.pricePerKg !== undefined ? Number(b.pricePerKg) : db.products[idx].pricePerKg,
    avgPieceWeightKg: b.avgPieceWeightKg !== undefined ? Number(b.avgPieceWeightKg) : db.products[idx].avgPieceWeightKg,
    stockKg: b.stockKg !== undefined ? Number(b.stockKg) : db.products[idx].stockKg,
    minStockKg: b.minStockKg !== undefined ? Number(b.minStockKg) : db.products[idx].minStockKg,
    costPerKg: b.costPerKg !== undefined ? Number(b.costPerKg) : db.products[idx].costPerKg,
    pricePerPiece: b.pricePerPiece !== undefined ? Number(b.pricePerPiece || 0) : Number(db.products[idx].pricePerPiece || 0),
    saleUnit: b.saleUnit !== undefined ? cleanSaleUnit(b.saleUnit) : (db.products[idx].saleUnit || 'ambos')
  };
  saveDB(db);
  res.json({ ok: true, product: db.products[idx] });
});

app.delete('/api/admin/products/:id', requireAdmin, (req, res) => {
  const db = loadDB();
  db.products = db.products.filter((p) => p.id !== req.params.id);
  saveDB(db);
  res.json({ ok: true });
});

// Spices CRUD
app.post('/api/admin/spices', requireAdmin, (req, res) => {
  const db = loadDB();
  const b = req.body || {};
  const spice = {
    id: 'sp-' + Date.now(),
    name: b.name || 'Nueva Especia',
    unit: b.unit || 'kg',
    stock: Number(b.stock || 0),
    minStock: Number(b.minStock || 1),
    costPerUnit: Number(b.costPerUnit || 100),
    usageNote: b.usageNote || 'Insumo de preparación artesanal'
  };
  db.spices.push(spice);
  saveDB(db);
  res.json({ ok: true, spice });
});

app.put('/api/admin/spices/:id', requireAdmin, (req, res) => {
  const db = loadDB();
  const idx = db.spices.findIndex((s) => s.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Especia no encontrada' });
  const b = req.body || {};
  db.spices[idx] = {
    ...db.spices[idx],
    ...b,
    stock: b.stock !== undefined ? Number(b.stock) : db.spices[idx].stock,
    minStock: b.minStock !== undefined ? Number(b.minStock) : db.spices[idx].minStock,
    costPerUnit: b.costPerUnit !== undefined ? Number(b.costPerUnit) : db.spices[idx].costPerUnit
  };
  saveDB(db);
  res.json({ ok: true, spice: db.spices[idx] });
});

app.delete('/api/admin/spices/:id', requireAdmin, (req, res) => {
  const db = loadDB();
  db.spices = db.spices.filter((s) => s.id !== req.params.id);
  saveDB(db);
  res.json({ ok: true });
});

// Register Counter Sale (POS)
app.post('/api/admin/sales', requireAdmin, (req, res) => {
  const db = loadDB();
  const { productId, weightKg, paymentMethod, note, unitMode, quantity } = req.body || {};
  const product = db.products.find((p) => p.id === productId);
  if (!product) return res.status(404).json({ error: 'Pieza no encontrada' });

  const kg = Number(weightKg || 0);
  if (kg <= 0) return res.status(400).json({ error: 'Cantidad inválida' });

  product.stockKg = Math.max(0, Number((product.stockKg - kg).toFixed(3)));

  // Deduct proportional spices if specialty/marinated cut
  if (Array.isArray(product.spicesUsed)) {
    product.spicesUsed.forEach((su) => {
      const sp = db.spices.find((x) => x.id === su.spiceId);
      if (sp) {
        const usedKg = (kg * Number(su.gramsPerKg || 0)) / 1000;
        sp.stock = Math.max(0, Number((sp.stock - usedKg).toFixed(3)));
      }
    });
  }

  const sale = {
    id: 'VTA-' + Math.floor(1000 + Math.random() * 9000),
    date: new Date().toISOString(),
    channel: 'mostrador',
    productId: product.id,
    productName: product.name,
    weightKg: kg,
    total: linePrice(product, unitMode, quantity, kg),
    paymentMethod: paymentMethod || 'Efectivo',
    note: note || 'Venta en mostrador'
  };

  db.sales.unshift(sale);
  saveDB(db);
  res.json({ ok: true, sale, updatedStockKg: product.stockKg });
});

// Register Supplier Purchase (Restock Meat or Spice)
app.post('/api/admin/purchases', requireAdmin, (req, res) => {
  const db = loadDB();
  const { itemType, itemId, supplier, quantity, totalCost, note } = req.body || {};
  const qty = Number(quantity || 0);
  if (qty <= 0) return res.status(400).json({ error: 'Cantidad inválida' });

  let itemName = 'Insumo';
  let unit = 'kg';

  if (itemType === 'spice') {
    const sp = db.spices.find((s) => s.id === itemId);
    if (!sp) return res.status(404).json({ error: 'Especia no encontrada' });
    sp.stock = Number((sp.stock + qty).toFixed(3));
    itemName = sp.name;
    unit = sp.unit || 'kg';
  } else {
    const prod = db.products.find((p) => p.id === itemId);
    if (!prod) return res.status(404).json({ error: 'Producto no encontrado' });
    prod.stockKg = Number((prod.stockKg + qty).toFixed(3));
    itemName = prod.name;
    unit = 'kg';
  }

  const purchase = {
    id: 'CMP-' + Math.floor(1000 + Math.random() * 9000),
    date: new Date().toISOString(),
    itemType: itemType || 'meat',
    itemId,
    itemName,
    supplier: supplier || 'Proveedor Local',
    quantity: qty,
    unit,
    totalCost: Number(totalCost || 0),
    note: note || 'Reabastecimiento de inventario'
  };

  db.purchases.unshift(purchase);
  saveDB(db);
  res.json({ ok: true, purchase });
});

// Public Customer Order (Apartado or Entrega a Domicilio)
app.post('/api/orders', (req, res) => {
  const db = loadDB();
  const b = req.body || {};
  if (!Array.isArray(b.items) || b.items.length === 0) {
    return res.status(400).json({ error: 'El carrito está vacío.' });
  }

  let itemsSubtotal = 0;
  const normalizedItems = [];

  for (const item of b.items) {
    const prod = db.products.find((p) => p.id === item.productId);
    if (!prod) continue;
    const weightKg = Number(Number(item.weightKg || 0).toFixed(3));
    if (weightKg <= 0) continue;

    const lineSubtotal = linePrice(prod, item.unitMode, item.quantityInput, weightKg);
    itemsSubtotal += lineSubtotal;

    // Reserve / deduct from available stock
    prod.stockKg = Math.max(0, Number((prod.stockKg - weightKg).toFixed(3)));

    normalizedItems.push({
      productId: prod.id,
      name: prod.name,
      unitMode: item.unitMode || 'kg',
      quantityInput: item.quantityInput || weightKg,
      weightKg,
      pricePerKg: prod.pricePerKg,
      pricePerPiece: Number(prod.pricePerPiece || 0),
      subtotal: lineSubtotal,
      cutOption: item.cutOption || 'Corte estándar'
    });
  }

  const isDelivery = b.deliveryType === 'domicilio';
  const deliveryFee = isDelivery
    ? (itemsSubtotal >= Number(db.settings.freeDeliveryMin || 450) ? 0 : Number(db.settings.deliveryFee || 35))
    : 0;
  const total = Number((itemsSubtotal + deliveryFee).toFixed(2));

  const folio = 'CC-' + Math.floor(1005 + Math.random() * 8990);
  const newOrder = {
    id: folio,
    createdAt: new Date().toISOString(),
    customerName: b.customerName || 'Cliente Mostrador Digital',
    customerPhone: b.customerPhone || '',
    deliveryType: b.deliveryType || 'domicilio',
    branchId: b.branchId || (db.branches[0]?.id || 'branch-matriz'),
    address: b.address || 'Recoge en sucursal',
    reference: b.reference || '',
    scheduledTime: b.scheduledTime || 'Lo antes posible',
    paymentMethod: b.paymentMethod || 'deposito',
    paymentAccountName: b.paymentAccountName || '',
    paymentStatus: b.paymentMethod === 'mercadopago' ? 'procesando_mp' : 'pendiente_comprobante',
    status: b.deliveryType === 'apartado' ? 'apartado' : 'pendiente',
    items: normalizedItems,
    deliveryFee,
    total,
    notes: b.notes || ''
  };

  db.orders.unshift(newOrder);
  saveDB(db);

  res.json({ ok: true, order: newOrder });
});

// Admin Order Status Update
app.put('/api/admin/orders/:id', requireAdmin, (req, res) => {
  const db = loadDB();
  const order = db.orders.find((o) => o.id === req.params.id);
  if (!order) return res.status(404).json({ error: 'Pedido no encontrado' });

  const prevStatus = order.status;
  const nextStatus = req.body?.status ?? order.status;

  // Restore stock if cancelling an active order
  if (prevStatus !== 'cancelado' && nextStatus === 'cancelado') {
    (order.items || []).forEach((it) => {
      const prod = db.products.find((p) => p.id === it.productId);
      if (prod) prod.stockKg = Number((prod.stockKg + Number(it.weightKg || 0)).toFixed(3));
    });
  }

  order.status = nextStatus;
  if (req.body?.paymentStatus) order.paymentStatus = req.body.paymentStatus;
  saveDB(db);
  res.json({ ok: true, order });
});

// Devuelve al inventario los kilos de un pedido que aún no se entregó ni se canceló
function restoreOrderStock(db, order) {
  if (order.status === 'cancelado' || order.status === 'entregado') return;
  (order.items || []).forEach((it) => {
    const prod = db.products.find((p) => p.id === it.productId);
    if (prod) prod.stockKg = Number((prod.stockKg + Number(it.weightKg || 0)).toFixed(3));
  });
}

// Eliminar un pedido
app.delete('/api/admin/orders/:id', requireAdmin, (req, res) => {
  const db = loadDB();
  const idx = (db.orders || []).findIndex((o) => o.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Pedido no encontrado' });
  restoreOrderStock(db, db.orders[idx]);
  db.orders.splice(idx, 1);
  saveDB(db);
  res.json({ ok: true });
});

// Eliminar todos los pedidos
app.delete('/api/admin/orders', requireAdmin, (req, res) => {
  const db = loadDB();
  const count = (db.orders || []).length;
  (db.orders || []).forEach((o) => restoreOrderStock(db, o));
  db.orders = [];
  saveDB(db);
  res.json({ ok: true, deleted: count });
});

// Bank Accounts CRUD
app.post('/api/admin/bank-accounts', requireAdmin, (req, res) => {
  const db = loadDB();
  const b = req.body || {};
  if (b.isPrimary) {
    db.bankAccounts.forEach((acc) => { acc.isPrimary = false; });
  }
  const acc = {
    id: 'bank-' + Date.now(),
    bankName: b.bankName || 'Banco',
    holderName: b.holderName || 'Carnicería Carmelita',
    clabe: b.clabe || '',
    cardNumber: b.cardNumber || '',
    accountNumber: b.accountNumber || '',
    instructions: b.instructions || 'Enviar comprobante por WhatsApp con número de pedido.',
    active: b.active !== false,
    isPrimary: Boolean(b.isPrimary)
  };
  db.bankAccounts.push(acc);
  saveDB(db);
  res.json({ ok: true, bankAccount: acc });
});

app.put('/api/admin/bank-accounts/:id', requireAdmin, (req, res) => {
  const db = loadDB();
  const idx = db.bankAccounts.findIndex((a) => a.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Cuenta no encontrada' });
  if (req.body?.isPrimary) {
    db.bankAccounts.forEach((acc) => { acc.isPrimary = false; });
  }
  db.bankAccounts[idx] = { ...db.bankAccounts[idx], ...req.body };
  saveDB(db);
  res.json({ ok: true, bankAccount: db.bankAccounts[idx] });
});

app.delete('/api/admin/bank-accounts/:id', requireAdmin, (req, res) => {
  const db = loadDB();
  db.bankAccounts = db.bankAccounts.filter((a) => a.id !== req.params.id);
  saveDB(db);
  res.json({ ok: true });
});

// Branches & Matriz Map CRUD
app.post('/api/admin/branches', requireAdmin, (req, res) => {
  const db = loadDB();
  const b = req.body || {};
  if (b.type === 'matriz') {
    db.branches.forEach((br) => { if (br.type === 'matriz') br.type = 'sucursal'; });
  }
  const branch = {
    id: 'branch-' + Date.now(),
    name: b.name || 'Nueva Sucursal Carmelita',
    type: b.type || 'sucursal',
    address: b.address || 'Oaxaca de Juárez, Oax.',
    phone: b.phone || db.settings.whatsappDisplay || '+52 951 204 7116',
    schedule: b.schedule || 'Lun - Dom: 7:00 AM - 5:30 PM',
    lat: Number(b.lat || 17.0605),
    lng: Number(b.lng || -96.7253),
    deliveryRadiusKm: Number(b.deliveryRadiusKm || 5),
    active: b.active !== false,
    notes: b.notes || 'Atención en mostrador y apartados.'
  };
  db.branches.push(branch);
  saveDB(db);
  res.json({ ok: true, branch });
});

app.put('/api/admin/branches/:id', requireAdmin, (req, res) => {
  const db = loadDB();
  const idx = db.branches.findIndex((br) => br.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Sucursal no encontrada' });
  if (req.body?.type === 'matriz') {
    db.branches.forEach((br) => { if (br.id !== req.params.id && br.type === 'matriz') br.type = 'sucursal'; });
  }
  db.branches[idx] = {
    ...db.branches[idx],
    ...req.body,
    lat: req.body?.lat !== undefined ? Number(req.body.lat) : db.branches[idx].lat,
    lng: req.body?.lng !== undefined ? Number(req.body.lng) : db.branches[idx].lng,
    deliveryRadiusKm: req.body?.deliveryRadiusKm !== undefined ? Number(req.body.deliveryRadiusKm) : db.branches[idx].deliveryRadiusKm
  };
  saveDB(db);
  res.json({ ok: true, branch: db.branches[idx] });
});

app.delete('/api/admin/branches/:id', requireAdmin, (req, res) => {
  const db = loadDB();
  db.branches = db.branches.filter((br) => br.id !== req.params.id);
  saveDB(db);
  res.json({ ok: true });
});

// Mercado Pago Checkout Preference Integration
app.post('/api/mercadopago/create-preference', async (req, res) => {
  const db = loadDB();
  const mp = db.settings?.mercadoPago || {};
  const { orderId, items, deliveryFee, payerName, originUrl } = req.body || {};

  const accessToken = (mp.accessToken || process.env.MP_ACCESS_TOKEN || '').trim();

  const mpItems = (items || []).map((it) => ({
    title: `${it.name} (${it.weightKg} kg - ${it.cutOption || 'Estándar'})`,
    quantity: 1,
    currency_id: 'MXN',
    unit_price: Number(Number(it.subtotal || 0).toFixed(2))
  }));

  if (Number(deliveryFee) > 0) {
    mpItems.push({
      title: 'Servicio de Entrega a Domicilio - Carnicería Carmelita',
      quantity: 1,
      currency_id: 'MXN',
      unit_price: Number(deliveryFee)
    });
  }

  // Real Mercado Pago API call when Access Token is configured
  if (accessToken.length > 15) {
    try {
      const baseUrl = originUrl || `http://localhost:${PORT}`;
      const response = await fetch('https://api.mercadopago.com/checkout/preferences', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`
        },
        body: JSON.stringify({
          items: mpItems,
          payer: { name: payerName || 'Cliente Carmelita' },
          external_reference: orderId || 'CC-ORDER',
          statement_descriptor: mp.statementDescriptor || 'CARNICERIA CARMELITA',
          back_urls: {
            success: `${baseUrl}/?mp_status=approved&order=${orderId}`,
            failure: `${baseUrl}/?mp_status=failure&order=${orderId}`,
            pending: `${baseUrl}/?mp_status=pending&order=${orderId}`
          }
        })
      });

      const data = await response.json();
      if (response.ok && (data.init_point || data.sandbox_init_point)) {
        return res.json({
          ok: true,
          mode: mp.sandboxMode ? 'sandbox_live' : 'production_live',
          preferenceId: data.id,
          checkoutUrl: mp.sandboxMode ? (data.sandbox_init_point || data.init_point) : data.init_point
        });
      }
      return res.status(400).json({
        ok: false,
        error: data.message || 'Mercado Pago rechazó las credenciales. Verifica tu Access Token en /admin.'
      });
    } catch (err) {
      return res.status(500).json({ ok: false, error: 'Error de red al conectar con Mercado Pago: ' + err.message });
    }
  }

  // Interactive Demo/Sandbox mode when no live Access Token has been pasted yet
  return res.json({
    ok: true,
    mode: 'demo_sandbox',
    preferenceId: 'PREF-DEMO-' + Date.now(),
    checkoutUrl: null,
    message: 'Modo demostración activo. Ingresa tu Access Token real de Mercado Pago en /admin -> Pagos para redirigir al cobro real.'
  });
});

// Virtual Butcher Assistant ("Don Carmelo")
app.post('/api/assistant', (req, res) => {
  const db = loadDB();
  const q = String(req.body?.message || '').toLowerCase();

  const available = (db.products || []).filter((p) => p.active !== false && p.stockKg > 0);
  const matriz = (db.branches || []).find((b) => b.type === 'matriz') || db.branches[0];

  let reply = '';
  if (q.includes('pastor') || q.includes('taco') || q.includes('cochinita')) {
    reply = 'Para **tacos al pastor, carne adobada o cochinita pibil**, te recomiendo nuestra **Aguja Norteña / Espaldilla** ($142/kg) pedida en bistec delgado, o nuestra **Cecina Enchilada artesanal** ($185/kg) lista para el comal.';
  } else if (q.includes('pozole')) {
    reply = 'Para un **pozole tradicional con mucho sabor**, combina **Cabeza/Cachete pozolero** ($105/kg) con **Pierna de Cerdo en trozos** ($136/kg). Calcula unos 250g a 300g crudos por persona.';
  } else if (q.includes('asar') || q.includes('parrilla') || q.includes('carbon') || q.includes('carbón')) {
    reply = 'Para el **asador o carbón** te sugiero: **Costilla Cargada en tira entera** ($148/kg), **Chuleta corte grueso** ($144/kg), **Panceta para chicharrón** ($162/kg) y **Chorizo Oaxaqueño** ($168/kg).';
  } else if (q.includes('precio') || q.includes('cuanto') || q.includes('cuánto') || q.includes('stock') || q.includes('tienen')) {
    const list = available.slice(0, 5).map((p) => `• **${p.name}**: $${p.pricePerKg}/kg (${p.stockKg} kg disponibles)`).join('\n');
    reply = `Actualmente tenemos cortes frescos disponibles:\n${list}\n\nPuedes pedir por **gramos, kilos o piezas** directo aquí en la tienda.`;
  } else if (q.includes('ubicacion') || q.includes('ubicación') || q.includes('donde') || q.includes('dónde') || q.includes('sucursal') || q.includes('horario')) {
    reply = `Nuestra **Matriz** está en **${matriz?.address || 'Oaxaca de Juárez'}** (${db.settings.schedule}). También contamos con ${(db.branches || []).length} punto(s) en el mapa interactivo de abajo y envíos a domicilio.`;
  } else if (q.includes('pago') || q.includes('deposito') || q.includes('depósito') || q.includes('mercado pago') || q.includes('transferencia')) {
    const banks = (db.bankAccounts || []).filter((b) => b.active).map((b) => b.bankName).join(', ');
    reply = `Aceptamos **Mercado Pago**, **Transferencia SPEI / Depósito** (${banks || 'BBVA'}) y confirmación inmediata al WhatsApp **${db.settings.whatsappDisplay}**.`;
  } else {
    reply = `¡Bienvenido a **${db.settings.shopName}**! Soy **Don Carmelo**, tu maestro carnicero virtual. Pregúntame qué corte usar para tus recetas (pastor, asado, pozole, guisados), precios del día, horarios o escríbenos directo al WhatsApp **${db.settings.whatsappDisplay}**.`;
  }

  res.json({ ok: true, reply });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`🥩 Carnicería Carmelita ejecutándose en http://localhost:${PORT}`);
    console.log(`🔐 Panel de Administración disponible en http://localhost:${PORT}/admin`);
  });
}

module.exports = app;

