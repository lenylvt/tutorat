// ==UserScript==
// @name         Télécharger les icônes SVG en ZIP
// @namespace    local.icon-export
// @version      1.0.0
// @description  Exporte les icônes SVG associées à des infobulles.
// @match        https://centralicons.com/*
// @require      https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js
// @grant        none
// @run-at       document-idle
// ==/UserScript==

(() => {
  "use strict";

  const svgNamespace = "http://www.w3.org/2000/svg";
  const tooltipSelector = '[data-scope="tooltip"][data-part="content"]';
  const serializer = new XMLSerializer();

  function findSvg(tooltip, triggersById) {
    const baseId = tooltip.id.replace(/:content$/, "");

    const trigger =
      triggersById.get(tooltip.id) || (baseId && document.getElementById(`${baseId}:trigger`));

    if (trigger) {
      return trigger.matches("svg") ? trigger : trigger.querySelector("svg");
    }

    // Certaines pages placent l’icône et son infobulle dans la même carte.
    const positioner = tooltip.closest('[data-scope="tooltip"][data-part="positioner"]');
    let container = (positioner || tooltip).parentElement;

    while (container && container !== document.body) {
      if (container.querySelectorAll(tooltipSelector).length !== 1) {
        return null;
      }

      const icons = [...container.querySelectorAll("svg")].filter(
        (svg) => !svg.closest("svg svg") && !svg.closest(tooltipSelector),
      );

      if (icons.length > 1) {
        return null;
      }
      if (icons.length === 1) {
        return icons[0];
      }

      container = container.parentElement;
    }

    return null;
  }

  function getFileName(tooltip) {
    return tooltip.textContent
      .split(",")[0]
      .replace(/\s*\([^)]*\)\s*$/, "")
      .trim()
      .replaceAll(/[<>:"/\\|?*\u0000-\u001f]/g, "-")
      .replace(/[. ]+$/, "")
      .slice(0, 120);
  }

  function download(blob) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "icones.zip";

    document.body.append(link);

    link.click();

    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 30_000);
  }

  const button = document.createElement("button");
  const label = "Télécharger les icônes (.zip)";

  button.type = "button";
  button.textContent = label;

  Object.assign(button.style, {
    position: "fixed",
    right: "16px",
    bottom: "16px",
    zIndex: "2147483647",
    padding: "10px 14px",
    border: "0",
    borderRadius: "8px",
    background: "#1d4ed8",
    color: "#fff",
    font: "14px system-ui",
    cursor: "pointer",
  });

  button.addEventListener("click", async () => {
    button.disabled = true;
    button.textContent = "Création du ZIP…";

    try {
      const zip = new JSZip();
      const triggersById = new Map();
      const names = new Set();
      const exported = new Set();
      let skipped = 0;

      for (const trigger of document.querySelectorAll("[aria-describedby], [aria-labelledby]")) {
        for (const attribute of ["aria-describedby", "aria-labelledby"]) {
          for (const id of (trigger.getAttribute(attribute) || "").split(/\s+/)) {
            if (id && !triggersById.has(id)) {
              triggersById.set(id, trigger);
            }
          }
        }
      }

      for (const tooltip of document.querySelectorAll(tooltipSelector)) {
        const svg = findSvg(tooltip, triggersById);
        const name = getFileName(tooltip);

        if (!svg || !name) {
          skipped++;

          continue;
        }

        const copy = svg.cloneNode(true);

        copy.setAttribute("xmlns", svgNamespace);

        const markup = serializer.serializeToString(copy);
        const key = `${name}\n${markup}`;

        if (exported.has(key)) {
          continue;
        }

        let filename = `${name}.svg`;

        for (let suffix = 2; names.has(filename.toLowerCase()); suffix++) {
          filename = `${name}-${suffix}.svg`;
        }

        names.add(filename.toLowerCase());

        exported.add(key);

        zip.file(filename, markup);
      }

      if (names.size === 0) {
        button.textContent = "Aucune icône SVG trouvée";

        return;
      }

      const blob = await zip.generateAsync({ type: "blob", compression: "DEFLATE" });

      download(blob);

      button.textContent = `${names.size} SVG exportés${skipped ? ` · ${skipped} ignorés` : ""}`;
    } catch (error) {
      console.error("Export des icônes", error);

      button.textContent = "Échec de la création du ZIP";
    } finally {
      setTimeout(() => {
        button.textContent = label;
        button.disabled = false;
      }, 4000);
    }
  });

  document.body.append(button);
})();
