// js/main.js

// 1. IMPORTACIONES

import {
  initSearch,
  cerrarCajita,
  abrirResultadoPorIndice,
  cerrarModalHerramientas,
} from "./bible/search.js";
import {
  abrirAntiguoTestamento,
  abrirNuevoTestamento,
} from "./bible/reader.js";
import { ejecutarLecturaVoz } from "./bible/audio.js";
import {
  aplicarSubrayadosCapitulo,
  initBoxesEvents,
  cerrarPanelPorCompleto,
} from "./bible/boxes.js";
import { cargarEstadoAnimo } from "./core/moods.js";
import { cambiarIdioma, obtenerIdiomaInicial } from "./core/i18n.js";
import {
  cambiarTamanio,
  actualizarIndicadorVisual,
  initUI,
  comenzarExperiencia,
  changeScreen,
  redirigir,
  abrirPasoEmaus,
  abrirPeldaño,
} from "./core/ui.js";
import { initChatEvents, devolverFocoPC } from "./assistant/chat.js";
import {
  manejarCaminoRazon,
  manejarCaminoTrinidad,
  manejarCaminoAlma,
  manejarCaminoPascua,
  manejarCaminoDobleNaturaleza,
  leerTextoDirecto,
  construirRespuestaCatequesis,
} from "./assistant/engine.js";

// 2. EXPOSICIÓN GLOBAL A WINDOW
window.abrirAntiguoTestamento = abrirAntiguoTestamento;
window.abrirNuevoTestamento = abrirNuevoTestamento;
window.ejecutarLecturaVoz = ejecutarLecturaVoz;
window.aplicarSubrayadosCapitulo = aplicarSubrayadosCapitulo;
window.cerrarPanelPorCompleto = cerrarPanelPorCompleto;
window.cargarEstadoAnimo = cargarEstadoAnimo;
window.cambiarIdioma = cambiarIdioma;
window.cerrarCajita = cerrarCajita;
window.abrirResultadoPorIndice = abrirResultadoPorIndice;
window.cerrarModalHerramientas = cerrarModalHerramientas;
window.cambiarTamanio = cambiarTamanio;
window.actualizarIndicadorVisual = actualizarIndicadorVisual;
window.comenzarExperiencia = comenzarExperiencia;
window.changeScreen = changeScreen;
window.redirigir = redirigir;
window.abrirPasoEmaus = abrirPasoEmaus;
window.abrirPeldaño = abrirPeldaño;
window.manejarCaminoRazon = manejarCaminoRazon;
window.manejarCaminoTrinidad = manejarCaminoTrinidad;
window.manejarCaminoAlma = manejarCaminoAlma;
window.manejarCaminoPascua = manejarCaminoPascua;
window.manejarCaminoDobleNaturaleza = manejarCaminoDobleNaturaleza;
window.leerTextoDirecto = leerTextoDirecto;
window.construirRespuestaCatequesis = construirRespuestaCatequesis;
window.devolverFocoPC = devolverFocoPC;
window.obtenerIdiomaInicial = obtenerIdiomaInicial;
window.actualizarTooltipSubrayados = actualizarTooltipSubrayados;

window.subirArribaTodo = function (selectorContenedor = null) {
  const screenLectura = document.getElementById("screen-lectura");
  const candidatos = [
    selectorContenedor
      ? typeof selectorContenedor === "string"
        ? document.querySelector(selectorContenedor)
        : selectorContenedor
      : null,
    screenLectura,
    screenLectura?.querySelector("main.content-area"),
    screenLectura?.querySelector(".content-area"),
    document.getElementById("texto-lectura-final"),
    document.scrollingElement,
    document.documentElement,
    document.body,
  ].filter(Boolean);

  candidatos.forEach((el) => {
    try {
      el.scrollTop = 0;
      if (typeof el.scrollTo === "function") {
        el.scrollTo({ top: 0, left: 0, behavior: "auto" });
      }
    } catch (e) {}
  });

  window.scrollTo({ top: 0, left: 0, behavior: "auto" });
};
// ==========================================
// PEDIR ALMACENAMIENTO PERSISTENTE
// ==========================================
async function pedirPersistencia() {
  if (navigator.storage && navigator.storage.persist) {
    try {
      const yaEsPersistente = await navigator.storage.persisted();

      if (yaEsPersistente) {
        console.log("✓ El almacenamiento ya es persistente");
        return;
      }

      const concedido = await navigator.storage.persist();
      console.log(
        concedido
          ? "✓ Almacenamiento persistente concedido"
          : "⚠ El navegador no concedió persistencia",
      );
    } catch (error) {
      console.warn("No se pudo pedir persistencia:", error);
    }
  }
}

// 3. INICIALIZACIÓN TRAS CARGAR EL DOM
document.addEventListener("DOMContentLoaded", () => {
  console.log("Palabra Viva iniciada – versión modular completa");

  // APLICA EL IDIOMA GUARDADO O DETECTADO APENAS ARRANCA
  if (typeof cambiarIdioma === "function") {
    cambiarIdioma();
  }

  if (typeof initSearch === "function") initSearch();
  if (typeof initBoxesEvents === "function") initBoxesEvents();
  if (typeof initUI === "function") initUI();
  if (typeof initChatEvents === "function") initChatEvents();

  // Listener para el enlace del asistente
  const linkAsistente = document.getElementById("link-asistente");
  if (linkAsistente) {
    linkAsistente.addEventListener("click", (e) => {
      e.preventDefault(); // Evita el salto del href="#"
      changeScreen("screen-asistente");
    });
  }

  // Tooltip del asistente en inicio
  const btnAsistente = document.getElementById("btn-asistente-home");
  if (btnAsistente) {
    if (localStorage.getItem("pv_tooltip_asistente_visto")) {
      btnAsistente.classList.add("ocultar-tooltip");
    } else {
      const ocultarYGuardar = () => {
        btnAsistente.classList.add("ocultar-tooltip");
        localStorage.setItem("pv_tooltip_asistente_visto", "true");
      };

      const timerTooltip = setTimeout(ocultarYGuardar, 20000);

      btnAsistente.addEventListener("click", () => {
        clearTimeout(timerTooltip);
        ocultarYGuardar();
      });
    }
  }

  // Pedir persistencia (no bloquea)
  pedirPersistencia();
});

function esVersiculoSubrayado(el) {
  const styleAttr = (el.getAttribute("style") || "").toLowerCase();
  const borderComputado = window.getComputedStyle(el).borderBottomStyle;
  return (
    styleAttr.includes("border-bottom") ||
    el.classList.contains("subrayado") ||
    (borderComputado && borderComputado !== "none")
  );
}

function ocultarTodosLosTooltipsVersiculos() {
  document.querySelectorAll(".linea-versiculo").forEach((el) => {
    el.classList.remove("tooltip-subrayado-activo");
    el.classList.add("ocultar-tooltip-versiculo");
  });
}

function actualizarTooltipSubrayados(aleatorio = false) {
  const yaVisto =
    localStorage.getItem("pv_tooltip_versiculos_visto") === "true";
  const versiculos = Array.from(document.querySelectorAll(".linea-versiculo"));

  versiculos.forEach((el) => {
    el.classList.remove(
      "tooltip-subrayado-activo",
      "ocultar-tooltip-versiculo",
    );
  });

  if (yaVisto || versiculos.length === 0) {
    versiculos.forEach((el) => el.classList.add("ocultar-tooltip-versiculo"));
    return;
  }

  const subrayados = versiculos.filter(esVersiculoSubrayado);
  if (subrayados.length === 0) return;

  const elegido = subrayados[0];
  elegido.classList.add("tooltip-subrayado-activo");

  elegido.addEventListener(
    "click",
    () => {
      localStorage.setItem("pv_tooltip_versiculos_visto", "true");
      ocultarTodosLosTooltipsVersiculos();
    },
    { once: true },
  );
}

// === Modal de Bienvenida: idioma inicial y aparición única ===
(function () {
  function detectarIdiomaInicial() {
    const guardado = localStorage.getItem("idiomaPalabraViva");
    if (guardado && ["es", "en", "pt"].includes(guardado)) {
      return guardado;
    }

    const candidatos =
      Array.isArray(navigator.languages) && navigator.languages.length
        ? navigator.languages
        : [navigator.language || "es"];

    for (const raw of candidatos) {
      const lang = String(raw).toLowerCase();
      if (lang.startsWith("pt")) return "pt";
      if (lang.startsWith("en")) return "en";
      if (lang.startsWith("es")) return "es";
    }

    return "es";
  }

  function aplicarIdiomasData(idioma) {
    document.documentElement.lang = idioma;
    localStorage.setItem("idiomaPalabraViva", idioma);

    document.querySelectorAll("[data-es]").forEach((el) => {
      const texto =
        el.getAttribute(`data-${idioma}`) || el.getAttribute("data-es");
      if (texto !== null) {
        el.textContent = texto;
      }
    });
  }

  function iniciarBienvenida() {
    const idioma = detectarIdiomaInicial();

    if (typeof cambiarIdioma === "function") {
      cambiarIdioma(idioma);
    } else {
      aplicarIdiomasData(idioma);
    }

    const modal = document.getElementById("modal-bienvenida");
    const btnComenzar = document.getElementById("btn-cerrar-bienvenida");
    const claveVista = "palabraVivaBienvenidaVista_v1";

    if (!modal) return;

    if (localStorage.getItem(claveVista) === "1") {
      modal.style.display = "none";
      return;
    }

    modal.style.display = "flex";

    if (btnComenzar) {
      btnComenzar.addEventListener("click", () => {
        modal.style.display = "none";
        localStorage.setItem(claveVista, "1");
      });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", iniciarBienvenida);
  } else {
    iniciarBienvenida();
  }
})();
// === Tooltips Fibrón y Bitácora + botón relanzar desde Guía ===
(function () {
  const timersGlobos = new WeakMap();

  function ocultarGlobo(el) {
    if (!el) return;
    el.classList.add("oculto");
    el.style.display = "none";
    const t = timersGlobos.get(el);
    if (t) {
      clearTimeout(t);
      timersGlobos.delete(el);
    }
  }

  function mostrarGlobo(el, duracionMs = 18000) {
    if (!el) return;
    ocultarGlobo(el);
    if (el.parentElement && !el.parentElement.style.position) {
      el.parentElement.style.position = "relative";
    }
    el.classList.remove("oculto");
    el.style.display = "block";

    const t = setTimeout(() => {
      ocultarGlobo(el);
    }, duracionMs);
    timersGlobos.set(el, t);
  }

  function activarTooltipsLectura({ forzar = false } = {}) {
    const globoFibron = document.getElementById("tooltip-fibron");
    const globoBitacora = document.getElementById("tooltip-bitacora");

    if (forzar) {
      localStorage.removeItem("pv_tooltip_lectura_visto");
      localStorage.removeItem("pv_tooltip_versiculos_visto");
    }

    if (
      localStorage.getItem("pv_tooltip_lectura_visto") === "true" &&
      !forzar
    ) {
      ocultarGlobo(globoFibron);
      ocultarGlobo(globoBitacora);
      return;
    }

    [globoFibron, globoBitacora].forEach((globo) => {
      if (!globo) return;
      mostrarGlobo(globo);
      globo.onclick = (ev) => {
        ev.stopPropagation();
        ocultarGlobo(globo);
        const quedanVisibles = [globoFibron, globoBitacora].some(
          (g) => g && !g.classList.contains("oculto"),
        );
        if (!quedanVisibles) {
          localStorage.setItem("pv_tooltip_lectura_visto", "true");
        }
      };
    });

    if (typeof actualizarTooltipSubrayados === "function") {
      actualizarTooltipSubrayados();
    }
  }

  window.activarTooltipsLectura = activarTooltipsLectura;

  document.addEventListener("DOMContentLoaded", () => {
    const btnFibron = document.getElementById("btn-toggle-fibron");
    const btnBitacora = document.getElementById("btn-cuaderno-lectura");
    const globoFibron = document.getElementById("tooltip-fibron");
    const globoBitacora = document.getElementById("tooltip-bitacora");

    if (btnFibron) {
      btnFibron.addEventListener("click", () => ocultarGlobo(globoFibron));
    }
    if (btnBitacora) {
      btnBitacora.addEventListener("click", () => ocultarGlobo(globoBitacora));
    }

    // Por defecto empiezan ocultos hasta que se disparen
    ocultarGlobo(globoFibron);
    ocultarGlobo(globoBitacora);

    const btnVerTooltips = document.getElementById(
      "btn-ver-tooltips-nuevamente",
    );
    if (btnVerTooltips) {
      btnVerTooltips.addEventListener("click", () => {
        // Excluimos explícitamente el tooltip superior del asistente
        const btnAsistente = document.getElementById("btn-asistente-home");
        if (btnAsistente) {
          btnAsistente.classList.add("ocultar-tooltip");
        }

        if (typeof changeScreen === "function") {
          changeScreen("screen-lectura");
        }

        setTimeout(() => {
          activarTooltipsLectura({ forzar: true });
        }, 120);
      });
    }
  });
})();
(function () {
  function mostrarGlobosLectura() {
    const ids = ["tooltip-fibron", "tooltip-bitacora"];
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      if (el.parentElement) {
        el.parentElement.style.position = "relative";
      }
      el.classList.remove("oculto");
      el.style.setProperty("display", "block", "important");

      el.onclick = (ev) => {
        ev.stopPropagation();
        el.classList.add("oculto");
        el.style.setProperty("display", "none", "important");
      };
    });
  }

  window.mostrarGlobosLectura = mostrarGlobosLectura;

  document.addEventListener("click", (ev) => {
    const target = ev.target.closest(
      "#btn-ver-tooltips-nuevamente, [data-accion='ver-tooltips'], .btn-ver-tooltips",
    );
    if (!target) return;

    // Excluimos el tooltip del asistente
    const btnAsistente = document.getElementById("btn-asistente-home");
    if (btnAsistente) {
      btnAsistente.classList.add("ocultar-tooltip");
    }

    if (typeof changeScreen === "function") {
      changeScreen("screen-lectura");
    }

    setTimeout(() => {
      mostrarGlobosLectura();
    }, 150);
  });
})();
