
const URL = "https://script.google.com/macros/s/AKfycbwYcpQf2meaLXccAE-yF-tUDGT2h83A-qJnlFSKQ4zVJ6_eojiOVaKpX9v0ftrL7LDP/exec";
// ─── INICIO ──────────────────────────────────────────────────────────────────

window.onload = function () {
  if (localStorage.getItem("usuario")) {
    mostrarApp();
  }
};

// ─── LOGIN / SESIÓN ──────────────────────────────────────────────────────────

function login() {
  const usuario  = document.getElementById("usuario").value.trim();
  const password = document.getElementById("password").value.trim();
  const errEl    = document.getElementById("error-login");

  if (!usuario || !password) {
    errEl.textContent = "Completá usuario y contraseña";
    return;
  }

  const btn = document.querySelector("#seccion-login .btn-primary");
  btn.textContent = "Ingresando...";
  btn.disabled = true;
  errEl.textContent = "";

  fetch(URL, {
    method: "POST",
    body: JSON.stringify({ action: "login", usuario, password })
  })
  .then(res => res.json())
  .then(data => {
    if (data.mensaje === "Login correcto") {
      localStorage.setItem("usuario", usuario);
      mostrarApp();
    } else {
      errEl.textContent = "Usuario o contraseña incorrectos";
      btn.textContent = "Ingresar";
      btn.disabled = false;
    }
  })
  .catch(() => {
    errEl.textContent = "Error de conexión. Intentá de nuevo.";
    btn.textContent = "Ingresar";
    btn.disabled = false;
  });
}

function cerrarSesion() {
  localStorage.removeItem("usuario");
  document.getElementById("app").style.display = "none";
  document.getElementById("seccion-login").style.display = "flex";
}

function mostrarApp() {
  document.getElementById("seccion-login").style.display = "none";
  document.getElementById("app").style.display = "flex";
  cargarProductosSelect();
  cargarVentas();
}

// ─── NAVEGACIÓN ──────────────────────────────────────────────────────────────

function cambiarSeccion(nombre, btn) {
  // Ocultar todas las secciones
  document.querySelectorAll(".seccion").forEach(s => s.classList.remove("activa"));
  document.querySelectorAll(".nav-item").forEach(b => b.classList.remove("activo"));

  // Mostrar la elegida
  document.getElementById("sec-" + nombre).classList.add("activa");
  btn.classList.add("activo");

  // Cargar datos según sección
  if (nombre === "ventas")  cargarVentas();
  if (nombre === "costos")  cargarDashboard();
  if (nombre === "stock")   cargarStock();
  if (nombre === "caja")    cargarCaja();
}

// ─── PRODUCTOS (select y precio automático) ──────────────────────────────────

let catalogoProductos = []; // guardamos la lista para usarla en el formulario

function cargarProductosSelect() {
  fetch(`${URL}?accion=productos`)
    .then(res => res.json())
    .then(data => {
      catalogoProductos = data;
      const sel = document.getElementById("producto");
      sel.innerHTML = '<option value="">— Elegí un producto —</option>';

      data.forEach(p => {
        const nombre = p["Producto"] || "";
        const precio = p["Precio de venta"] || 0;
        const stock  = Number(p["Stock"]) || 0;
        const opt    = document.createElement("option");
        opt.value          = nombre;
        opt.dataset.precio = precio;
        opt.dataset.stock  = stock;

        if (stock <= 0) {
          opt.disabled     = true;
          opt.textContent  = `${nombre} (sin stock)`;
          opt.style.color  = "#bbb";
        } else {
          opt.textContent  = `${nombre} — ${stock} disponibles`;
        }

        sel.appendChild(opt);
      });

      // Mismo select para el panel editar
      const selEdit = document.getElementById("edit-producto");
      if (selEdit) {
        selEdit.innerHTML = '<option value="">— Elegí un producto —</option>';
        data.forEach(p => {
          const nombre = p["Producto"] || "";
          const precio = p["Precio de venta"] || 0;
          const stock  = Number(p["Stock"]) || 0;
          const opt    = document.createElement("option");
          opt.value          = nombre;
          opt.dataset.precio = precio;
          opt.dataset.stock  = stock;
          opt.textContent    = stock <= 0 ? `${nombre} (sin stock)` : `${nombre} — ${stock} disponibles`;
          if (stock <= 0) opt.disabled = true;
          selEdit.appendChild(opt);
        });
      }
    })
    .catch(() => {
      document.getElementById("producto").innerHTML =
        '<option value="">Error al cargar productos</option>';
    });
}

// Cuando cambia el producto o la cantidad → actualizar precio y preview
document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("producto").addEventListener("change", actualizarPreview);
  document.getElementById("cantidad").addEventListener("input",  actualizarPreview);
  document.getElementById("pagado").addEventListener("input",    actualizarPreview);
});

function actualizarPreview() {
  const sel      = document.getElementById("producto");
  const opt      = sel.options[sel.selectedIndex];
  const precio   = Number(opt?.dataset?.precio) || 0;
  const cantidad = Number(document.getElementById("cantidad").value) || 0;
  const pagado   = Number(document.getElementById("pagado").value)   || 0;
  const total    = precio * cantidad;
  const debe     = total - pagado;

  // Poner precio readonly
  document.getElementById("precio").value = precio || "";

  const preview = document.getElementById("precio-preview");
  if (precio > 0 && cantidad > 0) {
    preview.style.display = "flex";
    document.getElementById("preview-total").textContent = "$" + total.toLocaleString("es-AR");
    const estadoEl = document.getElementById("preview-estado");
    if (debe <= 0) {
      estadoEl.textContent = "Saldado";
      estadoEl.className = "badge badge-saldado";
    } else {
      estadoEl.textContent = "Debe $" + debe.toLocaleString("es-AR");
      estadoEl.className = "badge badge-debe";
    }
  } else {
    preview.style.display = "none";
  }
}

// ─── CREAR VENTA ─────────────────────────────────────────────────────────────

function crear() {
  const cliente  = document.getElementById("cliente").value.trim();
  const producto = document.getElementById("producto").value;
  const cantidad = document.getElementById("cantidad").value;
  const precio   = document.getElementById("precio").value;
  const pagado   = document.getElementById("pagado").value || "0";

  if (!cliente || !producto || !cantidad) {
    alert("Completá cliente, producto y cantidad");
    return;
  }

  const btn = document.querySelector("#sec-ventas .btn-primary");
  btn.textContent = "Guardando...";
  btn.disabled = true;
// Validar stock antes de crear
  const selProd  = document.getElementById("producto");
  const optSel   = selProd.options[selProd.selectedIndex];
  const stockDisp = Number(optSel?.dataset?.stock) || 0;
  const cantPedida = Number(cantidad);
  if (cantPedida > stockDisp) {
    alert(`Stock insuficiente. Solo hay ${stockDisp} unidades de ${producto}.`);
    return;
  }
  fetch(URL, {
    method: "POST",
    body: JSON.stringify({ action: "create", cliente, producto, cantidad, precio, pagado })
  })
  .then(res => res.json())
  .then(() => {
    // Limpiar formulario
    document.getElementById("cliente").value  = "";
    document.getElementById("producto").value = "";
    document.getElementById("cantidad").value = "";
    document.getElementById("precio").value   = "";
    document.getElementById("pagado").value   = "";
    document.getElementById("precio-preview").style.display = "none";
    btn.textContent = "Registrar venta";
    btn.disabled = false;
    cargarVentas();
  })
  .catch(() => {
    alert("Error al guardar. Intentá de nuevo.");
    btn.textContent = "Registrar venta";
    btn.disabled = false;
  });
}

// ─── CARGAR VENTAS ───────────────────────────────────────────────────────────

function cargarVentas() {
  const contenedor = document.getElementById("lista-ventas");
  contenedor.innerHTML = '<div class="loading-msg">Cargando ventas...</div>';

  fetch(`${URL}?accion=ventas`)
    .then(res => res.json())
    .then(data => {
      if (!data.length) {
        contenedor.innerHTML = '<div class="loading-msg">No hay ventas registradas aún</div>';
        return;
      }

      contenedor.innerHTML = "";
      // Mostrar las más recientes primero
      [...data].reverse().forEach(item => {
        const total  = Number(item["Precio total"] || item["Precio"] || 0);
        const estado = item["Estado"] || "Saldado";
        const debe   = Number(item["Debe"] || 0);
        const fecha  = item["Fecha"] ? new Date(item["Fecha"]).toLocaleDateString("es-AR") : "";

        const div = document.createElement("div");
        div.className = "venta-item";
        div.innerHTML = `
          <div class="venta-top">
            <span class="venta-cliente">${item.Cliente || "—"}</span>
            <span class="venta-total">$${total.toLocaleString("es-AR")}</span>
          </div>
          <div class="venta-detalle">
            ${item.Producto} · x${item.Cantidad} · ${fecha}
          </div>
          <div class="venta-footer">
            <span class="badge ${estado === 'Saldado' ? 'badge-saldado' : 'badge-debe'}">
              ${estado === 'Saldado' ? 'Saldado' : 'Debe $' + debe.toLocaleString("es-AR")}
            </span>
            <div class="venta-acciones">
              <button class="btn-accion" onclick="editar(${item.ID})">Editar</button>
              <button class="btn-accion del" onclick="eliminar(${item.ID})">Eliminar</button>
            </div>
          </div>
        `;
        contenedor.appendChild(div);
      });
    })
    .catch(() => {
      contenedor.innerHTML = '<div class="loading-msg">Error al cargar ventas</div>';
    });
}

// ─── ELIMINAR ────────────────────────────────────────────────────────────────

function eliminar(id) {
  if (!confirm("¿Eliminar esta venta?")) return;
  fetch(URL, {
    method: "POST",
    body: JSON.stringify({ action: "delete", id })
  }).then(() => cargarVentas());
}

// ─── EDITAR ──────────────────────────────────────────────────────────────────

// ─── EDITAR ──────────────────────────────────────────────────────────────────

function editar(id) {
  // Buscar los datos de la venta en los ya cargados
  fetch(`${URL}?accion=ventas`)
    .then(res => res.json())
    .then(data => {
      const item = data.find(v => String(v.ID) === String(id));
      if (!item) { alert("No se encontró la venta"); return; }

      // Llenar campos con los datos actuales
      document.getElementById("edit-id").value       = item.ID;
      document.getElementById("edit-cliente").value  = item.Cliente  || "";
      document.getElementById("edit-cantidad").value = item.Cantidad || "";
      document.getElementById("edit-pagado").value   = item.Pagado   || "";

      // Llenar select de productos y marcar el actual
      const sel = document.getElementById("edit-producto");
      sel.innerHTML = "";
      catalogoProductos.forEach(p => {
        const nombre = p["Producto"] || "";
        const opt = document.createElement("option");
        opt.value = nombre;
        opt.dataset.precio = p["Precio de venta"] || 0;
        opt.textContent = nombre;
        if (nombre === item.Producto) opt.selected = true;
        sel.appendChild(opt);
      });

      actualizarPreviewEdit();
      abrirEditar();
    })
    .catch(() => alert("Error al cargar la venta"));
}

function abrirEditar() {
  const panel = document.getElementById("sec-editar");
  panel.style.display = "flex";
  // Listeners del preview (se agregan una sola vez usando flag)
  if (!panel.dataset.listeners) {
    document.getElementById("edit-producto").addEventListener("change", actualizarPreviewEdit);
    document.getElementById("edit-cantidad").addEventListener("input",  actualizarPreviewEdit);
    document.getElementById("edit-pagado").addEventListener("input",    actualizarPreviewEdit);
    panel.dataset.listeners = "true";
  }
}

function cerrarEditar() {
  const panel = document.getElementById("sec-editar");
  panel.style.animation = "none";
  panel.style.transition = "transform 0.2s ease, opacity 0.2s ease";
  panel.style.transform = "translateX(100%)";
  panel.style.opacity = "0";
  setTimeout(() => {
    panel.style.display  = "none";
    panel.style.transform = "";
    panel.style.opacity   = "";
  }, 200);
}

function actualizarPreviewEdit() {
  const sel      = document.getElementById("edit-producto");
  const opt      = sel.options[sel.selectedIndex];
  const precio   = Number(opt?.dataset?.precio) || 0;
  const cantidad = Number(document.getElementById("edit-cantidad").value) || 0;
  const pagado   = Number(document.getElementById("edit-pagado").value)   || 0;
  const total    = precio * cantidad;
  const debe     = total - pagado;

  document.getElementById("edit-precio").value = precio || "";

  const preview = document.getElementById("edit-preview");
  if (precio > 0 && cantidad > 0) {
    preview.style.display = "flex";
    document.getElementById("edit-preview-total").textContent = "$" + total.toLocaleString("es-AR");
    const estadoEl = document.getElementById("edit-preview-estado");
    if (debe <= 0) {
      estadoEl.textContent = "Saldado";
      estadoEl.className   = "badge badge-saldado";
    } else {
      estadoEl.textContent = "Debe $" + debe.toLocaleString("es-AR");
      estadoEl.className   = "badge badge-debe";
    }
  } else {
    preview.style.display = "none";
  }
}

function guardarEdicion() {
  const id       = document.getElementById("edit-id").value;
  const cliente  = document.getElementById("edit-cliente").value.trim();
  const producto = document.getElementById("edit-producto").value;
  const cantidad = document.getElementById("edit-cantidad").value;
  const precio   = document.getElementById("edit-precio").value;
  const pagado   = document.getElementById("edit-pagado").value || "0";

  if (!cliente || !producto || !cantidad) {
    alert("Completá todos los campos");
    return;
  }

  const btn = document.querySelector("#sec-editar .btn-primary");
  btn.textContent = "Guardando...";
  btn.disabled    = true;

  fetch(URL, {
    method: "POST",
    body: JSON.stringify({ action: "update", id, cliente, producto, cantidad, precio, pagado })
  })
  .then(() => {
    cerrarEditar();
    cargarVentas();
    btn.textContent = "Guardar cambios";
    btn.disabled    = false;
  })
  .catch(() => {
    alert("Error al guardar");
    btn.textContent = "Guardar cambios";
    btn.disabled    = false;
  });
}

// ─── DASHBOARD (costos y ganancias) ─────────────────────────────────────────

function cargarDashboard() {
  fetch(`${URL}?accion=dashboard`)
    .then(res => res.json())
    .then(data => {
      const r = data.resumen || {};
      setText("d-recaudado",   "$" + fmt(r.totalRecaudado));
      setText("d-costo",       "$" + fmt(r.totalCosto));
      setText("d-ganancia",    "$" + fmt(r.ganancia));
      setText("d-cant-ventas", r.cantVentas || 0);

      // Por producto
      const cont = document.getElementById("lista-por-producto");
      cont.innerHTML = "";
      const pp = data.porProducto || {};
      const maxRec = Math.max(...Object.values(pp).map(p => p.recaudado), 1);

      Object.entries(pp).forEach(([nombre, vals]) => {
        const margen = vals.recaudado > 0
          ? Math.round((vals.ganancia / vals.recaudado) * 100)
          : 0;
        const pct = Math.round((vals.recaudado / maxRec) * 100);

        const div = document.createElement("div");
        div.className = "prod-item";
        div.innerHTML = `
          <div class="prod-top">
            <span class="prod-nombre">${nombre}</span>
            <span class="prod-margen">${margen}% margen</span>
          </div>
          <div class="prod-datos">
            <span>${vals.unidades} unidades</span>
            <span>Recaudado: $${fmt(vals.recaudado)}</span>
            <span>Ganancia: $${fmt(vals.ganancia)}</span>
          </div>
          <div class="barra-bg">
            <div class="barra-fill" style="width:${pct}%"></div>
          </div>
        `;
        cont.appendChild(div);
      });

      if (!Object.keys(pp).length) {
        cont.innerHTML = '<div class="loading-msg">Sin datos por producto aún</div>';
      }
    })
    .catch(() => {
      ["d-recaudado","d-costo","d-ganancia","d-cant-ventas"].forEach(id =>
        setText(id, "—")
      );
    });
}

// ─── STOCK ───────────────────────────────────────────────────────────────────

function cargarStock() {
  fetch(`${URL}?accion=dashboard`)
    .then(res => res.json())
    .then(data => {
      const pp   = data.porProducto || {};
      const cont = document.getElementById("lista-stock");
      const alertaCont = document.getElementById("alerta-stock");
      cont.innerHTML = "";
      alertaCont.innerHTML = "";

      const colores = ["#D4537E","#EF9F27","#534AB7","#1D9E75","#378ADD","#C25E2E"];
      const alertas = [];
      let i = 0;

      Object.entries(pp).forEach(([nombre, vals]) => {
        const stockActual = vals.stockActual ?? vals.unidades ?? 0; // ← usa stockActual
        const stockInicial = stockActual + (vals.unidades || 0);    // para la barra
        const pct  = stockInicial > 0
          ? Math.min(Math.round((stockActual / stockInicial) * 100), 100)
          : 0;
        const color = colores[i % colores.length];
        const bajo  = stockActual <= 5;
        if (bajo) alertas.push(nombre);

        const div = document.createElement("div");
        div.className = "stock-item";
        div.innerHTML = `
          <div class="stock-top">
            <div class="stock-info">
              <div class="stock-dot" style="background:${color}"></div>
              <span class="stock-nombre">${nombre}</span>
            </div>
            <span class="stock-unidades" style="color:${bajo ? 'var(--rojo)' : 'var(--texto)'}">
              ${stockActual} u. ${bajo ? "⚠" : ""}
            </span>
          </div>
          <div class="barra-bg">
            <div class="barra-fill" style="width:${pct}%; background:${color}"></div>
          </div>
        `;
        cont.appendChild(div);
        i++;
      });

      if (!Object.keys(pp).length) {
        cont.innerHTML = '<div class="loading-msg">Sin datos de stock aún</div>';
      }

      if (alertas.length) {
        alertaCont.innerHTML = `
          <div class="alerta-bajo">
            ⚠ Stock bajo: ${alertas.join(", ")}
          </div>
        `;
      }
    });
}



// ─── CAJA ────────────────────────────────────────────────────────────────────

let todosLosDeudores = []; // para el filtro

function cargarCaja() {
  Promise.all([
    fetch(`${URL}?accion=dashboard`).then(r => r.json()),
    fetch(`${URL}?accion=movimientos`).then(r => r.json())
  ])
  .then(([data, movimientos]) => {
    const c = data.caja || {};
    setText("c-recaudado",  "$" + fmt(c.totalRecaudado));
    setText("c-pagado",     "$" + fmt(c.totalPagado));
    setText("c-debe",       "$" + fmt(c.totalDebe));
    setText("c-reserva",    "$" + fmt(c.reservaReponer));
    setText("c-disponible", "$" + fmt(c.disponibleRetirar));

    renderizarMovimientos(movimientos, c.totalRetirado, c.totalGastado, c.gananciaParaRetirar, c.costoRestante);

    todosLosDeudores = (data.deudores || []).filter(d => d.debe > 0);
    renderizarDeudores(todosLosDeudores);
  })
  .catch(() => {
    ["c-recaudado","c-pagado","c-debe","c-reserva","c-disponible"]
      .forEach(id => setText(id, "—"));
  });
}
function renderizarDeudores(lista) {
  const cont = document.getElementById("lista-deudores");
  cont.innerHTML = "";

  if (!lista.length) {
    cont.innerHTML = '<div class="sin-deudores">🎉 Sin deudas pendientes</div>';
    return;
  }

  lista.forEach(d => {
    const div = document.createElement("div");
    div.className = "deudor-item";
    div.innerHTML = `
      <div>
        <div class="deudor-nombre">${d.cliente}</div>
        <div style="font-size:11px;color:var(--gris-texto);">ID venta: ${d.id}</div>
      </div>
      <div style="display:flex;align-items:center;gap:8px;">
        <span class="deudor-monto">$${fmt(d.debe)}</span>
        <button class="btn-pagar" onclick="abrirPagarDeuda('${d.id}','${d.cliente}',${d.debe})" title="Registrar pago">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
        </button>
      </div>
    `;
    cont.appendChild(div);
  });
}

function filtrarDeudores() {
  const q = document.getElementById("buscador-deudores").value.toLowerCase().trim();
  const filtrados = todosLosDeudores.filter(d =>
    d.cliente.toLowerCase().includes(q)
  );
  renderizarDeudores(filtrados);
}

// ─── PANEL PAGAR DEUDA ───────────────────────────────────────────────────────

function abrirPagarDeuda(id, cliente, debe) {
  // Crear el panel dinámicamente si no existe
  let panel = document.getElementById("panel-pagar");
  if (!panel) {
    panel = document.createElement("div");
    panel.id = "panel-pagar";
    panel.className = "panel-pagar";
    document.querySelector(".phone-frame").appendChild(panel);
  }

  panel.innerHTML = `
    <div class="panel-header">
      <button class="btn-cerrar-panel" onclick="cerrarPagarDeuda()">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
      </button>
      <span class="card-titulo" style="color:white;">Registrar pago</span>
      <div style="width:32px;"></div>
    </div>
    <div class="panel-body">
      <div style="background:var(--blanco);border-radius:14px;padding:16px;margin-bottom:16px;border:0.5px solid var(--crema-borde);">
        <div style="font-size:12px;color:var(--gris-texto);margin-bottom:4px;">Cliente</div>
        <div style="font-size:16px;font-weight:500;">${cliente}</div>
        <div style="font-size:12px;color:var(--rojo);margin-top:6px;">Deuda actual: <strong>$${fmt(debe)}</strong></div>
      </div>

      <div class="campo-grupo">
        <label>¿Cuánto paga ahora?</label>
        <input id="pago-monto" type="number" placeholder="$0" max="${debe}" />
      </div>

      <div id="pago-preview" style="display:none;" class="precio-preview">
        <span>Queda por pagar: <strong id="pago-resta" style="color:var(--rojo);">$0</strong></span>
        <span id="pago-estado" class="badge"></span>
      </div>

      <button class="btn-primary" onclick="guardarPago('${id}', ${debe})">Confirmar pago</button>
    </div>
  `;

  // Preview en tiempo real
  panel.querySelector("#pago-monto").addEventListener("input", () => {
    const monto  = Number(panel.querySelector("#pago-monto").value) || 0;
    const resta  = debe - monto;
    const prev   = panel.querySelector("#pago-preview");
    const restaEl = panel.querySelector("#pago-resta");
    const estadoEl = panel.querySelector("#pago-estado");

    if (monto > 0) {
      prev.style.display = "flex";
      restaEl.textContent = "$" + fmt(Math.max(resta, 0));
      if (resta <= 0) {
        estadoEl.textContent = "Saldado ✓";
        estadoEl.className = "badge badge-saldado";
      } else {
        estadoEl.textContent = "Queda deuda";
        estadoEl.className = "badge badge-debe";
      }
    } else {
      prev.style.display = "none";
    }
  });

  panel.style.display = "flex";
}

function cerrarPagarDeuda() {
  const panel = document.getElementById("panel-pagar");
  if (!panel) return;
  panel.style.transition = "transform 0.2s ease, opacity 0.2s ease";
  panel.style.transform = "translateX(100%)";
  panel.style.opacity = "0";
  setTimeout(() => {
    panel.style.display = "none";
    panel.style.transform = "";
    panel.style.opacity = "";
  }, 200);
}

function guardarPago(id, debeActual) {
  const montoPagado = Number(document.getElementById("pago-monto").value) || 0;
  if (montoPagado <= 0) { alert("Ingresá un monto válido"); return; }

  const btn = document.querySelector("#panel-pagar .btn-primary");
  btn.textContent = "Guardando...";
  btn.disabled = true;

  // Primero traemos la venta completa para sumar el pago al pagado anterior
  fetch(`${URL}?accion=ventas`)
    .then(res => res.json())
    .then(data => {
      const item = data.find(v => String(v.ID) === String(id));
      if (!item) throw new Error("Venta no encontrada");

      const pagadoAnterior = Number(item.Pagado) || 0;
      const nuevoPagado    = pagadoAnterior + montoPagado;

      return fetch(URL, {
        method: "POST",
        body: JSON.stringify({
          action:   "update",
          id:       item.ID,
          cliente:  item.Cliente,
          producto: item.Producto,
          cantidad: item.Cantidad,
          precio:   item.Precio,
          pagado:   nuevoPagado
        })
      });
    })
    .then(() => {
      cerrarPagarDeuda();
      cargarCaja(); // refresca lista y totales
      btn.textContent = "Confirmar pago";
      btn.disabled = false;
    })
    .catch(err => {
      alert("Error al guardar: " + err.message);
      btn.textContent = "Confirmar pago";
      btn.disabled = false;
    });
}
// ─── MOVIMIENTOS DE CAJA (Google Sheets) ────────────────────────────────────

function renderizarMovimientos(movimientos, totalRetirado, totalGastado, gananciaParaRetirar, costoRestante) {
  const cont = document.getElementById("lista-movimientos");
  setText("m-retirado",         "$" + fmt(totalRetirado      || 0));
  setText("m-gastado",          "$" + fmt(totalGastado       || 0));
  setText("m-ganancia-retirar", "$" + fmt(gananciaParaRetirar || 0));
  setText("m-costo-restante",   "$" + fmt(costoRestante       || 0));
  const aviso = document.getElementById("aviso-sin-fondos");
  if (aviso) aviso.style.display = (gananciaParaRetirar <= 0) ? "flex" : "none";

  if (!movimientos || !movimientos.length) {
    cont.innerHTML = '<div class="loading-msg" style="padding:10px 0;">Sin movimientos aún</div>';
    return;
  }

  cont.innerHTML = "";
  [...movimientos].reverse().forEach(m => {
    const fecha     = m["Fecha"] ? new Date(m["Fecha"]).toLocaleDateString("es-AR") : "";
    const tipo      = String(m["Tipo"] || m["tipo"] || "").trim();
    const monto     = Number(m["Monto"] || m["monto"] || 0);
    const nota      = m["Nota"] || m["nota"] || "";
    const fechaISO  = m["Fecha"] ? new Date(m["Fecha"]).toISOString() : "";

    const div = document.createElement("div");
    div.className = "mov-item";
    div.innerHTML = `
      <div class="mov-izq">
        <span class="mov-tipo" style="color:${tipo === 'ganancia' ? 'var(--verde)' : 'var(--rojo)'}">
          ${tipo === 'ganancia' ? '↑ Retiro ganancia' : '↓ Gasto insumos'}
        </span>
        ${nota ? `<span class="mov-nota">${nota}</span>` : ""}
        <span class="mov-fecha">${fecha}</span>
      </div>
      <div class="mov-der">
        <span class="${tipo === 'ganancia' ? 'mov-monto-ganancia' : 'mov-monto-costo'}">
          $${fmt(monto)}
        </span>
        <button class="btn-eliminar-mov"
          onclick="eliminarMovimiento('${fechaISO}','${tipo}',${monto})"
          title="Eliminar">✕</button>
      </div>
    `;
    cont.appendChild(div);
  });
}

function eliminarMovimiento(fecha, tipo, monto) {
  if (!confirm("¿Eliminar este movimiento?")) return;
  fetch(URL, {
    method: "POST",
    body: JSON.stringify({ action: "eliminarMovimiento", fecha, tipo, monto })
  })
  .then(() => cargarCaja())
  .catch(() => alert("Error al eliminar"));
}

function confirmarMovimiento(tipo) {
  const monto = Number(document.getElementById("mov-monto").value) || 0;
  const nota  = document.getElementById("mov-nota").value.trim();

  if (monto <= 0) { alert("Ingresá un monto válido"); return; }

  const btn = document.querySelector("#panel-movimiento .btn-primary");
  btn.textContent = "Guardando...";
  btn.disabled = true;

  fetch(URL, {
    method: "POST",
    body: JSON.stringify({ action: "movimiento", tipo, monto, nota })
  })
  .then(() => {
    cerrarMovimiento();
    cargarCaja();
    btn.textContent = "Confirmar";
    btn.disabled = false;
  })
  .catch(() => {
    alert("Error al guardar");
    btn.textContent = "Confirmar";
    btn.disabled = false;
  });
}
// ─── PANEL MOVIMIENTO ────────────────────────────────────────────────────────

function abrirMovimiento(tipo) {
  let panel = document.getElementById("panel-movimiento");
  if (!panel) {
    panel = document.createElement("div");
    panel.id = "panel-movimiento";
    panel.className = "panel-movimiento";
    document.querySelector(".phone-frame").appendChild(panel);
  }

  const titulo      = tipo === "ganancia" ? "Retirar ganancia" : "Registrar gasto";
  const colorBtn    = tipo === "ganancia" ? "var(--verde)"     : "var(--rojo)";
  const label       = tipo === "ganancia" ? "¿Cuánto retirás?" : "¿Cuánto gastaste?";
  const placeholder = tipo === "ganancia" ? "Ej: retiro semanal" : "Ej: harina, azúcar";

  panel.innerHTML = `
    <div class="panel-header">
      <button class="btn-cerrar-panel" onclick="cerrarMovimiento()">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
      </button>
      <span class="card-titulo" style="color:white;">${titulo}</span>
      <div style="width:32px;"></div>
    </div>
    <div class="panel-body">

      <div class="campo-grupo">
        <label>${label}</label>
        <input id="mov-monto" type="number" placeholder="$0" />
      </div>

      <div class="campo-grupo">
        <label>Nota (opcional)</label>
        <input id="mov-nota" type="text" placeholder="${placeholder}" />
      </div>

      <div id="mov-aviso" style="display:none;" class="aviso-sin-fondos">
        ⚠ El monto supera el disponible en caja
      </div>

      <button class="btn-primary" style="background:${colorBtn}; margin-top:8px;"
        onclick="confirmarMovimiento('${tipo}')">
        Confirmar
      </button>
    </div>
  `;

  // Validar disponible en tiempo real solo para retiros de ganancia
  panel.querySelector("#mov-monto").addEventListener("input", () => {
    if (tipo !== "ganancia") return;
    const dispEl  = document.getElementById("c-disponible");
    const dispTxt = dispEl ? dispEl.textContent.replace(/\$/g, "").replace(/\./g, "").replace(",", ".") : "0";
    const disponible = parseFloat(dispTxt) || 0;
    const monto      = Number(panel.querySelector("#mov-monto").value) || 0;
    const aviso      = panel.querySelector("#mov-aviso");
    aviso.style.display = monto > disponible ? "flex" : "none";
  });

  panel.style.display = "flex";
}

function cerrarMovimiento() {
  const panel = document.getElementById("panel-movimiento");
  if (!panel) return;
  panel.style.transition = "transform 0.2s ease, opacity 0.2s ease";
  panel.style.transform  = "translateX(100%)";
  panel.style.opacity    = "0";
  setTimeout(() => {
    panel.style.display   = "none";
    panel.style.transform = "";
    panel.style.opacity   = "";
  }, 200);
}
// ─── HELPERS ─────────────────────────────────────────────────────────────────

function setText(id, val) {
  const el = document.getElementById(id);
  if (el) el.textContent = val;
}

function fmt(n) {
  return (Number(n) || 0).toLocaleString("es-AR");
}