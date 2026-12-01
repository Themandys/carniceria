# 🥩 Carnicería Carmelita — Plataforma Web E-Commerce, Anatomía Interactiva y ERP Ligero

Sitio web integral diseñado y desarrollado para **Carnicería Carmelita**, orientado a modernizar la venta al público (pedidos por gramos, kilos o piezas, apartados en sucursal y entregas a domicilio) y la administración interna del negocio familiar (`/admin`: ventas en mostrador, compras a proveedores, control de stock de carne y especias, calculadora inteligente de reabastecimiento, pasarela Mercado Pago, cuentas de depósito y mapa interactivo de Matriz y Sucursales).

---

## ✨ Características Principales

### 🌐 Lobby Público Crystal (`/`)
- **Diseño Crystal Glassmorphism Responsivo:** Interfaz moderna, limpia y adaptable a celulares, tabletas y escritorio.
- **Compra Flexible por Unidad:** Selección exacta en **Gramos**, **Kilos** o **Piezas** con conversión automática de peso y precio, más elección del tipo de preparación/corte.
- **🐷 Anatomía Interactiva del Puerquito (SVG):** Diagrama interactivo donde al hacer clic en cada parte del cerdo (*Cabeza, Papada, Aguja/Espaldilla, Lomo/Chuleta, Costillar, Panceta, Pierna, Chamorro*) se muestran las piezas obtenidas, usos culinarios y disponibilidad.
- **📖 Recetas y "¿Cómo pedir tu pieza?":** Recomendaciones prácticas del maestro carnicero con opción de agregar los ingredientes cárnicos al carrito en un clic.
- **🧮 Calculadora de Eventos y Especias:** Calcula kilos exactos de carne y gramos de especias según número de adultos, niños y tipo de platillo.
- **📍 Mapa Interactivo de Matriz y Sucursales:** Geolocalización con Leaflet + OpenStreetMap y radios de entrega a domicilio.
- **💳 Checkout Completo:** Pago con **Mercado Pago**, **Depósito / Transferencia Bancaria** (cuentas administrables) o efectivo, más confirmación directa al **WhatsApp `+52 951 204 7116`**.
- **🧑‍🍳 Asesor Virtual "Don Carmelo":** Chatbot integrado para resolver dudas sobre cortes, recetas, precios y ubicaciones.

### 🔐 Panel de Administración (`/admin`)
- **Autenticación de Administrador:** Acceso protegido por usuario y contraseña. En el sitio publicado la contraseña se define con las variables de entorno `ADMIN_USER` y `ADMIN_PASSWORD` del hosting.
- **Dashboard con Analítica (`Chart.js`):** KPIs financieros, gráficas de stock vs. mínimo ideal y alertas de faltantes.
- **Punto de Venta (Registrar Ventas):** Captura rápida en mostrador descontando stock de carne y especias automáticamente.
- **Módulo de Compras:** Registro de entradas de canales, piezas y especias sumando existencias al inventario.
- **Gestión de Stock y Catálogo:** Alta, edición, carga de fotografías desde el dispositivo y baja de productos/especias.
- **Calculadora Inteligente de Abasto:** Algoritmo que determina **qué pieza de carne y qué especia se necesitan con mayor urgencia** según stock, ventas recientes, pedidos activos y temporada.
- **Pasarela de Pagos:** Configuración de `Public Key` y `Access Token` de **Mercado Pago** y CRUD completo de **cuentas bancarias para depósito**.
- **Mapa Administrativo de Sucursales:** Selección de coordenadas haciendo clic directamente sobre el mapa para definir **Matriz** y **Sucursales**.

---

## 🚀 Instalación y Ejecución Local

1. Clonar o ubicarse en la carpeta del proyecto:
   ```bash
   cd Pagina
   ```
2. Instalar dependencias de Node.js:
   ```bash
   npm install
   ```
3. Iniciar el servidor:
   ```bash
   npm start
   ```
4. Abrir en el navegador:
   - **Lobby Público:** `http://localhost:3000`
   - **Panel Administrativo:** `http://localhost:3000/admin` (Usuario: `admin` | Contraseña: `carmelita2026`)

---

## 📁 Estructura del Proyecto

```text
Pagina/
├── server.js                  # Servidor Backend Node.js + Express + API REST + Mercado Pago API
├── package.json               # Configuración de dependencias y scripts
├── data/
│   └── db.json                # Base de datos JSON persistente con catálogo inicial
├── public/
│   ├── index.html             # Tienda y Lobby Público Crystal
│   ├── admin.html             # Sistema Administrativo y POS (/admin)
│   ├── css/
│   │   ├── styles.css         # Sistema visual Crystal Glassmorphism responsivo
│   │   └── admin.css          # Estilos del panel administrativo
│   ├── js/
│   │   ├── store-service.js   # Cliente API con respaldo híbrido en localStorage
│   │   ├── pig-anatomy.js     # Componente SVG interactivo "Anatomía del Puerquito"
│   │   ├── app.js             # Lógica del carrito, recetas, calculadora, mapa y chatbot
│   │   └── admin.js           # Lógica de POS, compras, stock, calculadora, pagos y sucursales
│   ├── vendor/                # Leaflet y Chart.js incluidos localmente (sin CDN)
│   └── assets/img/            # Fotografías culinarias del catálogo
├── DOCUMENTACION_PROYECTO.md  # Entregable documental completo del Proyecto Final
└── GUIA_PRESENTACION.md       # Guion sugerido para la exposición y demostración en vivo
```

---

## 🌐 Publicación

- **Repositorio:** https://github.com/Themandys/carniceria
- **Sitio publicado:** https://carniceriacarmelita.quionda.xyz (panel: `/admin`)
- **Hosting:** Hostinger, Web App Node.js. Pasos completos en [DOCUMENTACION_PROYECTO.md](DOCUMENTACION_PROYECTO.md#5-proceso-de-publicación-en-internet).

> Cambia la contraseña inicial del panel en **Personalizar Sitio → Seguridad** y registra las cuentas bancarias reales antes de recibir pedidos.
