(function () {
  const tablaCuerpo = document.querySelector("[data-prestamos-tbody]");
  const tablaPie = document.querySelector("[data-prestamos-tfoot]");
  const estadoContenedor = document.querySelector("[data-prestamos-estado]");
  const avisoContenedor = document.querySelector("[data-prestamos-aviso]");

  if (!tablaCuerpo || !estadoContenedor) return;

  const MAX_RENOVACIONES = 3;
  const DIAS_RENOVACION = 7;
  const MESES_CORTOS = [
    "ene", "feb", "mar", "abr", "may", "jun",
    "jul", "ago", "sep", "oct", "nov", "dic"
  ];

  let estadoCuenta = null;

  function formatearFechaLegible(isoFecha) {
    const partes = String(isoFecha || "").split("-");
    if (partes.length !== 3) return isoFecha || "";
    const anio = Number(partes[0]);
    const mes = Number(partes[1]) - 1;
    const dia = Number(partes[2]);
    const fecha = new Date(Date.UTC(anio, mes, dia));
    if (Number.isNaN(fecha.getTime())) return isoFecha;
    return `${fecha.getUTCDate()} ${MESES_CORTOS[fecha.getUTCMonth()]} ${fecha.getUTCFullYear()}`;
  }

  function sumarDiasISO(isoFecha, dias) {
    const partes = String(isoFecha || "").split("-");
    if (partes.length !== 3) return isoFecha;
    const fecha = new Date(Date.UTC(Number(partes[0]), Number(partes[1]) - 1, Number(partes[2])));
    fecha.setUTCDate(fecha.getUTCDate() + dias);
    return fecha.toISOString().slice(0, 10);
  }

  function evaluarRenovacion(cuenta, prestamo) {
    if (!cuenta || !prestamo) {
      return { permitido: false, motivo: "Datos de préstamo no disponibles." };
    }
    if (cuenta.adeudos) {
      return { permitido: false, motivo: "No disponible: la cuenta registra adeudos." };
    }
    const multas = Number(cuenta.multas) || 0;
    if (multas > 0) {
      return { permitido: false, motivo: `No disponible: multa pendiente ($${multas.toFixed(2)}).` };
    }
    const renovaciones = Number(prestamo.renovaciones) || 0;
    if (renovaciones >= MAX_RENOVACIONES) {
      return { permitido: false, motivo: `Límite alcanzado (${MAX_RENOVACIONES} de ${MAX_RENOVACIONES}).` };
    }
    return { permitido: true, motivo: "" };
  }

  function mostrarAviso(texto) {
    if (!avisoContenedor) return;
    const p = document.createElement("p");
    p.role = "status";
    p.textContent = texto;
    avisoContenedor.replaceChildren(p);
  }

  function mostrarEstado(mensaje, incluirReintentar) {
    const wrapper = document.createElement("div");
    const p = document.createElement("p");
    p.textContent = mensaje;
    wrapper.appendChild(p);

    if (incluirReintentar) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = "Reintentar";
      btn.dataset.reintentarPrestamos = "true";
      wrapper.appendChild(btn);
    }
    estadoContenedor.replaceChildren(wrapper);
  }

  function renderizarPrestamos() {
    if (!estadoCuenta) return;
    const prestamos = Array.isArray(estadoCuenta.prestamos) ? estadoCuenta.prestamos : [];
    const fragmento = document.createDocumentFragment();

    prestamos.forEach((prestamo, indice) => {
      const tr = document.createElement("tr");
      const filaId = `prestamo-${indice + 1}`;
      const renovaciones = Number(prestamo.renovaciones) || 0;
      const evaluacion = evaluarRenovacion(estadoCuenta, prestamo);

      const thTitulo = document.createElement("th");
      thTitulo.scope = "row";
      thTitulo.id = filaId;
      thTitulo.className = "col-fija";
      thTitulo.textContent = prestamo.titulo;
      tr.appendChild(thTitulo);

      const celdas = [
        `e.${prestamo.ejemplar}`,
        formatearFechaLegible(prestamo.prestado),
        formatearFechaLegible(prestamo.devolver),
        `${renovaciones} de ${MAX_RENOVACIONES}`
      ];

      celdas.forEach((texto, idx) => {
        const td = document.createElement("td");
        td.headers = `${filaId} p-col-${idx + 1}`;
        td.textContent = texto;
        tr.appendChild(td);
      });

      const tdAccion = document.createElement("td");
      tdAccion.headers = `${filaId} p-col-5`;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = "Renovar";
      btn.dataset.indice = String(indice);
      btn.disabled = !evaluacion.permitido;
      if (!evaluacion.permitido) {
        btn.title = evaluacion.motivo;
        const spanMotivo = document.createElement("span");
        spanMotivo.className = "motivo-bloqueo";
        spanMotivo.textContent = ` ${evaluacion.motivo}`;
        tdAccion.appendChild(btn);
        tdAccion.appendChild(spanMotivo);
      } else {
        tdAccion.appendChild(btn);
      }

      tr.appendChild(tdAccion);
      fragmento.appendChild(tr);
    });

    tablaCuerpo.replaceChildren(fragmento);

    if (tablaPie) {
      const trPie = document.createElement("tr");
      const thTotal = document.createElement("th");
      thTotal.scope = "row";
      thTotal.colSpan = 6;
      thTotal.textContent = `Total de préstamos: ${prestamos.length}`;
      trPie.appendChild(thTotal);
      tablaPie.replaceChildren(trPie);
    }
  }

  tablaCuerpo.addEventListener("click", (evento) => {
    const boton = evento.target.closest("button[data-indice]");
    if (!boton || !estadoCuenta) return;

    const indice = Number(boton.dataset.indice);
    const prestamo = estadoCuenta.prestamos[indice];
    if (!prestamo) return;

    const primeraEvaluacion = evaluarRenovacion(estadoCuenta, prestamo);
    if (!primeraEvaluacion.permitido) {
      mostrarAviso(primeraEvaluacion.motivo);
      renderizarPrestamos();
      return;
    }

    const segundaEvaluacion = evaluarRenovacion(estadoCuenta, prestamo);
    if (!segundaEvaluacion.permitido) {
      mostrarAviso(segundaEvaluacion.motivo);
      renderizarPrestamos();
      return;
    }

    prestamo.renovaciones = (Number(prestamo.renovaciones) || 0) + 1;
    prestamo.devolver = sumarDiasISO(prestamo.devolver, DIAS_RENOVACION);

    renderizarPrestamos();
    mostrarAviso(
      `Renovaste «${prestamo.titulo}». Nueva fecha de devolución: ${formatearFechaLegible(prestamo.devolver)}.`
    );
  });

  estadoContenedor.addEventListener("click", (evento) => {
    if (evento.target.closest("[data-reintentar-prestamos]")) {
      cargarCuenta();
    }
  });

  async function cargarCuenta() {
    mostrarEstado("Cargando préstamos...", false);
    try {
      const respuesta = await fetch("data/cuenta.json", { cache: "no-store" });
      if (!respuesta.ok) {
        throw new Error(`HTTP ${respuesta.status}`);
      }
      estadoCuenta = await respuesta.json();
      renderizarPrestamos();
      estadoContenedor.replaceChildren();
    } catch (error) {
      tablaCuerpo.replaceChildren();
      mostrarEstado("No se pudieron cargar los préstamos.", true);
    }
  }

  cargarCuenta();
})();
