// Herramientas para agentes de IA dentro del navegador (WebMCP).
// Solo se registran si el navegador ofrece navigator.modelContext; si no, no hace nada.
// Se carga en <head> para registrar las herramientas lo antes posible.
(function () {

  const WHATSAPP = '529512047116';
  const text = (data) => ({ content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] });
  const money = (n) => `$${Number(n || 0).toFixed(2)} MXN`;

  async function catalog() {
    const res = await fetch('/api/bootstrap', { headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error('No se pudo leer el catálogo');
    return res.json();
  }

  function priceText(p) {
    if (p.saleUnit === 'pieza' && Number(p.pricePerPiece) > 0) return `${money(p.pricePerPiece)} por ${p.pieceLabel || 'pieza'}`;
    return `${money(p.pricePerKg)} por kg`;
  }

  const tools = [
    {
      name: 'buscar_cortes',
      description: 'Busca cortes y productos de Carnicería Carmelita por texto o categoría y devuelve precio y disponibilidad.',
      inputSchema: {
        type: 'object',
        properties: {
          texto: { type: 'string', description: 'Palabra a buscar, por ejemplo "costilla" o "carnitas".' },
          categoria: { type: 'string', description: 'Categoría exacta, por ejemplo "Carnitas".' }
        }
      },
      annotations: { readOnlyHint: true },
      async execute({ texto = '', categoria = '' } = {}) {
        const data = await catalog();
        const q = String(texto).toLowerCase();
        const c = String(categoria).toLowerCase();
        const list = (data.products || [])
          .filter((p) => !c || String(p.category || '').toLowerCase() === c)
          .filter((p) => !q || `${p.name} ${p.category} ${p.shortDesc || ''}`.toLowerCase().includes(q))
          .map((p) => ({
            nombre: p.name,
            categoria: p.category,
            precio: priceText(p),
            disponibilidad: p.stockStatus === 'out' ? 'Agotado hoy' : p.stockStatus === 'low' ? 'Pocos kilos' : 'Disponible'
          }));
        return text(list);
      }
    },
    {
      name: 'ver_sucursales',
      description: 'Lista la matriz y las sucursales con dirección, horario y teléfono.',
      inputSchema: { type: 'object', properties: {} },
      annotations: { readOnlyHint: true },
      async execute() {
        const data = await catalog();
        return text((data.branches || []).filter((b) => b.active !== false)
          .map(({ name, address, schedule, phone }) => ({ name, address, schedule, phone })));
      }
    },
    {
      name: 'contactar_whatsapp',
      description: 'Devuelve el enlace de WhatsApp de la carnicería con un mensaje opcional ya escrito, para que la persona lo envíe.',
      inputSchema: {
        type: 'object',
        properties: { mensaje: { type: 'string', description: 'Texto del mensaje, por ejemplo un pedido.' } }
      },
      annotations: { readOnlyHint: true },
      async execute({ mensaje = '' } = {}) {
        const url = `https://wa.me/${WHATSAPP}${mensaje ? `?text=${encodeURIComponent(mensaje)}` : ''}`;
        return text({ telefono: '+52 951 204 7116', enlace: url });
      }
    }
  ];

  let done = false;
  function register() {
    if (done) return true;
    const mc = navigator.modelContext;
    if (!mc) return false;
    try {
      if (typeof mc.registerTool === 'function') {
        tools.forEach((tool) => {
          try { mc.registerTool(tool); } catch (err) { console.warn('WebMCP:', tool.name, err); }
        });
      } else if (typeof mc.provideContext === 'function') {
        mc.provideContext({ tools });
      } else {
        return false;
      }
      done = true;
      window.__carmelitaWebMCP = tools.map((t) => t.name);
      return true;
    } catch (err) {
      console.warn('WebMCP: registro fallido', err);
      return false;
    }
  }

  // Al cargar el script; si el navegador agrega navigator.modelContext un poco después, se reintenta.
  if (!register()) {
    document.addEventListener('DOMContentLoaded', register, { once: true });
    window.addEventListener('load', register, { once: true });
    let tries = 0;
    const timer = setInterval(() => { if (register() || ++tries > 20) clearInterval(timer); }, 250);
  }
})();
