# 🍰 Dulces Vane — Sistema de gestión de ventas

App web mobile-first para gestionar ventas, stock, costos y caja de un emprendimiento de comidas dulces. Funciona como PWA (se puede instalar en el celular como app).

---

## ✨ Funcionalidades

- **Login** con usuario y contraseña (validado contra Google Sheets)
- **Ventas** — registrar, editar y eliminar ventas con control de pagos y deudas
- **Costos y ganancias** — resumen general y desglose por producto con margen
- **Stock** — seguimiento en tiempo real del stock por producto con alertas de stock bajo
- **Caja** — total recaudado, cobrado, pendiente, retiros de ganancia y gastos de insumos

---

## 🛠️ Tecnologías

| Capa | Tecnología |
|---|---|
| Frontend | HTML, CSS, JavaScript |
| Backend | Google Apps Script |
| Base de datos | Google Sheets |
| Hosting | GitHub Pages |

---

## 📋 Estructura de Google Sheets

El proyecto usa 5 hojas en un mismo Google Spreadsheet:

### `ventas`
| Columna | Descripción |
|---|---|
| ID | Timestamp único (Date.now()) |
| Fecha | Fecha de la venta |
| Cliente | Nombre del cliente |
| Producto | Nombre del producto |
| Cantidad | Unidades vendidas |
| Precio | Precio unitario |
| Precio total | Cantidad × Precio |
| costo unitario | Traído automáticamente desde hoja Productos |
| costo total | Cantidad × Costo unitario |
| Pagado | Monto abonado por el cliente |
| Debe | Precio total − Pagado |
| Estado | "Saldado" o "Debe" |

### `Productos`
| Columna | Descripción |
|---|---|
| Producto | Nombre del producto |
| Precio de venta | Precio al público |
| Costo de producción | Costo de fabricación |
| Stock | Cantidad inicial en stock |

### `usuarios`
| Columna | Descripción |
|---|---|
| usuario | Nombre de usuario |
| password | Contraseña |

### `Movimientos`
| Columna | Descripción |
|---|---|
| Fecha | Fecha del movimiento |
| Tipo | "ganancia" o "costo" |
| Monto | Importe |
| Nota | Descripción opcional |

### `Dashboard`
Hoja con fórmulas de resumen para consulta rápida desde Sheets.

---

## 🚀 Cómo usar

### 1. Clonar el repositorio
```bash
git clone https://github.com/antorugo/dulces-vane.git
cd dulces-vane
```

### 2. Configurar Google Sheets
- Creá un Google Spreadsheet con las 5 hojas mencionadas arriba
- Cargá los headers exactos en cada hoja
- Agregá al menos un usuario en la hoja `usuarios`
- Agregá tus productos en la hoja `Productos` con su stock inicial

### 3. Configurar Apps Script
- En Google Sheets → Extensiones → Apps Script
- Pegá el contenido de `Code.js`
- Implementar → Nueva implementación → Aplicación web
- Ejecutar como: **Yo**
- Quién tiene acceso: **Cualquier persona**
- Copiá la URL generada

### 4. Conectar la app
En `script.js`, reemplazá la URL en la primera línea:
```javascript
const URL = "https://script.google.com/macros/s/...";
```

### 5. Publicar en GitHub Pages
- Subí los archivos a un repositorio público en GitHub
- Settings → Pages → Branch: main → Save
- La app queda disponible en `https://antorugo.github.io/dulces-vane/`

---

## 📱 Instalar como app en el celular

**Android (Chrome):**
1. Abrí el link en Chrome
2. Tres puntitos → "Agregar a pantalla de inicio"

---

## 📁 Estructura de archivos

```
dulces-vane/
├── index.html      # Estructura de la app
├── style.css       # Estilos (diseño mobile-first)
├── script.js       # Lógica de la app y conexión con Apps Scrip
├── manifest.json   # Configuración PWA
├── icon.jpg        # Ícono de la app
└── README.md       # Este archivo
```

---

## 🔐 Seguridad

El acceso está protegido por login. La URL del Apps Script es pública pero sin usuario y contraseña válidos no se puede leer ni escribir ningún dato.

---

## 📌 Notas

- El stock se calcula dinámicamente: `stock inicial (Productos) − unidades vendidas (ventas)`
- Los movimientos de caja (retiros y gastos) se guardan en la hoja `Movimientos`
- La ganancia disponible para retirar descuenta automáticamente los retiros ya registrados
- Si el stock de un producto llega a 0, se deshabilita automáticamente en el formulario de nueva venta

---

*Desarrollado para Dulces Vane 🍰*