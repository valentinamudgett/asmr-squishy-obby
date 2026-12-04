const INK = "#5b3a4b";
const SKIN = "#f2c4a0";

const PICTURES = {
  // The mitten already in the game: one palm, a finger block, and a thumb.
  simple: `
    <path d="M15 7 H25 C28 7 30 10 30 14 V30 C30 38 26 43 20 43 C14 43 10 38 10 30 V14 C10 10 12 7 15 7 Z" fill="${SKIN}" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="M12 18 C7 16 5 21 6 26 C7 30 12 31 15 27" fill="${SKIN}" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/>`,
  // Palm up, four fingers together, thumb out, gently curled.
  open: `
    <path d="M15.2 20 C14.6 12 15.4 6 16.4 6 C17.4 6 17.8 12 17.4 20" fill="${SKIN}" stroke="${INK}" stroke-width="1.35" stroke-linejoin="round"/>
    <path d="M18.6 20.4 C18.2 11 19.2 4.2 20.3 4.2 C21.4 4.2 21.8 11 21.2 20.4" fill="${SKIN}" stroke="${INK}" stroke-width="1.35" stroke-linejoin="round"/>
    <path d="M22.4 20.2 C22.2 12 23 6.2 24 6.2 C25 6.2 25.2 12 24.6 20.2" fill="${SKIN}" stroke="${INK}" stroke-width="1.35" stroke-linejoin="round"/>
    <path d="M25.6 20 C25.8 14 26.4 9.5 27.2 9.5 C28 9.5 28.2 14 27.6 20" fill="${SKIN}" stroke="${INK}" stroke-width="1.35" stroke-linejoin="round"/>
    <path d="M13 22 C11 24 10 30 12 36 C15 42 26 43 30 38 C33 34 33 26 30 22 C27 19 17 18 13 22 Z" fill="${SKIN}" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="M12 26 C6 24 4 28 5 33 C6 37 11 37 14 33" fill="${SKIN}" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/>`,
};

/** A small picture of a hand style ("simple" or "open") for its choice button. */
export function handPicture(id) {
  const holder = document.createElement("span");
  holder.innerHTML = `<svg class="hand-pic" viewBox="0 0 40 52" aria-hidden="true" focusable="false">${PICTURES[id] ?? ""}</svg>`;
  return holder.firstElementChild;
}
