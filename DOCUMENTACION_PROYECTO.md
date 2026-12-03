# 📄 Documentación del Proyecto Final: Carnicería Carmelita

**Proyecto:** Sistema Web de Comercio Electrónico, Guía Anatómica Interactiva y Administración Integral para *Carnicería Carmelita*  
**Área Temática:** Comercio Local, Servicios Alimentarios y Productividad PyME  
**Fecha de Entrega:** Diciembre 2026  

---

## 1. Planteamiento de la Necesidad y Propósito del Sitio

Los negocios familiares tradicionales, como **Carnicería Carmelita**, enfrentan tres retos cotidianos principales:
1. **Atención digital y pedidos anticipados:** Muchos clientes desean apartar cortes frescos para recoger sin hacer fila o solicitar entrega a domicilio especificando exactamente cuántos **gramos, kilos o piezas** requieren y el tipo de corte (en bistec, trozos para guisado, tira entera, etc.).
2. **Orientación al consumidor:** Frecuentemente los clientes desconocen qué pieza proviene de cada parte del cerdo o cómo pedir el corte exacto para su receta.
3. **Control interno de inventario e insumos:** El administrador necesita llevar registro de ventas en mostrador, compras a proveedores, existencias reales y saber con precisión **qué corte de carne o qué especia (guajillo, ajo, achiote, sal de grano, comino) hace falta comprar primero** según la rotación del negocio.

**Solución desarrollada:** Una aplicación web completa con un **Lobby Público estilo Crystal** enfocado en la experiencia del cliente y un **Panel Administrativo (`/admin`)** protegido por inicio de sesión para gestionar operaciones, stock, pagos digitales y geolocalización de sucursales.

---

## 2. Tecnologías Utilizadas

### 2.1 Tecnologías Base (Obligatorias)
- **HTML5 Semántico:** Estructuración accesible mediante etiquetas semánticas (`header`, `nav`, `main`, `section`, `article`, `aside`, `footer`), formularios validados y gráficos vectoriales escalables (`<svg>`).
- **CSS3 Moderno (Crystal Glassmorphism & Responsive Design):** Uso de variables CSS (`:root`), `backdrop-filter: blur()`, CSS Grid, Flexbox y *media queries* para garantizar visualización fluida en teléfonos móviles, tabletas y monitores de escritorio.
- **JavaScript (ES6+):** Manipulación reactiva del DOM, delegación de eventos, consumo asíncrono de APIs mediante `fetch` (`async/await`), cálculos dinámicos de unidades de peso y almacenamiento de respaldo en `localStorage`.

### 2.2 Tecnologías Adicionales Incorporadas (Valor Agregado)
- **Node.js + Express (`server.js`):** Servidor backend con arquitectura **API REST** para gestionar productos, especias, pedidos, ventas, compras, sucursales y autenticación administrativa.
- **Persistencia Híbrida (`data/db.json` + `StoreService`):** Persistencia en servidor JSON con capa de respaldo automático en navegador para asegurar disponibilidad tanto en hosting Node.js en la nube como en servidores estáticos.
- **API de Mercado Pago Checkout Pro:** Endpoint `/api/mercadopago/create-preference` que conecta con `https://api.mercadopago.com/checkout/preferences` utilizando las credenciales configurables desde `/admin` (con soporte Sandbox/Demo y Producción).
- **Leaflet.js 1.9.4 + OpenStreetMap (sin API key):** Mapas interactivos tanto en el Lobby Público (mostrando Matriz, Sucursales y radio de cobertura) como en `/admin` (permitiendo fijar ubicaciones haciendo clic sobre el mapa).
- **Chart.js 4.4.3:** Visualización gráfica en tiempo real del stock actual contra el stock mínimo y distribución de ingresos por canal.
- **Chatbot / Asesor Virtual ("Don Carmelo"):** Asistente conversacional conectado al endpoint `/api/assistant` que orienta al usuario sobre cortes, precios, recetas y pagos.
- **Librerías incluidas en el propio proyecto (`public/vendor/`):** Leaflet y Chart.js se sirven desde el mismo servidor en lugar de un CDN externo, así el sitio no depende de servicios de terceros para cargar y no se instala ninguna extensión adicional. Las únicas dependencias de Node son `express` y `cors`.
- **Integración WhatsApp Click-to-Chat (`+52 951 204 7116`):** Generación estructurada de folios de pedido, desglose de cortes y avisos de seguimiento del administrador al cliente.

---

## 2.3 Identidad Visual (Paleta y Tipografía)

Rediseño inspirado en marcas que destacan por una tipografía propia, un color distintivo y sus propuestas de valor visibles sin desplazarse:

- **Tipografía de títulos:** *Alfa Slab One* (estilo letrero de carnicería tradicional). **Texto:** *Plus Jakarta Sans*. Ambas fuentes se sirven desde el propio sitio (`public/fonts/`, licencia SIL OFL), sin Google Fonts.
- **Banner de valor** en color de marca justo debajo del menú: corte al momento, compra por gramos/kilos/piezas, domicilio o apartado y formas de pago.
- **Jerarquía de acciones:** botón principal sólido (*Hacer mi pedido*), secundario de cristal (*Conoce cada pieza*) y enlace de texto (*WhatsApp*).
- **Sección "Nuestra historia"** con fotografías grandes de los productos y el origen de la carne.

| Color | Hex | Uso |
|-------|-----|-----|
| Rojo Achiote (color de marca) | `#E8452C` | Botones principales, palabras destacadas en títulos, íconos, banner de valor |
| Achiote Tostado | `#B8321D` | Degradados y estados presionados |
| Achiote Claro | `#FF8A6B` | Etiquetas, enlaces y textos de acento sobre fondo oscuro |
| Crema Masa | `#FFF3E6` | Títulos y texto principal |
| Humo | `#CDBFB8` | Texto secundario |
| Carbón | `#120D0C` | Fondo principal |
| Carbón Cálido | `#1C1412` | Superficies y tarjetas |
| Verde WhatsApp | `#25D366` | Solo botones de WhatsApp |

---

## 2.4 Catálogo organizado

- Cada pieza tiene **categoría** (Cerdo Fresco, Carnitas, Extras de Carnitas, Especialidades y Adobados, Res y Otros o una nueva escrita por el administrador) y **parte del puerquito** (8 regiones o *Varias partes* para carnitas y surtidos).
- Cada pieza define **cómo se vende** (kilo/gramos, pieza/orden o ambos) y un **precio por pieza** propio; si queda en 0 se calcula con peso × precio por kilo.
- El inventario de **especias** y los kilos exactos solo se ven en `/admin`. El cliente únicamente ve *Pocos kilos* o *Agotado hoy*.
- La tienda pagina el catálogo de 12 en 12 y el admin tiene buscador, por lo que se pueden manejar más de 100 piezas.

---

## 3. Especificación del Uso de Inteligencia Artificial y Comprensión Técnica

De acuerdo con los lineamientos de evaluación del proyecto:

### ¿Cómo se utilizó la Inteligencia Artificial como apoyo?
1. **Diseño de arquitectura y estructuración modular:** Apoyo para organizar la separación limpia entre el servidor Express (`server.js`), la capa de datos unificada (`public/js/store-service.js`), el lobby público (`public/js/app.js`) y el panel administrativo (`public/js/admin.js`).
2. **Generación de recursos gráficos culinarios y trazado SVG:** Generación de las 4 fotografías ilustrativas de cortes cárnicos (`public/assets/img/*.jpg`) y apoyo en el trazado de coordenadas vectoriales `<path>` para el diagrama interactivo **Anatomía del Puerquito** (`public/js/pig-anatomy.js`).
3. **Revisión, pruebas y endurecimiento final (Claude, asistente de IA de Anthropic):** En la etapa final se usó IA para revisar el código completo, ejecutar pruebas automatizadas de navegador (Playwright) sobre todos los flujos, detectar y corregir un fallo de seguridad en el login del panel, mover Leaflet y Chart.js a archivos locales, ajustar la vista móvil y redactar esta documentación y el proceso de publicación.
4. **Formulación del algoritmo de la Calculadora de Abasto:** Apoyo para modelar la fórmula de prioridad que pondera déficit de stock mínimo, ventas acumuladas, pedidos activos y consumo proporcional de especias por kilo de carne preparada.

### Resumen Técnico de Funcionamiento (Para Defensa y Exposición)
- **Conversión de unidades en el carrito (`computeWeightKg` en `app.js`):** Todo pedido en `gramos` se divide entre `1000`, en `kilos` se toma directo y en `piezas` se multiplica por el peso promedio de la pieza (`avgPieceWeightKg`), garantizando que el precio (`weightKg * pricePerKg`) y el descuento en inventario sean matemáticamente exactos.
- **Descuento y reposición de inventario (`server.js`):** Al registrar una venta POS (`POST /api/admin/sales`) o un pedido web (`POST /api/orders`), el backend resta los kilos del corte y descuenta proporcionalmente los gramos de especias asociados (`spicesUsed`). Al registrar una compra (`POST /api/admin/purchases`), suma la cantidad al stock correspondiente.
- **Seguridad y sesiones:** Las rutas administrativas (`/api/admin/*`) verifican el encabezado `Authorization: Bearer <token>` mediante el middleware `requireAdmin`. El token está **firmado con HMAC-SHA256** y caduca en 12 horas. La contraseña del administrador se guarda como **hash `scrypt` con sal** (módulo `crypto` nativo de Node): la primera vez que se inicia sesión con la contraseña inicial, el servidor la convierte a hash automáticamente. Ni el hash ni el secreto de sesión se envían al navegador.
- **Respaldo sin servidor (`store-service.js`):** Si el sitio se publica en un hosting solo estático (sin Node), la tienda y el panel siguen funcionando con `localStorage`. Este respaldo solo se activa cuando no hay backend; si el servidor responde un error real (por ejemplo, sesión no válida), el error se muestra y no se usa el respaldo.

- **Cambio de contraseña (`POST /api/admin/password`):** en *Personalizar Sitio → Cambiar Usuario y Contraseña* el administrador escribe su contraseña actual, la nueva (mínimo 8 caracteres) y la confirmación. El servidor verifica la actual, guarda la nueva como hash `scrypt` y genera un nuevo secreto de sesión, con lo que se cierran todas las sesiones abiertas con la contraseña anterior.
- **Datos persistentes entre despliegues:** la base de datos de trabajo se guarda fuera de la carpeta del código (`~/carniceria-data/db.json`, configurable con `DATA_DIR`). `data/db.json` del repositorio solo se usa como datos iniciales, así que ventas, pedidos, productos y la contraseña cambiada no se pierden al volver a desplegar.

> ⚠️ **Antes de usarlo con clientes reales:** cambiar la contraseña inicial desde el panel (la contraseña `carmelita2026` es solo para pruebas locales) y reemplazar las cuentas bancarias de ejemplo por las reales en *Mercado Pago y Cuentas*.

---

## 4. Pruebas Realizadas

| ID | Módulo Probado | Caso de Prueba | Resultado Obtenido |
|----|----------------|----------------|--------------------|
| P-01 | Catálogo y Unidades | Seleccionar 500g de Chorizo, 1.5 kg de Costilla y 4 piezas de Chuleta | Cálculo exacto de peso en kg y subtotal en MXN; agregado correcto al carrito. |
| P-02 | Anatomía del Puerquito | Clic en las 8 regiones del SVG interactivo | Resaltado visual de la zona, actualización de cortes derivados y botón rápido de compra funcional. |
| P-03 | Checkout y Pagos | Crear pedido a domicilio con Depósito Bancario y con Mercado Pago | Generación de folio `#CC-XXXX`, descuento de stock, visualización de CLABE/cuenta y enlace prellenado a WhatsApp `+52 951 204 7116`. |
| P-04 | Login y POS (`/admin`) | Iniciar sesión con el usuario y la contraseña del administrador y registrar venta en mostrador | Autenticación exitosa, registro de venta y disminución inmediata de stock en gráfica y tabla. |
| P-05 | Calculadora de Abasto | Cambiar multiplicador a "Fin de Semana (1.35x)" y pulsar "Surtir" | Identificación de *Pierna de Cerdo* y *Chile Guajillo* como prioritarios; registro automático de compra. |
| P-06 | Mapa de Sucursales | Hacer clic en coordenadas nuevas dentro del mapa de `/admin` y guardar sucursal | Captura automática de latitud/longitud y aparición inmediata del marcador en el mapa público. |
| P-08 | Seguridad del Panel | Llamar `GET /api/admin/state` sin token, con token inventado y con contraseña incorrecta | Respuesta `401` en los tres casos; el panel vuelve a la pantalla de login. |
| P-09 | Contraseña cifrada | Iniciar sesión con la contraseña inicial y revisar `data/db.json` | La contraseña queda guardada como `scrypt$<sal>$<hash>`, nunca en texto plano. |
| P-10 | Panel completo (automatizado) | Script Playwright: venta POS, compra, alta de producto, nueva sucursal con clic en el mapa, llave pública de Mercado Pago, calculadora | Todos los registros aparecen en sus tablas y en el lobby público, sin errores de JavaScript en consola. |
| P-11 | Login sin datos prellenados | Abrir `/admin` en una ventana nueva | Los campos de usuario y contraseña aparecen vacíos y no se muestra ninguna contraseña en la página. |
| P-12 | Cambio de contraseña | Contraseña actual incorrecta, confirmación distinta y cambio correcto; luego reiniciar el servidor | Los dos primeros casos muestran error; el cambio correcto funciona, la contraseña anterior y los tokens anteriores dejan de servir (`401`) y la nueva sigue funcionando tras el reinicio. |
| P-13 | Ajuste de precios | Cambiar el precio por kilo en la tabla de Stock (botón 💾 y tecla Enter) y aplicar +10% a todas las piezas | El precio cambia en la tienda pública al instante; la tabla muestra el equivalente por 100 g y por pieza. |
| P-14 | Cancelar y eliminar pedidos | Crear 3 pedidos, cancelar uno, eliminar otro y usar *Borrar todos* | Cancelar marca el pedido y regresa los kilos al inventario; eliminar lo quita de la lista; el stock final vuelve al valor inicial. |
| P-15 | Precio por pieza distinto | Crear *Orden de Carnitas* con *Se vende por: Solo pieza* y precio $95; vender 3 órdenes en mostrador y pedir 2 en la tienda | El total usa el precio fijo por pieza ($285 en mostrador), no el peso × precio/kg. |
| P-16 | Inventario privado | Consultar `/api/bootstrap` desde la tienda | No se envían kilos, mínimos, costos ni especias; cada pieza trae solo `stockStatus` (ok / low / out). La tienda muestra *Pocos kilos* o *Agotado hoy* y nada cuando hay suficiente. |
| P-17 | Catálogo grande (100+ piezas) | Agregar 100 piezas por la API y abrir tienda y admin | La tienda muestra 12 piezas con botón *Ver más cortes*, filtros por categoría y parte del puerquito; el admin filtra con buscador y categoría (116 piezas sin errores). |
| P-18 | Gramos libres de 5 en 5 | En una pieza elegir *Gramos*, escribir 103, 3 y 12345, y usar los botones −5 / +5 | 103 se ajusta a 105, 3 sube al mínimo de 10 g, 12345 g se acepta sin límite; los botones suman o restan 5 g. En mostrador (POS) aplica la misma regla. |
| P-19 | Sitio listo para agentes de IA | Consultar `/robots.txt`, `/sitemap.xml`, `/llms.txt`, `/` con `Accept: text/markdown`, `/.well-known/mcp/server-card.json`, `POST /mcp` (initialize, tools/list, tools/call) y las páginas Nosotros, Contacto y Términos | Todo responde 200 (202 para notificaciones MCP); el inicio envía encabezado `Link`, canonical y JSON-LD (LocalBusiness, WebSite, WebPage); en el navegador se registran 3 herramientas WebMCP. |
| P-07 | Diseño Responsivo | Inspección en resoluciones móvil (`375px`), tableta (`768px`) y escritorio (`1440px`) | Menú adaptable, rejillas responsivas sin desbordamiento horizontal y drawer táctil funcional. |

---

## 5. Proceso de Publicación en Internet

### 5.1 Repositorio en GitHub
- Repositorio: **`https://github.com/Themandys/carniceria`**
- Comandos usados para subir el código:
  ```bash
  git init
  git add .
  git commit -m "Carnicería Carmelita: proyecto final"
  git branch -M main
  git remote add origin https://github.com/Themandys/carniceria.git
  git push -u origin main
  ```

### 5.2 Publicación en Hostinger (`carniceriacarmelita`)

**Opción A — Plan con Node.js (Business, Cloud o VPS). Recomendada, guarda los datos en el servidor:**
1. En hPanel entrar a **Sitios web → Agregar sitio web → Aplicación web Node.js**.
2. Elegir **Importar desde GitHub**, autorizar la cuenta y seleccionar el repositorio `Themandys/carniceria`, rama `main`.
3. Configuración: versión de Node **20**, comando de compilación `npm install`, archivo de entrada `server.js`, comando de inicio `npm start`.
4. (Opcional) Variables de entorno `ADMIN_USER` / `ADMIN_PASSWORD` como contraseña inicial segura; dejan de usarse en cuanto se cambia la contraseña desde el panel.
5. Asignar el dominio (por ejemplo `carniceriacarmelita.com`, o el subdominio temporal que da Hostinger) y desplegar.
6. Verificar: `https://<dominio>/` (lobby) y `https://<dominio>/admin` (panel).

**Opción B — Plan de hosting web sin Node (Premium/Single):**
1. En hPanel abrir **Archivos → Administrador de archivos → `public_html`**.
2. Subir **el contenido de la carpeta `public/`** (no la carpeta en sí).
3. El sitio funciona completo, pero los datos del panel se guardan en el navegador de quien lo usa (respaldo `localStorage`), y el botón de Mercado Pago usa el modo demostración porque no hay servidor que guarde el Access Token.

### 5.3 Publicación realizada
Se usó la **Opción A** (plan Unlimited de Hostinger, *Web Apps → Node.js*): importación desde la URL pública del repositorio, preajuste **Express**, Node **18.x**, gestor `npm`, archivo de entrada `server.js`, subdominio gratuito `carniceriacarmelita`. Hostinger clonó el repo, ejecutó `npm install` y arrancó el servidor en ~2 segundos.

**Verificación posterior:** el lobby carga con imágenes y mapa de OpenStreetMap, `/admin` muestra el login y `GET /api/admin/state` sin sesión responde `401`.

### 5.4 URL pública
- Sitio: **https://carniceriacarmelita.quionda.xyz**
- Panel administrativo: **https://carniceriacarmelita.quionda.xyz/admin**
- Para actualizar el sitio: hacer `git push` a `main` y pulsar *Volver a implementar* en hPanel.

---

## 6. Cómo ejecutarlo localmente
```bash
npm install
npm start
# Lobby:  http://localhost:3000
# Admin:  http://localhost:3000/admin   (admin / carmelita2026)
```
