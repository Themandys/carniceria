# 🎤 Guía de Presentación y Demostración en Vivo (5 Minutos)

Usa este guion práctico para presentar **Carnicería Carmelita** ante tu profesor y compañeros cumpliendo todos los criterios de evaluación.

---

## Minuto 1: Introducción y Problemática Real
- *"Mi proyecto final es una plataforma web integral para **Carnicería Carmelita**, el negocio familiar de mi papá."*
- *"Atiende dos necesidades reales: por un lado, ofrecer al cliente una tienda moderna donde pueda pedir cortes por gramos, kilos o piezas (para entrega a domicilio o apartado en sucursal); y por otro, darle al administrador un sistema sencillo para registrar ventas, compras, inventario y saber qué cortes o especias necesita surtir."*

## Minuto 2: Demostración del Lobby Público Crystal (`/`)
1. Muestra el diseño **Crystal Glassmorphism** y haz la ventana más angosta unos segundos para demostrar que es **100% responsivo**.
2. Baja al **Catálogo**: cambia una tarjeta entre **Gramos** (`500g`), **Kilos** (`1.5 kg`) y **Piezas** (`4 piezas`), elige cómo pedir el corte (ej. *En trozos para guisado*) y agrégalo al carrito.
3. Muestra la **🐷 Anatomía Interactiva del Puerquito**: haz clic en *Costillar*, *Lomo* y *Aguja/Espaldilla* para enseñar cómo orienta al cliente sobre qué piezas salen de cada parte.
4. Muestra rápidamente la sección de **Recetas**, la **Calculadora de Eventos** y el **Mapa Interactivo de Matriz y Sucursales**, así como el **Chatbot Don Carmelo**.

## Minuto 3: Demostración de Compra, Pagos y WhatsApp
1. Abre **Mi Pedido (Carrito)** arriba a la derecha.
2. Alterna entre **Entrega a Domicilio** y **Apartar en Sucursal**.
3. En **Método de Pago**, muestra tanto **Mercado Pago** como **Depósito Bancario** (enseñando cómo despliega la CLABE y tarjeta configuradas por el administrador).
4. Confirma el pedido y muestra el folio generado (`#CC-XXXX`) junto con el botón directo que envía el pedido al **WhatsApp `+52 951 204 7116`**.

## Minuto 4: Demostración del Panel `/admin`
1. Entra a `/admin` e inicia sesión con tu usuario y contraseña de administrador (el formulario aparece vacío: nadie entra sin conocerla).
2. Muestra el **Resumen con Gráficas (`Chart.js`)** y las alertas de piezas faltantes.
3. Entra a **Registrar Ventas (POS)** y registra una venta rápida en mostrador.
4. Entra a **Calculadora de Abasto**: muestra cómo calcula matemáticamente **qué pieza de carne y qué especia se necesitan más** y haz clic en **⚡ Surtir** para ver cómo suma al stock automáticamente.
5. Muestra **Mercado Pago y Cuentas** (donde se ingresa el API Key y se administran las cuentas a depositar) y **Mapa Matriz y Sucursales** (haz clic en cualquier punto del mapa para demostrar cómo captura latitud y longitud al instante).

## Minuto 5: Tecnologías y Cierre
- Menciona las **tecnologías base** (HTML5, CSS3 Glassmorphism responsivo, JavaScript ES6+) y las **adicionales** (Node.js + Express REST API, Leaflet Maps, Chart.js, Mercado Pago Checkout API, Chatbot y WhatsApp API).
- Comenta brevemente cómo utilizaste **IA como herramienta de apoyo** en el diseño visual/SVG y estructuración modular, explicando cómo funciona el flujo cliente-servidor.
