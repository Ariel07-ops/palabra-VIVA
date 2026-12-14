// js/core/voz.js
// Núcleo de voz + MediaSession + modo continuo

import { desactivarModoFibron } from "../bible/reader.js";

export const CONFIG_IDIOMAS_VOZ = {
  es: { lang: "es-ES", filtro: ["Paulina", "Monica", "Helena", "Sabina"] },
  en: {
    lang: "en-US",
    filtro: ["Samantha", "Victoria", "Karen", "Zira", "Google US English"],
  },
  pt: {
    lang: "pt-BR",
    filtro: ["Luciana", "Heloisa", "Camila", "Google Português"],
  },
};

let estaReproduciendo = false;
let indiceFrase = 0;
let frasesActuales = [];
let utteranceActual = null;

// Estado del libro/capítulo actual (para next/prev)
window.pvAudioEstado = window.pvAudioEstado || {
  libro: null,
  capitulo: null,
  autoContinuar: localStorage.getItem("pv_modo_continuo") === "true",
};

// ======================
// HELPERS
// ======================
export function obtenerVozPorIdioma(idiomaCodigo) {
  if (!("speechSynthesis" in window)) return null;
  const voces = window.speechSynthesis.getVoices();
  const config = CONFIG_IDIOMAS_VOZ[idiomaCodigo] || CONFIG_IDIOMAS_VOZ.es;

  for (let nombre of config.filtro) {
    const voz = voces.find((v) => v.name.includes(nombre));
    if (voz) return voz;
  }
  const femenina = voces.find(
    (v) =>
      v.lang.startsWith(idiomaCodigo) &&
      v.name.toLowerCase().includes("female"),
  );
  if (femenina) return femenina;
  return voces.find((v) => v.lang.startsWith(idiomaCodigo)) || voces[0];
}

export function resetAudioState() {
  estaReproduciendo = false;
  indiceFrase = 0;
  frasesActuales = [];
  utteranceActual = null;

  if ("speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }

  const btnAudio = document.getElementById("bible-audio-trigger");
  if (btnAudio) {
    btnAudio.innerHTML =
      '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 9v6h4l5 4V5L7 9H3zm13.5 3a4.5 4.5 0 0 0-2.5-4.03v8.05A4.5 4.5 0 0 0 16.5 12zm-2.5-9v2.06a7 7 0 0 1 0 13.88V21a9 9 0 0 0 0-18z"/></svg> Escuchar';
    btnAudio.classList.remove("titilando");
  }

  if ("mediaSession" in navigator) {
    navigator.mediaSession.playbackState = "none";
  }
}

// ======================
/// ======================
// MEDIA SESSION
// ======================
function configurarMediaSession() {
  if (!("mediaSession" in navigator)) return;

  navigator.mediaSession.setActionHandler("play", () => {
    if (typeof window.ejecutarLecturaVoz === "function") {
      window.ejecutarLecturaVoz();
    }
  });

  navigator.mediaSession.setActionHandler("pause", () => {
    resetAudioState();
  });

  navigator.mediaSession.setActionHandler("stop", () => {
    resetAudioState();
  });

  navigator.mediaSession.setActionHandler("nexttrack", () => {
    if (typeof window.irAlSiguienteCapitulo === "function") {
      window.irAlSiguienteCapitulo(true); // true = auto-reproducir
    }
  });

  navigator.mediaSession.setActionHandler("previoustrack", () => {
    if (typeof window.irAlCapituloAnterior === "function") {
      window.irAlCapituloAnterior(true);
    }
  });
}

function actualizarMediaSession(titulo, capitulo) {
  if (!("mediaSession" in navigator)) return;

  navigator.mediaSession.metadata = new MediaMetadata({
    title: capitulo ? `${titulo} – Cap. ${capitulo}` : titulo || "Palabra Viva",
    artist: "Palabra Viva",
    album: "Lectura Bíblica",
    artwork: [
      { src: "img/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "img/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  });

  navigator.mediaSession.playbackState = estaReproduciendo
    ? "playing"
    : "paused";
}

// Llamar una vez al iniciar la app
configurarMediaSession();

// ======================

// ======================
// LECTURA POR FRASES (capítulo actual)
// ======================
export function hablarTextoPorFrases(textoLimpio, meta = {}, opciones = {}) {
  if (!("speechSynthesis" in window) || !textoLimpio) return;

  resetAudioState();

  if (typeof desactivarModoFibron === "function") {
    desactivarModoFibron();
  }

  // Guardar meta solo si viene de la Biblia
  if (meta.libro) window.pvAudioEstado.libro = meta.libro;
  if (meta.capitulo) window.pvAudioEstado.capitulo = meta.capitulo;

  frasesActuales = textoLimpio.match(/[^.!?]+[.!?]+/g) || [textoLimpio];
  indiceFrase = 0;
  estaReproduciendo = true;

  const btnAudio = document.getElementById("bible-audio-trigger");
  if (btnAudio) {
    btnAudio.innerHTML =
      '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style="width: 1em; height: 1em; display: inline-block; vertical-align: -0.15em;">​<path d="M6 5h12a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z"> </path>​</svg>';
  }

  actualizarMediaSession(meta.libro || "Palabra Viva", meta.capitulo);

  const idiomaApp =
    window.idiomaActual || localStorage.getItem("pv_idioma") || "es";
  const configIdioma = CONFIG_IDIOMAS_VOZ[idiomaApp] || CONFIG_IDIOMAS_VOZ.es;
  const vozSeleccionada = obtenerVozPorIdioma(idiomaApp);

  // Flag clave: solo la Biblia puede activar el modo continuo
  const esLecturaBiblia = opciones.contexto === "biblia";

  function reproducirSiguienteFrase() {
    if (!estaReproduciendo || indiceFrase >= frasesActuales.length) {
      // Terminó
      estaReproduciendo = false;
      if (btnAudio)
        btnAudio.innerHTML =
          '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 9v6h4l5 4V5L7 9H3zm13.5 3a4.5 4.5 0 0 0-2.5-4.03v8.05A4.5 4.5 0 0 0 16.5 12zm-2.5-9v2.06a7 7 0 0 1 0 13.88V21a9 9 0 0 0 0-18z"/></svg> Escuchar';
      if ("mediaSession" in navigator)
        navigator.mediaSession.playbackState = "none";

      // --- SOLO si es Biblia y tiene modo continuo ---
      if (esLecturaBiblia) {
        const modoContinuo =
          localStorage.getItem("pv_modo_continuo") === "true";
        if (
          modoContinuo &&
          typeof window.irAlSiguienteCapitulo === "function"
        ) {
          setTimeout(() => {
            window.irAlSiguienteCapitulo(true);
          }, 900);
        }
      }
      return;
    }

    const textoFrase = frasesActuales[indiceFrase].trim();
    if (!textoFrase) {
      indiceFrase++;
      reproducirSiguienteFrase();
      return;
    }

    utteranceActual = new SpeechSynthesisUtterance(textoFrase);
    if (vozSeleccionada) utteranceActual.voice = vozSeleccionada;
    utteranceActual.lang = configIdioma.lang;
    utteranceActual.rate = 0.82;
    utteranceActual.pitch = 0.95;

    utteranceActual.onend = () => {
      indiceFrase++;
      reproducirSiguienteFrase();
    };

    utteranceActual.onerror = () => {
      resetAudioState();
    };

    window.speechSynthesis.speak(utteranceActual);
  }

  setTimeout(() => reproducirSiguienteFrase(), 150);
}

// Exponer

window.resetAudioState = resetAudioState;
window.hablarTextoPorFrases = hablarTextoPorFrases;
