/**
 * PigAnatomy — Mapa Anatómico Interactivo del Cerdo ("El Puerquito Carmelita")
 * Permite hacer clic en cada región del puerquito para conocer qué cortes salen de ahí,
 * cómo cocinarlos, cómo pedirlos en mostrador y agregarlos directamente al carrito.
 */
(function (window) {
  const ANATOMY_ZONES = {
    cabeza: {
      id: 'cabeza',
      title: '1. Cabeza, Cachete y Trompa',
      subtitle: 'Sabor profundo y textura melosa',
      cutsList: ['Cachete limpio', 'Trompa y oreja', 'Maciza pozolera de cabeza', 'Queso de puerco'],
      bestFor: 'Pozole tradicional, carnitas estilo Michoacán, tacos al vapor y cochinita.',
      butcherTip: 'Pide "surtido pozolero limpio" combinando cachete con pierna para un caldo con cuerpo y suavidad.',
      badgeColor: '#f59e0b'
    },
    papada: {
      id: 'papada',
      title: '2. Papada y Cuello',
      subtitle: 'Jugo, untuosidad y embutidos artesanales',
      cutsList: ['Papada para chicharrón prensado', 'Carne base para Chorizo Artesanal', 'Recorte jugoso para adobos'],
      bestFor: 'Chorizo oaxaqueño casero, chicharrón prensado, frijoles charros y guisos.',
      butcherTip: 'De aquí nace la jugosidad de nuestro Chorizo Oaxaqueño Artesanal recién embutido.',
      badgeColor: '#ef4444'
    },
    espaldilla: {
      id: 'espaldilla',
      title: '3. Aguja Norteña y Espaldilla (Paleta)',
      subtitle: 'Marmoleo perfecto que nunca se reseca',
      cutsList: ['Bistec de aguja para tacos al pastor', 'Espaldilla en trozo', 'Carne para deshebrar / carnitas', 'Molida especial'],
      bestFor: 'Tacos al pastor, carne adobada, cochinita pibil, asados al carbón y carnitas.',
      butcherTip: 'Si harás taquiza o asado, pide Aguja rebanada delgada: tiene la hebra de grasa exacta para quedar suave.',
      badgeColor: '#ec4899'
    },
    lomo: {
      id: 'lomo',
      title: '4. Lomo y Chuleta',
      subtitle: 'La zona más magra, tierna y noble del cerdo',
      cutsList: ['Caña de lomo limpio', 'Medallones de lomo', 'Chuleta natural con hueso', 'Chuleta ahumada', 'Sábana para rellenar'],
      bestFor: 'Lomo horneado navideño, medallones al sartén, chuletas a la plancha y milanesas suaves.',
      butcherTip: 'Para horno pídelo en "caña entera limpia" o "abierto en sábana"; para comida rápida pide chuletas naturales.',
      badgeColor: '#ff5c3d'
    },
    costillar: {
      id: 'costillar',
      title: '5. Costillar (Costilla Cargada / Baby Back)',
      subtitle: 'Carne adherida al hueso con sabor incomparable',
      cutsList: ['Costilla cargada en trozos', 'Tira entera para BBQ / carbón', 'Entrecot con hueso'],
      bestFor: 'Costillitas en salsa verde o chile morita, costillar BBQ al horno, carnitas y parrilla.',
      butcherTip: 'Para guisado pide trozos cortos de 3 a 4 cm; para parrilla pide la tira entera con membrana retirada.',
      badgeColor: '#ff8a6b'
    },
    panceta: {
      id: 'panceta',
      title: '6. Panceta / Tocino (Barriga)',
      subtitle: 'Capas alternadas de carne jugosa y piel crujiente',
      cutsList: ['Tiras de Pork Belly con piel', 'Chicharrón carnudo norteño', 'Tocino artesanal en rebanadas'],
      bestFor: 'Chicharrón crujiente en cazo o freidora de aire, ramen/asados y tocino casero.',
      butcherTip: 'Pídela en tiras de 3 cm con la piel cuadriculada para que reviente dorado y crujiente.',
      badgeColor: '#f97316'
    },
    pierna: {
      id: 'pierna',
      title: '7. Pierna Trasera Selecta',
      subtitle: 'Rendidora, limpia y sumamente versátil',
      cutsList: ['Milanesa / Bistec de pierna', 'Cecina Enchilada artesanal', 'Trozos limpios para guisado', 'Pierna entera para hornear'],
      bestFor: 'Milanesas empanizadas, cecina enchilada al comal, alambres, guisados familiares y horneados.',
      butcherTip: 'De las pulpas más limpias de la pierna elaboramos también nuestra famosa Cecina Enchilada Carmelita.',
      badgeColor: '#e8452c'
    },
    chamorro: {
      id: 'chamorro',
      title: '8. Codillo / Chamorro y Manitas',
      subtitle: 'Riqueza gelatinosa y cocción lenta tradicional',
      cutsList: ['Chamorro entero con hueso', 'Codillo en rodajas', 'Manitas frescas limpias'],
      bestFor: 'Chamorros en adobo o al pibil, carnitas surtidas, manitas capeadas o en escabeche.',
      butcherTip: 'Pide que rayen el chamorro profundo hasta el hueso para que el adobo penetre al 100%.',
      badgeColor: '#a855f7'
    }
  };

  function getSVGMarkup(activeZone = 'lomo') {
    const cls = (z) => `pig-zone ${activeZone === z ? 'active' : ''}`;
    return `
      <svg class="pig-svg" viewBox="0 0 760 430" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Mapa anatómico interactivo del puerquito">
        <defs>
          <filter id="crystalGlow" x="-15%" y="-15%" width="130%" height="130%">
            <feDropShadow dx="0" dy="8" stdDeviation="10" flood-color="#e8452c" flood-opacity="0.32" />
          </filter>
          <linearGradient id="pigBaseGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="rgba(255, 228, 232, 0.22)" />
            <stop offset="100%" stop-color="rgba(255, 92, 61, 0.14)" />
          </linearGradient>
        </defs>

        <!-- Sombra suave de piso -->
        <ellipse cx="395" cy="392" rx="255" ry="18" fill="rgba(0,0,0,0.38)" />

        <!-- Colita rizada del puerquito -->
        <path d="M 628 168 C 662 148, 675 182, 650 190 C 635 194, 646 164, 676 168"
              fill="none" stroke="#ffb39e" stroke-width="7" stroke-linecap="round" />

        <!-- Orejita trasera decorativa -->
        <path d="M 152 126 C 132 92, 168 84, 186 116 Z" fill="rgba(255, 138, 107, 0.35)" stroke="#ffb39e" stroke-width="2" />

        <!-- ZONA 1: CABEZA Y TROMPA -->
        <g class="${cls('cabeza')}" data-zone="cabeza" tabindex="0">
          <path d="M 86 205
                   C 76 205, 72 238, 86 244
                   L 112 248
                   C 126 272, 158 282, 188 274
                   L 202 192
                   L 198 124
                   C 168 120, 136 142, 116 184
                   L 86 205 Z" />
          <!-- Oreja principal -->
          <path class="pig-detail" d="M 164 132 C 142 96, 184 88, 200 126 Z" />
          <!-- Ojito amigable -->
          <circle cx="144" cy="186" r="5.5" fill="#fff1f2" />
          <circle cx="143" cy="186" r="2.6" fill="#1e1b24" />
          <!-- Orificios de trompita -->
          <ellipse cx="85" cy="221" rx="3" ry="6" fill="#ffb39e" />
          <ellipse cx="94" cy="224" rx="2.5" ry="5" fill="#ffb39e" />
          <text x="148" y="226" class="pig-label">Cabeza</text>
          <text x="148" y="241" class="pig-sublabel">Cachete</text>
        </g>

        <!-- ZONA 2: PAPADA -->
        <g class="${cls('papada')}" data-zone="papada" tabindex="0">
          <path d="M 188 274
                   C 202 296, 228 304, 254 300
                   L 256 236
                   L 202 192
                   Z" />
          <text x="224" y="274" class="pig-label-sm">Papada</text>
        </g>

        <!-- ZONA 3: AGUJA / ESPALDILLA -->
        <g class="${cls('espaldilla')}" data-zone="espaldilla" tabindex="0">
          <path d="M 198 124
                   C 236 106, 286 102, 326 104
                   L 326 278
                   L 254 300
                   L 256 236
                   L 202 192
                   Z" />
          <text x="274" y="182" class="pig-label">Aguja /</text>
          <text x="274" y="199" class="pig-label">Espaldilla</text>
          <text x="274" y="216" class="pig-sublabel">Pastor · Carnitas</text>
        </g>

        <!-- ZONA 4: LOMO Y CHULETA -->
        <g class="${cls('lomo')}" data-zone="lomo" tabindex="0">
          <path d="M 326 104
                   C 392 98, 468 100, 524 114
                   L 516 184
                   L 326 184
                   Z" />
          <text x="424" y="142" class="pig-label">Lomo y Chuleta</text>
          <text x="424" y="160" class="pig-sublabel">Medallones · Horno</text>
        </g>

        <!-- ZONA 5: COSTILLAR -->
        <g class="${cls('costillar')}" data-zone="costillar" tabindex="0">
          <path d="M 326 184
                   L 516 184
                   L 506 248
                   L 326 248
                   Z" />
          <!-- Líneas sutiles de costillitas -->
          <path class="rib-lines" d="M 362 192 L 356 240 M 392 192 L 386 240 M 422 192 L 416 240 M 452 192 L 446 240 M 482 192 L 476 240" />
          <text x="420" y="216" class="pig-label">Costillar</text>
          <text x="420" y="233" class="pig-sublabel">Cargada · BBQ</text>
        </g>

        <!-- ZONA 6: PANCETA / TOCINO -->
        <g class="${cls('panceta')}" data-zone="panceta" tabindex="0">
          <path d="M 326 248
                   L 506 248
                   L 498 304
                   C 438 314, 376 312, 326 298
                   Z" />
          <text x="415" y="278" class="pig-label">Panceta / Tocino</text>
          <text x="415" y="294" class="pig-sublabel">Chicharrón · Belly</text>
        </g>

        <!-- ZONA 7: PIERNA TRASERA -->
        <g class="${cls('pierna')}" data-zone="pierna" tabindex="0">
          <path d="M 524 114
                   C 586 128, 632 164, 632 222
                   C 632 262, 608 292, 574 304
                   L 498 304
                   L 506 248
                   L 516 184
                   Z" />
          <text x="572" y="206" class="pig-label">Pierna</text>
          <text x="572" y="224" class="pig-sublabel">Milanesa · Cecina</text>
        </g>

        <!-- ZONA 8: CHAMORRO Y MANITAS (Delanteras y Traseras) -->
        <g class="${cls('chamorro')}" data-zone="chamorro" tabindex="0">
          <!-- Patita delantera -->
          <path d="M 262 298 L 314 282 L 306 376 L 272 376 L 268 358 L 258 376 L 248 376 Z" />
          <!-- Chamorro y patita trasera -->
          <path d="M 514 304 L 578 302 L 568 378 L 534 378 L 528 360 L 518 378 L 506 378 Z" />
          <text x="284" y="340" class="pig-label-xs">Manitas</text>
          <text x="543" y="340" class="pig-label-xs">Chamorro</text>
        </g>
      </svg>
    `;
  }

  window.PigAnatomy = {
    zones: ANATOMY_ZONES,
    getSVGMarkup
  };
})(window);
