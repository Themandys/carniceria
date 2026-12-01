/**
 * StoreService — Capa unificada de datos y API para Carnicería Carmelita.
 * Conecta automáticamente con el servidor Node.js/Express (/api/*) cuando está disponible,
 * y ofrece respaldo transparente en localStorage si se aloja en un servidor estático (ej. GitHub Pages).
 */
(function (window) {
  const LS_KEY = 'carmelita_db_v1';
  const TOKEN_KEY = 'carmelita_admin_token';

  const DEFAULT_SEED = {
    settings: {
      shopName: 'Carnicería Carmelita',
      slogan: 'Tradición, frescura y cortes selectos todos los días',
      heroBadge: 'Calidad Artesanal Garantizada · Cortes Frescos del Día',
      heroTitle: 'La excelencia en cortes frescos directo a tu mesa',
      heroSubtitle: 'Selecciona tus piezas por gramos, kilos o unidad. Apartamos tu pedido en sucursal o lo llevamos hasta la puerta de tu hogar con frescura garantizada.',
      whatsapp: '529512047116',
      whatsappDisplay: '+52 951 204 7116',
      schedule: 'Lunes a Domingo de 6:30 AM a 6:00 PM',
      deliveryFee: 35,
      freeDeliveryMin: 450,
      enableHomeDelivery: true,
      enablePickup: true,
      enableCashOnDelivery: true,
      accentColor: '#d9383a',
      mercadoPago: {
        enabled: true,
        sandboxMode: true,
        publicKey: '',
        accessToken: '',
        statementDescriptor: 'CARNICERIA CARMELITA'
      },
      adminAuth: {
        username: 'admin',
        passwordHash: 'carmelita2026'
      }
    },
    bankAccounts: [
      {
        id: 'bank-1',
        bankName: 'BBVA México',
        holderName: 'Carnicería Carmelita (Titular Familiar)',
        clabe: '012610001984562318',
        cardNumber: '4152 3138 7721 9045',
        accountNumber: '0198456231',
        instructions: 'Envía foto o captura de tu comprobante al WhatsApp +52 951 204 7116 indicando tu número de folio para liberar tu pedido al instante.',
        active: true,
        isPrimary: true
      },
      {
        id: 'bank-2',
        bankName: 'Banco Azteca / Depósito OXXO',
        holderName: 'Carnicería Carmelita',
        clabe: '127610013498765432',
        cardNumber: '4766 8401 2290 1184',
        accountNumber: '1349876543',
        instructions: 'Puedes depositar en ventanilla o tienda OXXO con el número de tarjeta. Conserva tu ticket.',
        active: true,
        isPrimary: false
      }
    ],
    branches: [
      {
        id: 'branch-matriz',
        name: 'Carnicería Carmelita — Matriz',
        type: 'matriz',
        address: 'Centro / Mercado Tradicional, Oaxaca de Juárez, Oax.',
        phone: '+52 951 204 7116',
        schedule: 'Lun - Dom: 6:30 AM - 6:00 PM',
        lat: 17.0581,
        lng: -96.7266,
        deliveryRadiusKm: 8,
        active: true,
        notes: 'Matriz principal con surtido completo en canal, cortes especiales, adobados y envíos a domicilio.'
      },
      {
        id: 'branch-suc1',
        name: 'Sucursal Reforma / Norte',
        type: 'sucursal',
        address: 'Col. Reforma, Oaxaca de Juárez, Oax.',
        phone: '+52 951 204 7116',
        schedule: 'Lun - Sáb: 7:00 AM - 5:30 PM',
        lat: 17.0772,
        lng: -96.7128,
        deliveryRadiusKm: 5,
        active: true,
        notes: 'Punto rápido para recoger apartados, cortes empacados y especialidades del día.'
      }
    ],
    products: [
      {
        id: 'prod-lomo',
        name: 'Lomo de Cerdo Limpio',
        category: 'Cerdo Fresco',
        anatomyZone: 'lomo',
        pricePerKg: 158,
        avgPieceWeightKg: 0.25,
        pieceLabel: 'medallón (~250g)',
        stockKg: 18.5,
        minStockKg: 12,
        costPerKg: 112,
        image: 'assets/img/cortes-cerdo.jpg',
        badge: 'Favorito Familiar',
        shortDesc: 'Corte magro, suave y jugoso sin hueso. Ideal para hornear, medallones, milanesas o en adobo.',
        howToAsk: 'Pídelo en caña entera para hornear, en medallones gruesos de 2 cm, en bistec para empanizar o abierto en sábana para rellenar.',
        cutOptions: ['En medallones gruesos', 'Caña entera para horno', 'Bistec delgado / milanesa', 'Abierto para rellenar', 'En fajitas'],
        spicesUsed: [{ spiceId: 'sp-ajo', gramsPerKg: 12 }, { spiceId: 'sp-pimienta', gramsPerKg: 5 }, { spiceId: 'sp-sal', gramsPerKg: 15 }],
        active: true
      },
      {
        id: 'prod-costilla',
        name: 'Costilla Cargada de Cerdo',
        category: 'Cerdo Fresco',
        anatomyZone: 'costillar',
        pricePerKg: 148,
        avgPieceWeightKg: 0.85,
        pieceLabel: 'tira mediana (~850g)',
        stockKg: 7.5,
        minStockKg: 15,
        costPerKg: 104,
        image: 'assets/img/costillas-especias.jpg',
        badge: 'Alta Demanda',
        shortDesc: 'Costilla con abundante carne y marmoleo perfecto para salsa verde, chile morita, asador o BBQ.',
        howToAsk: 'Pídela cortada en trozos cortos de 3 a 4 cm para guisado/salsa, o en tira entera si vas a asarla al carbón o al horno.',
        cutOptions: ['En trozos para guisado (4 cm)', 'Tira entera para asar / BBQ', 'Costilla individual separada'],
        spicesUsed: [{ spiceId: 'sp-guajillo', gramsPerKg: 22 }, { spiceId: 'sp-ajo', gramsPerKg: 14 }, { spiceId: 'sp-comino', gramsPerKg: 4 }, { spiceId: 'sp-sal', gramsPerKg: 16 }],
        active: true
      },
      {
        id: 'prod-chuleta',
        name: 'Chuleta Natural de Lomo',
        category: 'Cerdo Fresco',
        anatomyZone: 'lomo',
        pricePerKg: 144,
        avgPieceWeightKg: 0.18,
        pieceLabel: 'chuleta (~180g)',
        stockKg: 14.0,
        minStockKg: 10,
        costPerKg: 98,
        image: 'assets/img/cortes-cerdo.jpg',
        badge: 'Lista en 10 min',
        shortDesc: 'Chuletas frescas con hueso que conserva toda la jugosidad al sartén, plancha o parrilla.',
        howToAsk: 'Pídela de corte delgado para freír rápido o de corte grueso (pork chop de 1 pulgada) para asador.',
        cutOptions: ['Corte estándar para sartén', 'Corte grueso para parrilla', 'Chuleta mariposa'],
        spicesUsed: [{ spiceId: 'sp-pimienta', gramsPerKg: 6 }, { spiceId: 'sp-ajo', gramsPerKg: 10 }, { spiceId: 'sp-sal', gramsPerKg: 14 }],
        active: true
      },
      {
        id: 'prod-pierna',
        name: 'Pierna de Cerdo Selecta',
        category: 'Cerdo Fresco',
        anatomyZone: 'pierna',
        pricePerKg: 136,
        avgPieceWeightKg: 0.16,
        pieceLabel: 'bistec/milanesa (~160g)',
        stockKg: 6.0,
        minStockKg: 16,
        costPerKg: 94,
        image: 'assets/img/hero-butcher.jpg',
        badge: 'Multiusos',
        shortDesc: 'Rendidora y baja en grasa. Excelente para bistec, milanesa, trocitos para guisado, pozole o pierna al horno.',
        howToAsk: 'Pídela en bistec aplanado para milanesa, en cubos medianos para guisado, molida o en trozo grande para deshebrar/hornear.',
        cutOptions: ['Bistec / Milanesa aplanada', 'Trozos para guisado', 'Molida de pierna', 'Trozo entero para hornear/deshebrar'],
        spicesUsed: [{ spiceId: 'sp-ajo', gramsPerKg: 10 }, { spiceId: 'sp-laurel', gramsPerKg: 3 }, { spiceId: 'sp-sal', gramsPerKg: 15 }],
        active: true
      },
      {
        id: 'prod-aguja',
        name: 'Aguja Norteña / Espaldilla de Cerdo',
        category: 'Cerdo Fresco',
        anatomyZone: 'espaldilla',
        pricePerKg: 142,
        avgPieceWeightKg: 0.22,
        pieceLabel: 'bistec parrillero (~220g)',
        stockKg: 11.5,
        minStockKg: 12,
        costPerKg: 97,
        image: 'assets/img/hero-butcher.jpg',
        badge: 'Rey del Pastor y Asado',
        shortDesc: 'Veteado ideal que nunca queda seco. La pieza número uno para tacos al pastor, cochinita pibil y carnitas.',
        howToAsk: 'Pídela en bistec delgado para tacos al pastor/adobada, en trozos grandes para cochinita/carnitas o corte grueso para asar.',
        cutOptions: ['Bistec delgado para pastor/tacos', 'Trozos grandes para cochinita/carnitas', 'Corte grueso para carbón'],
        spicesUsed: [{ spiceId: 'sp-achiote', gramsPerKg: 28 }, { spiceId: 'sp-guajillo', gramsPerKg: 18 }, { spiceId: 'sp-ajo', gramsPerKg: 12 }],
        active: true
      },
      {
        id: 'prod-panceta',
        name: 'Panceta / Pork Belly Fresco',
        category: 'Cerdo Fresco',
        anatomyZone: 'panceta',
        pricePerKg: 162,
        avgPieceWeightKg: 0.5,
        pieceLabel: 'tira (~500g)',
        stockKg: 5.2,
        minStockKg: 9,
        costPerKg: 115,
        image: 'assets/img/especialidades-oaxaca.jpg',
        badge: 'Chicharrón Crujiente',
        shortDesc: 'Capas perfectas de carne y grasita con piel para chicharrón norteño en freidora de aire, cazo o parrilla.',
        howToAsk: 'Pídela con piel cuadriculada en tiras de 3 cm para chicharrón carnudo o en rebanadas tipo tocino grueso.',
        cutOptions: ['Tiras con piel cuadriculada (chicharrón)', 'Bloque entero con piel', 'Rebanadas gruesas tipo tocino'],
        spicesUsed: [{ spiceId: 'sp-sal', gramsPerKg: 22 }, { spiceId: 'sp-pimienta', gramsPerKg: 5 }, { spiceId: 'sp-ajo', gramsPerKg: 8 }],
        active: true
      },
      {
        id: 'prod-chamorro',
        name: 'Chamorro y Manitas de Cerdo',
        category: 'Cerdo Fresco',
        anatomyZone: 'chamorro',
        pricePerKg: 118,
        avgPieceWeightKg: 0.95,
        pieceLabel: 'chamorro entero (~950g)',
        stockKg: 9.5,
        minStockKg: 8,
        costPerKg: 78,
        image: 'assets/img/costillas-especias.jpg',
        badge: 'Tradición',
        shortDesc: 'Chamorros carnosos ideales para adobo al horno, pibil o carnitas melosas con colágeno natural.',
        howToAsk: 'Pídelo por pieza entera con corte transversal al centro para que penetre el adobo, o manitas partidas a la mitad.',
        cutOptions: ['Chamorro entero rayado para adobo', 'Chamorro en rodajas tipo ossobuco', 'Manitas limpias partidas a la mitad'],
        spicesUsed: [{ spiceId: 'sp-guajillo', gramsPerKg: 25 }, { spiceId: 'sp-laurel', gramsPerKg: 5 }, { spiceId: 'sp-comino', gramsPerKg: 5 }],
        active: true
      },
      {
        id: 'prod-cabeza',
        name: 'Cabeza / Cachete y Maciza Pozolera',
        category: 'Cerdo Fresco',
        anatomyZone: 'cabeza',
        pricePerKg: 105,
        avgPieceWeightKg: 0.5,
        pieceLabel: 'porción (~500g)',
        stockKg: 8.0,
        minStockKg: 7,
        costPerKg: 68,
        image: 'assets/img/hero-butcher.jpg',
        badge: 'Especial Pozole',
        shortDesc: 'El secreto del auténtico pozole y tacos de cabeza/cachete suaves y llenos de sabor.',
        howToAsk: 'Pide surtido pozolero limpio (cachete, trompa y oreja) combinado con pierna o espinazo.',
        cutOptions: ['Porción pozolera limpia', 'Solo cachete limpio', 'Picada para taco al vapor'],
        spicesUsed: [{ spiceId: 'sp-laurel', gramsPerKg: 6 }, { spiceId: 'sp-ajo', gramsPerKg: 16 }, { spiceId: 'sp-oregano', gramsPerKg: 8 }],
        active: true
      },
      {
        id: 'prod-cecina',
        name: 'Cecina Enchilada de Cerdo Carmelita',
        category: 'Especialidades y Adobados',
        anatomyZone: 'pierna',
        pricePerKg: 185,
        avgPieceWeightKg: 0.2,
        pieceLabel: 'tira doble (~200g)',
        stockKg: 4.5,
        minStockKg: 12,
        costPerKg: 126,
        image: 'assets/img/especialidades-oaxaca.jpg',
        badge: 'Receta de la Casa',
        shortDesc: 'Cecina delgada marinada artesanalmente con chile guajillo, ajo criollo y especias de la casa.',
        howToAsk: 'Lista para asar al comal o carbón; pídela en tiras por peso o empacada para viaje.',
        cutOptions: ['Tiras listas para comal/carbón', 'Cortada en fajitas para tacos', 'Empacada especial para llevar'],
        spicesUsed: [{ spiceId: 'sp-guajillo', gramsPerKg: 45 }, { spiceId: 'sp-ajo', gramsPerKg: 20 }, { spiceId: 'sp-comino', gramsPerKg: 6 }, { spiceId: 'sp-sal', gramsPerKg: 18 }],
        active: true
      },
      {
        id: 'prod-chorizo',
        name: 'Chorizo Oaxaqueño Artesanal',
        category: 'Especialidades y Adobados',
        anatomyZone: 'papada',
        pricePerKg: 168,
        avgPieceWeightKg: 0.12,
        pieceLabel: 'bolita/tramo (~120g)',
        stockKg: 3.8,
        minStockKg: 10,
        costPerKg: 110,
        image: 'assets/img/especialidades-oaxaca.jpg',
        badge: 'Artesanal 100%',
        shortDesc: 'Elaborado en casa con carne selecta de cerdo, papada, vinagre suave, chiles secos y especias recién molidas.',
        howToAsk: 'Pídelo por bolitas, por medio kilo o kilo completo para asar, con huevo o enfrijoladas.',
        cutOptions: ['En bolitas tradicionales', 'Suelto sin tripa para guisar', 'Oreado para asador'],
        spicesUsed: [{ spiceId: 'sp-guajillo', gramsPerKg: 50 }, { spiceId: 'sp-ajo', gramsPerKg: 18 }, { spiceId: 'sp-comino', gramsPerKg: 8 }, { spiceId: 'sp-oregano', gramsPerKg: 10 }],
        active: true
      }
    ],
    spices: [
      { id: 'sp-guajillo', name: 'Chile Guajillo y Ancho Selecto', unit: 'kg', stock: 1.4, minStock: 4.0, costPerUnit: 165, usageNote: 'Base para cecina enchilada, chorizo artesanal y adobos' },
      { id: 'sp-ajo', name: 'Ajo Criollo Pelado / Granulado', unit: 'kg', stock: 1.8, minStock: 3.5, costPerUnit: 120, usageNote: 'Indispensable en marinados, chorizo, cecina y carnitas' },
      { id: 'sp-sal', name: 'Sal de Grano Artesanal', unit: 'kg', stock: 8.5, minStock: 6.0, costPerUnit: 24, usageNote: 'Salazón de chicharrón, cecina y cortes parrilleros' },
      { id: 'sp-achiote', name: 'Pasta de Achiote Puro', unit: 'kg', stock: 0.9, minStock: 2.5, costPerUnit: 145, usageNote: 'Preparación de carne al pastor y cochinita pibil' },
      { id: 'sp-pimienta', name: 'Pimienta Negra y Gorda Entera', unit: 'kg', stock: 0.6, minStock: 1.5, costPerUnit: 240, usageNote: 'Sazonador de chuletas, lomo y embutidos' },
      { id: 'sp-comino', name: 'Comino Entero Molido en Casa', unit: 'kg', stock: 0.7, minStock: 1.2, costPerUnit: 190, usageNote: 'Toque tradicional para adobos, costilla y chorizo' },
      { id: 'sp-oregano', name: 'Orégano Oaxaqueño Aromático', unit: 'kg', stock: 1.3, minStock: 1.0, costPerUnit: 130, usageNote: 'Pozole, chorizo y marinados cítricos' },
      { id: 'sp-laurel', name: 'Hojas de Laurel y Tomillo', unit: 'kg', stock: 0.8, minStock: 0.8, costPerUnit: 150, usageNote: 'Hierbas de olor para carnitas, pierna y chamorro' }
    ],
    recipes: [
      {
        id: 'rec-1',
        title: 'Costillitas de Cerdo en Salsa de Chile Morita',
        prepTime: '45 min',
        servings: '5 personas',
        difficulty: 'Fácil',
        productId: 'prod-costilla',
        recommendedKg: 1.5,
        howToOrderTip: 'Pide 1.5 kg de Costilla Cargada cortada en trozos pequeños de 4 cm con poco exceso de grasa.',
        spicesSummary: 'Chile morita/guajillo, 3 dientes de ajo, pizca de comino, tomate verde y sal de grano.',
        steps: [
          'Cuece los trozos de costilla en agua apenas cubriéndolos con ajo, cebolla y sal de grano hasta evaporar y dorar en su propia grasita.',
          'Asa tomates verdes, chile morita, guajillo y ajo; licúa con una pizca de comino recién molido.',
          'Vierte la salsa sobre la costilla dorada y deja hervir 12 minutos a fuego bajo.'
        ]
      },
      {
        id: 'rec-2',
        title: 'Tacos al Pastor Caseros / Carne Adobada',
        prepTime: '35 min + marinado',
        servings: '6 personas',
        difficulty: 'Media',
        productId: 'prod-aguja',
        recommendedKg: 1.5,
        howToOrderTip: 'Pide 1.5 kg de Aguja de Cerdo (Espaldilla) rebanada en bisteces delgados tipo taquero.',
        spicesSummary: 'Pasta de achiote, chile guajillo, jugo de naranja/piña, ajo, comino y orégano.',
        steps: [
          'Licúa guajillo hidratado con pasta de achiote, ajo, jugo de piña, vinagre suave, orégano y sal.',
          'Unta cada bistec de aguja con el adobo y deja reposar al menos 1 hora.',
          'Asa a fuego alto en sartén o carbón con trocitos de piña y cebolla.'
        ]
      },
      {
        id: 'rec-3',
        title: 'Chicharrón Norteño Crujiente de Panceta',
        prepTime: '50 min',
        servings: '4 personas',
        difficulty: 'Fácil',
        productId: 'prod-panceta',
        recommendedKg: 1.2,
        howToOrderTip: 'Pide 1.2 kg de Panceta fresca en tiras de 3 cm con la piel cuadriculada.',
        spicesSummary: 'Sal de grano abundante, pimienta negra y limón para acompañar.',
        steps: [
          'Seca muy bien las tiras de panceta y frota sal de grano generosamente entre los cortes.',
          'Cocina en cazo con un fondo de agua hasta evaporar y dorar (o 35 min a 200°C en freidora de aire).',
          'Sirve recién salido con guacamole, pico de gallo y tortillas calientes.'
        ]
      },
      {
        id: 'rec-4',
        title: 'Medallones de Lomo Jugosos al Ajo y Romero',
        prepTime: '25 min',
        servings: '4 personas',
        difficulty: 'Fácil',
        productId: 'prod-lomo',
        recommendedKg: 1.0,
        howToOrderTip: 'Pide 1 kg de Lomo Limpio cortado en 4 medallones gruesos de 250g cada uno.',
        spicesSummary: 'Pimienta negra quebrada, ajo laminado, mantequilla y sal de grano.',
        steps: [
          'Salpimienta los medallones por ambos lados 10 minutos antes de llevar al sartén.',
          'Sella 4 minutos por lado en sartén caliente; agrega ajo, mantequilla y baña los medallones.',
          'Deja reposar 5 minutos antes de cortar para conservar sus jugos.'
        ]
      }
    ],
    orders: [
      {
        id: 'CC-1001',
        createdAt: '2026-12-01T09:15:00-06:00',
        customerName: 'María Elena Juárez',
        customerPhone: '9511884320',
        deliveryType: 'domicilio',
        branchId: 'branch-matriz',
        address: 'Calle Macedonio Alcalá #412, Centro, Oaxaca',
        reference: 'Portón verde frente a cafetería',
        scheduledTime: 'Hoy 2:00 PM',
        paymentMethod: 'deposito',
        paymentAccountName: 'BBVA México',
        paymentStatus: 'verificando',
        status: 'en_preparacion',
        items: [
          { productId: 'prod-costilla', name: 'Costilla Cargada de Cerdo', unitMode: 'kg', quantityInput: 1.5, weightKg: 1.5, pricePerKg: 148, subtotal: 222, cutOption: 'En trozos para guisado (4 cm)' },
          { productId: 'prod-chorizo', name: 'Chorizo Oaxaqueño Artesanal', unitMode: 'gramos', quantityInput: 500, weightKg: 0.5, pricePerKg: 168, subtotal: 84, cutOption: 'En bolitas tradicionales' }
        ],
        deliveryFee: 35,
        total: 341,
        notes: 'Por favor que el chorizo venga bien oreado.'
      }
    ],
    sales: [
      { id: 'VTA-501', date: '2026-11-30T10:30:00-06:00', channel: 'mostrador', productId: 'prod-costilla', productName: 'Costilla Cargada de Cerdo', weightKg: 6.5, total: 962, paymentMethod: 'Efectivo', note: 'Ventas matutinas' },
      { id: 'VTA-502', date: '2026-11-30T12:15:00-06:00', channel: 'mostrador', productId: 'prod-cecina', productName: 'Cecina Enchilada de Cerdo Carmelita', weightKg: 5.0, total: 925, paymentMethod: 'Transferencia', note: 'Domingo familiar' },
      { id: 'VTA-503', date: '2026-12-01T09:00:00-06:00', channel: 'mostrador', productId: 'prod-pierna', productName: 'Pierna de Cerdo Selecta', weightKg: 8.0, total: 1088, paymentMethod: 'Efectivo', note: 'Milanesas' }
    ],
    purchases: [
      { id: 'CMP-201', date: '2026-11-28T06:15:00-06:00', itemType: 'meat', itemId: 'prod-lomo', itemName: 'Canal / Lomo y Chuleta', supplier: 'Rastro TIF Valles Centrales', quantity: 25, unit: 'kg', totalCost: 2800, note: 'Entrega fresca' }
    ]
  };

  let backendAvailable = null; // null = unknown, true = Express API, false = Static LocalStorage

  function getLocalDB() {
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    const clone = JSON.parse(JSON.stringify(DEFAULT_SEED));
    saveLocalDB(clone);
    return clone;
  }

  function saveLocalDB(db) {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(db));
    } catch (e) {}
  }

  function computeLocalRestock(db, multiplier = 1.0) {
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

  async function apiFetch(url, options = {}) {
    const token = localStorage.getItem(TOKEN_KEY) || '';
    const headers = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...(options.headers || {})
    };
    const resp = await fetch(url, { ...options, headers });
    const contentType = resp.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      throw new Error('STATIC_HOST');
    }
    const data = await resp.json();
    if (!resp.ok) {
      throw new Error(data.error || 'Error en petición');
    }
    return data;
  }

    // Solo usamos el respaldo local cuando NO hay backend (hosting estático o sin red).
  // Errores reales del servidor (401, stock insuficiente, etc.) se propagan a la interfaz.
  function isOffline(err) {
    return err && (err.message === 'STATIC_HOST' || err.name === 'TypeError');
  }

const StoreService = {
    getToken() {
      return localStorage.getItem(TOKEN_KEY);
    },

    setToken(token) {
      if (token) localStorage.setItem(TOKEN_KEY, token);
      else localStorage.removeItem(TOKEN_KEY);
    },

    async getBootstrap() {
      try {
        const data = await apiFetch('api/bootstrap');
        backendAvailable = true;
        return data;
      } catch (err) {
        if (!isOffline(err)) throw err;
        backendAvailable = false;
        const db = getLocalDB();
        return {
          settings: db.settings,
          bankAccounts: db.bankAccounts.filter((b) => b.active),
          branches: db.branches.filter((b) => b.active !== false),
          products: db.products.filter((p) => p.active !== false),
          recipes: db.recipes,
          spices: db.spices
        };
      }
    },

    async login(username, password) {
      try {
        const res = await apiFetch('api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ username, password })
        });
        backendAvailable = true;
        this.setToken(res.token);
        return res;
      } catch (err) {
        if (!isOffline(err)) throw err;
        if (err.message !== 'STATIC_HOST' && backendAvailable !== false && err.message.includes('incorrectos')) {
          throw err;
        }
        const db = getLocalDB();
        const u = db.settings?.adminAuth?.username || 'admin';
        const p = db.settings?.adminAuth?.passwordHash || 'carmelita2026';
        if (username === u && password === p) {
          const tok = 'local-admin-' + Date.now();
          this.setToken(tok);
          return { ok: true, token: tok, username: u };
        }
        throw new Error('Usuario o contraseña incorrectos.');
      }
    },

    async getAdminState() {
      try {
        const data = await apiFetch('api/admin/state');
        backendAvailable = true;
        return data;
      } catch (err) {
        if (!isOffline(err)) throw err;
        const db = getLocalDB();
        return { ...db, restock: computeLocalRestock(db, 1.0) };
      }
    },

    async calculateRestock(multiplier = 1.0) {
      try {
        return await apiFetch('api/calculator/restock', {
          method: 'POST',
          body: JSON.stringify({ multiplier })
        });
      } catch (err) {
        if (!isOffline(err)) throw err;
        return computeLocalRestock(getLocalDB(), Number(multiplier));
      }
    },

    async createOrder(payload) {
      try {
        return await apiFetch('api/orders', {
          method: 'POST',
          body: JSON.stringify(payload)
        });
      } catch (err) {
        if (!isOffline(err)) throw err;
        const db = getLocalDB();
        let subtotal = 0;
        const items = (payload.items || []).map((it) => {
          const prod = db.products.find((p) => p.id === it.productId);
          const price = prod ? prod.pricePerKg : it.pricePerKg;
          const line = Number((it.weightKg * price).toFixed(2));
          subtotal += line;
          if (prod) prod.stockKg = Math.max(0, Number((prod.stockKg - it.weightKg).toFixed(3)));
          return { ...it, pricePerKg: price, subtotal: line };
        });
        const fee = payload.deliveryType === 'domicilio'
          ? (subtotal >= db.settings.freeDeliveryMin ? 0 : db.settings.deliveryFee)
          : 0;
        const order = {
          id: 'CC-' + Math.floor(1010 + Math.random() * 8900),
          createdAt: new Date().toISOString(),
          ...payload,
          items,
          deliveryFee: fee,
          total: Number((subtotal + fee).toFixed(2)),
          status: payload.deliveryType === 'apartado' ? 'apartado' : 'pendiente',
          paymentStatus: payload.paymentMethod === 'mercadopago' ? 'procesando_mp' : 'pendiente_comprobante'
        };
        db.orders.unshift(order);
        saveLocalDB(db);
        return { ok: true, order };
      }
    },

    async createMercadoPagoPreference(payload) {
      try {
        return await apiFetch('api/mercadopago/create-preference', {
          method: 'POST',
          body: JSON.stringify(payload)
        });
      } catch (err) {
        if (!isOffline(err)) throw err;
        return {
          ok: true,
          mode: 'demo_sandbox',
          preferenceId: 'PREF-LOCAL-' + Date.now(),
          checkoutUrl: null
        };
      }
    },

    async askAssistant(message) {
      try {
        return await apiFetch('api/assistant', {
          method: 'POST',
          body: JSON.stringify({ message })
        });
      } catch (err) {
        if (!isOffline(err)) throw err;
        const db = getLocalDB();
        const q = String(message || '').toLowerCase();
        if (q.includes('pastor') || q.includes('taco')) {
          return { ok: true, reply: 'Para **tacos al pastor o adobada**, pide nuestra **Aguja Norteña** ($142/kg) en bistec delgado o **Cecina Enchilada** ($185/kg).' };
        }
        if (q.includes('asar') || q.includes('parrilla')) {
          return { ok: true, reply: 'Para tu asado te recomendamos **Costilla Cargada** ($148/kg), **Chuleta gruesa** ($144/kg), **Panceta** ($162/kg) y **Chorizo Artesanal** ($168/kg).' };
        }
        return { ok: true, reply: `¡Hola! Soy **Don Carmelo** de **${db.settings.shopName}**. Puedes consultar cualquier parte en nuestra Anatomía del Puerquito, cotizar por gramos/kilos/piezas o escribirnos al WhatsApp **${db.settings.whatsappDisplay}**.` };
      }
    },

    // Admin Mutations
    async changePassword(currentPassword, newUsername, newPassword) {
      try {
        const res = await apiFetch('api/admin/password', {
          method: 'POST',
          body: JSON.stringify({ currentPassword, newUsername, newPassword })
        });
        if (res.token) this.setToken(res.token);
        return res;
      } catch (err) {
        if (!isOffline(err)) throw err;
        const db = getLocalDB();
        const auth = db.settings.adminAuth || {};
        if (currentPassword !== (auth.passwordHash || 'carmelita2026')) {
          throw new Error('La contraseña actual no es correcta.');
        }
        db.settings.adminAuth = { username: newUsername || auth.username || 'admin', passwordHash: newPassword };
        saveLocalDB(db);
        return { ok: true, username: db.settings.adminAuth.username };
      }
    },

    async updateSettings(payload) {
      try {
        return await apiFetch('api/admin/settings', { method: 'PUT', body: JSON.stringify(payload) });
      } catch (err) {
        if (!isOffline(err)) throw err;
        const db = getLocalDB();
        db.settings = { ...db.settings, ...payload, mercadoPago: { ...db.settings.mercadoPago, ...(payload.mercadoPago || {}) } };
        saveLocalDB(db);
        return { ok: true, settings: db.settings };
      }
    },

    async saveProduct(prod, id = null) {
      try {
        return await apiFetch(id ? `api/admin/products/${id}` : 'api/admin/products', {
          method: id ? 'PUT' : 'POST',
          body: JSON.stringify(prod)
        });
      } catch (err) {
        if (!isOffline(err)) throw err;
        const db = getLocalDB();
        if (id) {
          const i = db.products.findIndex((p) => p.id === id);
          if (i >= 0) db.products[i] = { ...db.products[i], ...prod };
        } else {
          db.products.unshift({ id: 'prod-' + Date.now(), active: true, ...prod });
        }
        saveLocalDB(db);
        return { ok: true };
      }
    },

    async deleteProduct(id) {
      try {
        return await apiFetch(`api/admin/products/${id}`, { method: 'DELETE' });
      } catch (err) {
        if (!isOffline(err)) throw err;
        const db = getLocalDB();
        db.products = db.products.filter((p) => p.id !== id);
        saveLocalDB(db);
        return { ok: true };
      }
    },

    async saveSpice(sp, id = null) {
      try {
        return await apiFetch(id ? `api/admin/spices/${id}` : 'api/admin/spices', {
          method: id ? 'PUT' : 'POST',
          body: JSON.stringify(sp)
        });
      } catch (err) {
        if (!isOffline(err)) throw err;
        const db = getLocalDB();
        if (id) {
          const i = db.spices.findIndex((x) => x.id === id);
          if (i >= 0) db.spices[i] = { ...db.spices[i], ...sp };
        } else {
          db.spices.push({ id: 'sp-' + Date.now(), ...sp });
        }
        saveLocalDB(db);
        return { ok: true };
      }
    },

    async deleteSpice(id) {
      try {
        return await apiFetch(`api/admin/spices/${id}`, { method: 'DELETE' });
      } catch (err) {
        if (!isOffline(err)) throw err;
        const db = getLocalDB();
        db.spices = db.spices.filter((s) => s.id !== id);
        saveLocalDB(db);
        return { ok: true };
      }
    },

    async registerSale(payload) {
      try {
        return await apiFetch('api/admin/sales', { method: 'POST', body: JSON.stringify(payload) });
      } catch (err) {
        if (!isOffline(err)) throw err;
        const db = getLocalDB();
        const prod = db.products.find((p) => p.id === payload.productId);
        if (prod) {
          prod.stockKg = Math.max(0, Number((prod.stockKg - Number(payload.weightKg)).toFixed(3)));
          db.sales.unshift({
            id: 'VTA-' + Math.floor(1000 + Math.random() * 9000),
            date: new Date().toISOString(),
            channel: 'mostrador',
            productId: prod.id,
            productName: prod.name,
            weightKg: Number(payload.weightKg),
            total: Number((Number(payload.weightKg) * prod.pricePerKg).toFixed(2)),
            paymentMethod: payload.paymentMethod || 'Efectivo',
            note: payload.note || ''
          });
          saveLocalDB(db);
        }
        return { ok: true };
      }
    },

    async registerPurchase(payload) {
      try {
        return await apiFetch('api/admin/purchases', { method: 'POST', body: JSON.stringify(payload) });
      } catch (err) {
        if (!isOffline(err)) throw err;
        const db = getLocalDB();
        let itemName = 'Insumo';
        if (payload.itemType === 'spice') {
          const sp = db.spices.find((s) => s.id === payload.itemId);
          if (sp) { sp.stock = Number((sp.stock + Number(payload.quantity)).toFixed(3)); itemName = sp.name; }
        } else {
          const pr = db.products.find((p) => p.id === payload.itemId);
          if (pr) { pr.stockKg = Number((pr.stockKg + Number(payload.quantity)).toFixed(3)); itemName = pr.name; }
        }
        db.purchases.unshift({
          id: 'CMP-' + Math.floor(1000 + Math.random() * 9000),
          date: new Date().toISOString(),
          ...payload,
          itemName
        });
        saveLocalDB(db);
        return { ok: true };
      }
    },

    async updateOrder(id, payload) {
      try {
        return await apiFetch(`api/admin/orders/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
      } catch (err) {
        if (!isOffline(err)) throw err;
        const db = getLocalDB();
        const o = db.orders.find((x) => x.id === id);
        if (o) {
          Object.assign(o, payload);
          saveLocalDB(db);
        }
        return { ok: true };
      }
    },

    async saveBankAccount(acc, id = null) {
      try {
        return await apiFetch(id ? `api/admin/bank-accounts/${id}` : 'api/admin/bank-accounts', {
          method: id ? 'PUT' : 'POST',
          body: JSON.stringify(acc)
        });
      } catch (err) {
        if (!isOffline(err)) throw err;
        const db = getLocalDB();
        if (acc.isPrimary) db.bankAccounts.forEach((b) => { b.isPrimary = false; });
        if (id) {
          const i = db.bankAccounts.findIndex((x) => x.id === id);
          if (i >= 0) db.bankAccounts[i] = { ...db.bankAccounts[i], ...acc };
        } else {
          db.bankAccounts.push({ id: 'bank-' + Date.now(), active: true, ...acc });
        }
        saveLocalDB(db);
        return { ok: true };
      }
    },

    async deleteBankAccount(id) {
      try {
        return await apiFetch(`api/admin/bank-accounts/${id}`, { method: 'DELETE' });
      } catch (err) {
        if (!isOffline(err)) throw err;
        const db = getLocalDB();
        db.bankAccounts = db.bankAccounts.filter((b) => b.id !== id);
        saveLocalDB(db);
        return { ok: true };
      }
    },

    async saveBranch(br, id = null) {
      try {
        return await apiFetch(id ? `api/admin/branches/${id}` : 'api/admin/branches', {
          method: id ? 'PUT' : 'POST',
          body: JSON.stringify(br)
        });
      } catch (err) {
        if (!isOffline(err)) throw err;
        const db = getLocalDB();
        if (br.type === 'matriz') db.branches.forEach((x) => { if (x.type === 'matriz') x.type = 'sucursal'; });
        if (id) {
          const i = db.branches.findIndex((x) => x.id === id);
          if (i >= 0) db.branches[i] = { ...db.branches[i], ...br };
        } else {
          db.branches.push({ id: 'branch-' + Date.now(), active: true, ...br });
        }
        saveLocalDB(db);
        return { ok: true };
      }
    },

    async deleteBranch(id) {
      try {
        return await apiFetch(`api/admin/branches/${id}`, { method: 'DELETE' });
      } catch (err) {
        if (!isOffline(err)) throw err;
        const db = getLocalDB();
        db.branches = db.branches.filter((b) => b.id !== id);
        saveLocalDB(db);
        return { ok: true };
      }
    }
  };

  window.StoreService = StoreService;
})(window);
