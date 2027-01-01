const INK = "#5b3a4b";
const SKIN = "#f2c4a0";
const SHIRT = "#ffd166";
const PANTS = "#6c8cff";
const SHOES = "#3d2c3a";

const HEAD = `<circle cx="20" cy="10" r="7.5" fill="${SKIN}"/>`;

const PICTURES = {
  // Slim tapered torso and smooth arms with chunky blocky legs, like a stylized Roblox girl avatar.
  doll: `
    <g stroke="${INK}" stroke-width="1.3" stroke-linejoin="round">
      <rect x="11.2" y="34" width="8.5" height="15" rx="1.2" fill="${PANTS}"/>
      <rect x="20.3" y="34" width="8.5" height="15" rx="1.2" fill="${PANTS}"/>
      <rect x="11.2" y="45.5" width="8.5" height="3.5" rx="1" fill="${SHOES}"/>
      <rect x="20.3" y="45.5" width="8.5" height="3.5" rx="1" fill="${SHOES}"/>
    </g>
    <path d="M13.6 21 L10 33 M26.4 21 L30 33" stroke="${INK}" stroke-width="5.6" stroke-linecap="round"/>
    <path d="M13.6 21 L10 33 M26.4 21 L30 33" stroke="${SKIN}" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M13.6 21 L12 26.5 M26.4 21 L28 26.5" stroke="${SHIRT}" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M13.4 20.5 Q20 17 26.6 20.5 Q24.8 27 25.4 31.5 Q26.2 35 23.8 36 L16.2 36 Q13.8 35 14.6 31.5 Q15.2 27 13.4 20.5 Z" fill="${SHIRT}" stroke="${INK}" stroke-width="1.3" stroke-linejoin="round"/>
    <path d="M14.8 32.5 Q20 34 25.2 32.5 Q26 35.5 23.8 36 L16.2 36 Q14 35.5 14.8 32.5 Z" fill="${PANTS}" stroke="${INK}" stroke-width="1.1" stroke-linejoin="round"/>`,
  // Box torso, box arms and box legs, with the arms tucked against the torso and a short neck.
  blocky: `
    <g stroke="${INK}" stroke-width="1.3" stroke-linejoin="round">
      <rect x="11.6" y="34.2" width="8.2" height="14.6" rx="1.1" fill="${PANTS}"/>
      <rect x="20.2" y="34.2" width="8.2" height="14.6" rx="1.1" fill="${PANTS}"/>
      <rect x="11.6" y="45.4" width="8.2" height="3.6" rx="1" fill="${SHOES}"/>
      <rect x="20.2" y="45.4" width="8.2" height="3.6" rx="1" fill="${SHOES}"/>
      <rect x="6.2" y="17.6" width="6.4" height="16.2" rx="1.1" fill="${SKIN}"/>
      <rect x="27.4" y="17.6" width="6.4" height="16.2" rx="1.1" fill="${SKIN}"/>
      <rect x="6.2" y="17.6" width="6.4" height="8.1" rx="1.1" fill="${SHIRT}"/>
      <rect x="27.4" y="17.6" width="6.4" height="8.1" rx="1.1" fill="${SHIRT}"/>
      <rect x="12.2" y="17.4" width="15.6" height="17.2" rx="1.3" fill="${SHIRT}"/>
      <rect x="17.4" y="15.2" width="5.2" height="3.2" rx="0.8" fill="${SKIN}"/>
    </g>`,
};

/** A small picture of a body `shape` ("doll" or "blocky") for its choice button. */
export function shapePicture(shape) {
  const holder = document.createElement("span");
  holder.innerHTML = `<svg class="shape-pic" viewBox="0 0 40 52" aria-hidden="true" focusable="false">${PICTURES[shape] ?? ""}<g stroke="${INK}" stroke-width="1.3">${HEAD}</g></svg>`;
  return holder.firstElementChild;
}
