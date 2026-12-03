// Recursos para agentes de IA y buscadores: robots.txt, sitemap.xml, llms.txt,
// versión Markdown de la página, encabezado Link, tarjeta MCP y un servidor MCP
// mínimo (JSON-RPC sobre HTTP). Solo usa Node y Express, sin dependencias nuevas.
// Nunca expone kilos de inventario, costos, especias ni datos del panel.

const SITE_URL = (process.env.SITE_URL || 'https://carniceriacarmelita.quionda.xyz').replace(/\/$/, '');
const MCP_PROTOCOL = '2025-06-18';
const SERVER_VERSION = '1.0.0';
const PAGES = ['/', '/nosotros', '/contacto', '/terminos'];

const money = (n) => `$${Number(n || 0).toFixed(2)} MXN`;

function mountAgentRoutes(app, { loadDB, publicProduct }) {
  const settingsOf = (db) => db.settings || {};
  const productsOf = (db) => (db.products || []).map(publicProduct);
  const branchesOf = (db) => (db.branches || []).filter((b) => b.active !== false)
    .map(({ name, type, address, phone, schedule, lat, lng, deliveryRadiusKm }) => ({ name, type, address, phone, schedule, lat, lng, deliveryRadiusKm }));

  function priceText(p) {
    if (p.saleUnit === 'pieza' && Number(p.pricePerPiece) > 0) return `${money(p.pricePerPiece)} por ${p.pieceLabel || 'pieza'}`;
    const extra = Number(p.pricePerPiece) > 0 ? ` · ${money(p.pricePerPiece)} por ${p.pieceLabel || 'pieza'}` : '';
    return `${money(p.pricePerKg)} por kg${extra}`;
  }
  function availability(p) {
    return p.stockStatus === 'out' ? 'Agotado hoy' : p.stockStatus === 'low' ? 'Pocos kilos' : 'Disponible';
  }

  function homeMarkdown() {
    const db = loadDB();
    const s = settingsOf(db);
    const lines = [
      `# ${s.shopName || 'Carnicería Carmelita'}`,
      '',
      `> ${s.slogan || ''}`.trim(),
      '',
      'Carnicería familiar en Oaxaca de Juárez, México. Cortes frescos de cerdo, carnitas y especialidades oaxaqueñas (cecina, chorizo, adobados) por gramos (desde 10 g, de 5 en 5), kilos o piezas. Entrega a domicilio o apartado en sucursal.',
      '',
      '## Contacto',
      '',
      `- WhatsApp y teléfono: ${s.whatsappDisplay || '+52 951 204 7116'} (https://wa.me/${s.whatsapp || '529512047116'})`,
      `- Horario: ${s.schedule || ''}`,
      `- Envío: ${money(s.deliveryFee)}; gratis desde ${money(s.freeDeliveryMin)}`,
      '- Pagos: Mercado Pago, depósito o transferencia bancaria y efectivo',
      '',
      '## Sucursales',
      '',
      ...branchesOf(db).map((b) => `- **${b.name}**: ${String(b.address).replace(/\.$/, "")}. ${b.schedule}. Tel. ${b.phone}`),
      '',
      '## Catálogo y precios',
      '',
      '| Producto | Categoría | Precio | Disponibilidad |',
      '| --- | --- | --- | --- |',
      ...productsOf(db).map((p) => `| ${p.name} | ${p.category || ''} | ${priceText(p)} | ${availability(p)} |`),
      '',
      '## Páginas',
      '',
      `- [Inicio y pedidos](${SITE_URL}/)`,
      `- [Nosotros](${SITE_URL}/nosotros)`,
      `- [Contacto](${SITE_URL}/contacto)`,
      `- [Términos y condiciones](${SITE_URL}/terminos)`,
      `- [Resumen para modelos de lenguaje](${SITE_URL}/llms.txt)`,
      `- [Servidor MCP](${SITE_URL}/mcp) · [tarjeta](${SITE_URL}/.well-known/mcp/server-card.json)`,
      ''
    ];
    return lines.join('\n');
  }

  function llmsTxt() {
    const s = settingsOf(loadDB());
    return [
      `# ${s.shopName || 'Carnicería Carmelita'}`,
      '',
      '> Carnicería familiar en Oaxaca de Juárez, México. Vende cortes frescos de cerdo, carnitas y especialidades oaxaqueñas por gramos, kilos o piezas, con entrega a domicilio o apartado en sucursal. Pedidos en línea y por WhatsApp.',
      '',
      `Teléfono y WhatsApp: ${s.whatsappDisplay || '+52 951 204 7116'}. Horario: ${s.schedule || ''}.`,
      '',
      '## Páginas',
      '',
      `- [Catálogo y precios en Markdown](${SITE_URL}/index.md): productos, precios, disponibilidad y sucursales`,
      `- [Inicio](${SITE_URL}/): tienda en línea, recetas, calculadora y mapa`,
      `- [Nosotros](${SITE_URL}/nosotros): historia del negocio`,
      `- [Contacto](${SITE_URL}/contacto): teléfono, WhatsApp, horario y sucursales`,
      `- [Términos y condiciones](${SITE_URL}/terminos): pedidos, pagos, entregas y privacidad`,
      '',
      '## Para agentes',
      '',
      `- [Servidor MCP](${SITE_URL}/mcp): herramientas buscar_cortes, info_negocio y sucursales (JSON-RPC por HTTP POST)`,
      `- [Tarjeta del servidor MCP](${SITE_URL}/.well-known/mcp/server-card.json)`,
      `- [API pública de catálogo](${SITE_URL}/api/bootstrap): JSON con productos, recetas y sucursales`,
      ''
    ].join('\n');
  }

  // ---- Alias en inglés para páginas legales y de contacto (los agentes las buscan así) ----
  const path = require('path');
  const pageFile = (name) => path.join(__dirname, 'public', `${name}.html`);
  app.get(['/about', '/about-us'], (req, res) => res.sendFile(pageFile('nosotros')));
  app.get('/contact', (req, res) => res.sendFile(pageFile('contacto')));
  app.get(['/terms', '/legal', '/privacy'], (req, res) => res.sendFile(pageFile('terminos')));
  app.get('/favicon.ico', (req, res) => res.type('image/svg+xml').sendFile(path.join(__dirname, 'public', 'favicon.svg')));

  // ---- robots.txt, sitemap.xml, llms.txt ----
  app.get('/robots.txt', (req, res) => {
    res.type('text/plain').send([
      'User-agent: *',
      'Content-Signal: search=yes, ai-input=yes, ai-train=no',
      'Allow: /',
      'Disallow: /admin',
      'Disallow: /api/admin/',
      '',
      `Sitemap: ${SITE_URL}/sitemap.xml`,
      ''
    ].join('\n'));
  });

  app.get('/sitemap.xml', (req, res) => {
    const today = new Date().toISOString().slice(0, 10);
    const urls = [...PAGES, '/llms.txt', '/index.md'].map((p) => `  <url><loc>${SITE_URL}${p}</loc><lastmod>${today}</lastmod></url>`).join('\n');
    res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);
  });

  app.get('/llms.txt', (req, res) => res.type('text/plain; charset=utf-8').send(llmsTxt()));
  app.get('/index.md', (req, res) => res.type('text/markdown; charset=utf-8').send(homeMarkdown()));

  // ---- Inicio: Link header + Markdown cuando el agente lo pide ----
  app.get(['/', '/index.html'], (req, res, next) => {
    res.set('Link', [
      `<${SITE_URL}/llms.txt>; rel="describedby"; type="text/plain"`,
      `<${SITE_URL}/index.md>; rel="alternate"; type="text/markdown"`,
      `<${SITE_URL}/sitemap.xml>; rel="sitemap"; type="application/xml"`,
      `<${SITE_URL}/.well-known/mcp/server-card.json>; rel="mcp-server-card"; type="application/json"`
    ].join(', '));
    res.vary('Accept');
    const accept = String(req.headers.accept || '');
    if (/text\/markdown/i.test(accept) && !/text\/html/i.test(accept.split(',')[0])) {
      return res.type('text/markdown; charset=utf-8').send(homeMarkdown());
    }
    next();
  });

  // ---- Herramientas MCP (solo lectura, datos públicos) ----
  const TOOLS = [
    {
      name: 'buscar_cortes',
      title: 'Buscar cortes y precios',
      description: 'Busca productos de Carnicería Carmelita por texto o categoría y devuelve nombre, categoría, precio por kg o por pieza y disponibilidad (Disponible, Pocos kilos o Agotado hoy).',
      inputSchema: {
        type: 'object',
        properties: {
          texto: { type: 'string', description: 'Palabra a buscar, por ejemplo "costilla" o "carnitas".' },
          categoria: { type: 'string', description: 'Categoría exacta, por ejemplo "Carnitas" o "Cerdo Fresco".' }
        }
      },
      annotations: { readOnlyHint: true }
    },
    {
      name: 'info_negocio',
      title: 'Información del negocio',
      description: 'Devuelve nombre, teléfono y WhatsApp, horario, costo de envío, formas de pago y enlaces de la carnicería.',
      inputSchema: { type: 'object', properties: {} },
      annotations: { readOnlyHint: true }
    },
    {
      name: 'sucursales',
      title: 'Sucursales',
      description: 'Lista la matriz y las sucursales con dirección, horario, teléfono, coordenadas y radio de entrega.',
      inputSchema: { type: 'object', properties: {} },
      annotations: { readOnlyHint: true }
    }
  ];

  function runTool(name, args = {}) {
    const db = loadDB();
    const s = settingsOf(db);
    if (name === 'buscar_cortes') {
      const q = String(args.texto || '').trim().toLowerCase();
      const cat = String(args.categoria || '').trim().toLowerCase();
      return productsOf(db)
        .filter((p) => (!cat || String(p.category || '').toLowerCase() === cat))
        .filter((p) => (!q || `${p.name} ${p.category} ${p.shortDesc || ''}`.toLowerCase().includes(q)))
        .map((p) => ({ nombre: p.name, categoria: p.category, precio: priceText(p), disponibilidad: availability(p), descripcion: p.shortDesc || '' }));
    }
    if (name === 'info_negocio') {
      return {
        nombre: s.shopName, lema: s.slogan, telefono: s.whatsappDisplay, whatsapp: `https://wa.me/${s.whatsapp}`,
        horario: s.schedule, costoEnvioMXN: s.deliveryFee, envioGratisDesdeMXN: s.freeDeliveryMin,
        pagos: ['Mercado Pago', 'Depósito o transferencia', 'Efectivo'], sitio: SITE_URL,
        paginas: { nosotros: `${SITE_URL}/nosotros`, contacto: `${SITE_URL}/contacto`, terminos: `${SITE_URL}/terminos` }
      };
    }
    if (name === 'sucursales') return branchesOf(db);
    return null;
  }

  app.get('/.well-known/mcp/server-card.json', (req, res) => {
    res.json({
      $schema: 'https://static.modelcontextprotocol.io/schemas/mcp-server-card/v1.json',
      version: '1.0',
      protocolVersion: MCP_PROTOCOL,
      serverInfo: { name: 'carniceria-carmelita', title: 'Carnicería Carmelita', version: SERVER_VERSION },
      description: 'Catálogo, precios, disponibilidad y sucursales de Carnicería Carmelita (Oaxaca, México). Solo lectura.',
      websiteUrl: SITE_URL,
      transport: { type: 'streamable-http', endpoint: `${SITE_URL}/mcp` },
      endpoints: { streamableHttp: `${SITE_URL}/mcp` },
      capabilities: { tools: { listChanged: false } },
      authentication: { required: false },
      tools: TOOLS.map(({ name, title, description }) => ({ name, title, description }))
    });
  });

  // ---- Servidor MCP mínimo (JSON-RPC 2.0 por HTTP POST, sin sesiones) ----
  function rpc(msg) {
    const { id, method, params = {} } = msg || {};
    const ok = (result) => ({ jsonrpc: '2.0', id, result });
    const fail = (code, message) => ({ jsonrpc: '2.0', id: id ?? null, error: { code, message } });
    if (!msg || msg.jsonrpc !== '2.0' || typeof method !== 'string') return fail(-32600, 'Invalid Request');
    if (id === undefined) return null; // notificación (p. ej. notifications/initialized)
    switch (method) {
      case 'initialize':
        return ok({
          protocolVersion: params.protocolVersion || MCP_PROTOCOL,
          capabilities: { tools: { listChanged: false } },
          serverInfo: { name: 'carniceria-carmelita', title: 'Carnicería Carmelita', version: SERVER_VERSION },
          instructions: 'Herramientas de solo lectura para consultar cortes, precios, disponibilidad y sucursales. Para pedir, usa el sitio o WhatsApp.'
        });
      case 'ping':
        return ok({});
      case 'tools/list':
        return ok({ tools: TOOLS });
      case 'tools/call': {
        const data = runTool(params.name, params.arguments || {});
        if (data === null) return fail(-32602, `Herramienta desconocida: ${params.name}`);
        return ok({ content: [{ type: 'text', text: JSON.stringify(data, null, 2) }], structuredContent: Array.isArray(data) ? { resultados: data } : data, isError: false });
      }
      default:
        return fail(-32601, `Método no soportado: ${method}`);
    }
  }

  app.post('/mcp', (req, res) => {
    const body = req.body;
    if (Array.isArray(body)) {
      const out = body.map(rpc).filter(Boolean);
      return out.length ? res.json(out) : res.status(202).end();
    }
    const out = rpc(body);
    return out ? res.json(out) : res.status(202).end();
  });
  app.get('/mcp', (req, res) => {
    res.set('Allow', 'POST').status(405).json({ error: 'Usa POST con JSON-RPC 2.0. Tarjeta: /.well-known/mcp/server-card.json' });
  });
}

module.exports = { mountAgentRoutes, SITE_URL };
