(function () {
  const contenedor = document.querySelector("[data-menu-contenedor]");
  if (!contenedor) return;

  const paginaActual = (window.location.pathname.split("/").pop() || "index.html").toLowerCase();

  function marcarActual(raiz) {
    const enlaces = raiz.querySelectorAll("a[href]");
    enlaces.forEach((enlace) => {
      const href = (enlace.getAttribute("href") || "").toLowerCase();
      if (href === paginaActual) {
        enlace.setAttribute("aria-current", "page");
        enlace.classList.add("activo");
      } else {
        enlace.removeAttribute("aria-current");
        enlace.classList.remove("activo");
      }
    });
  }

  function renderizarRespaldo() {
    const nav = document.createElement("nav");
    nav.setAttribute("aria-label", "Navegación de respaldo");

    const ul = document.createElement("ul");
    const items = [
      { href: "index.html", texto: "Inicio" },
      { href: "catalogo.html", texto: "Catálogo y préstamos" },
      { href: "prestamo.html", texto: "Solicitar préstamo" },
      { href: "creditos.html", texto: "Créditos" }
    ];

    items.forEach((item) => {
      const li = document.createElement("li");
      const a = document.createElement("a");
      a.href = item.href;
      a.textContent = item.texto;
      li.appendChild(a);
      ul.appendChild(li);
    });

    nav.appendChild(ul);
    marcarActual(nav);
    contenedor.replaceChildren(nav);
  }

  async function cargarMenu() {
    try {
      const respuesta = await fetch("menu.html", { cache: "no-store" });
      if (!respuesta.ok) {
        throw new Error(`HTTP ${respuesta.status}`);
      }
      const htmlTexto = await respuesta.text();
      const parser = new DOMParser();
      const doc = parser.parseFromString(htmlTexto, "text/html");
      const nav = doc.querySelector("nav");

      if (!nav) {
        throw new Error("Menú sin elemento nav");
      }

      const importado = document.importNode(nav, true);
      marcarActual(importado);
      contenedor.replaceChildren(importado);
    } catch (error) {
      renderizarRespaldo();
    }
  }

  cargarMenu();
})();
