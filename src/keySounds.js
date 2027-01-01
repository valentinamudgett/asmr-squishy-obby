import { t } from "./i18n.js";

export const KEY_SOUND_KEY = "asmr-squishy-obby:keySound";

/** Distinct synthesized key voices. Silent keeps the old pad crunch. */
export const KEY_SOUNDS = [
  { id: "clicky", nameKey: "sound.clicky" },
  { id: "creamy", nameKey: "sound.creamy" },
  { id: "thocky", nameKey: "sound.thocky" },
  { id: "typewriter", nameKey: "sound.typewriter" },
  { id: "bubble", nameKey: "sound.bubble" },
  { id: "silent", nameKey: "sound.silent" },
];

export function loadKeySound() {
  try {
    const stored = localStorage.getItem(KEY_SOUND_KEY);
    if (KEY_SOUNDS.some((sound) => sound.id === stored)) return stored;
  } catch {
    // Private mode: the list still works for this visit.
  }
  return "clicky";
}

export function saveKeySound(id) {
  try {
    localStorage.setItem(KEY_SOUND_KEY, id);
  } catch {
    // Private mode: the choice just won't persist.
  }
}

/**
 * The Sound button under Trolls, and the list of key voices.
 * Visible on the obby climb. Picking a row selects it and plays a preview.
 */
export function bindKeySounds({ audio, canShow, menuOpen }) {
  const panel = document.querySelector("#key-sounds");
  const openButton = document.querySelector("#sounds-open");
  const closeButton = document.querySelector("#sounds-close");
  const list = document.querySelector("#key-sounds-list");
  let chosen = loadKeySound();
  audio.setKeySound(chosen);

  const paint = () => {
    for (const button of list.querySelectorAll("[data-sound]")) {
      const on = button.dataset.sound === chosen;
      button.classList.toggle("is-on", on);
      button.setAttribute("aria-pressed", String(on));
    }
  };

  const renderList = () => {
    list.replaceChildren(
      ...KEY_SOUNDS.map((sound) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "key-sound-pick";
        button.dataset.sound = sound.id;
        button.textContent = t(sound.nameKey);
        button.addEventListener("click", () => {
          chosen = sound.id;
          audio.setKeySound(chosen);
          saveKeySound(chosen);
          paint();
          audio.previewKeySound();
        });
        return button;
      }),
    );
    paint();
  };

  const setOpen = (open) => {
    if (open && !canShow()) return;
    if (open === !panel.hidden) return;
    panel.hidden = !open;
    openButton.setAttribute("aria-expanded", String(open));
    if (open) {
      const players = document.querySelector("#players");
      if (!players.hidden) document.querySelector("#players-close").click();
      const trolls = document.querySelector("#trolls");
      if (!trolls.hidden) document.querySelector("#trolls-close").click();
      renderList();
      closeButton.focus();
    } else if (panel.contains(document.activeElement)) {
      document.querySelector("#view").focus();
    }
  };

  openButton.hidden = !canShow();
  openButton.addEventListener("click", () => setOpen(panel.hidden));
  closeButton.addEventListener("click", () => setOpen(false));
  document.querySelector("#players-open").addEventListener("click", () => setOpen(false));
  document.querySelector("#trolls-open").addEventListener("click", () => setOpen(false));
  window.addEventListener(
    "keydown",
    (event) => {
      if (event.key !== "Escape" || panel.hidden) return;
      event.preventDefault();
      setOpen(false);
    },
    true,
  );
  window.addEventListener(
    "keydown",
    (event) => {
      if (panel.hidden) return;
      if (event.key === "Escape" || event.key === "Tab") return;
      if (event.target instanceof Element && event.target.closest("button") && (event.key === "Enter" || event.key === " ")) return;
      if (event.code === "Space" || event.code.startsWith("Arrow") || event.code.startsWith("Key") || event.key === "Enter") {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    },
    true,
  );

  let lastAllowed = null;
  const sync = () => {
    const allowed = canShow();
    if (allowed === lastAllowed) {
      if (!allowed || menuOpen()) setOpen(false);
      return;
    }
    lastAllowed = allowed;
    openButton.hidden = !allowed;
    if (!allowed) setOpen(false);
  };

  return {
    get open() {
      return !panel.hidden;
    },
    get holding() {
      return !panel.hidden;
    },
    get chosen() {
      return chosen;
    },
    sync,
  };
}
