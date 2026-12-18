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
  // Soft rounded body, tapering arms and legs.
  human: `
    <path d="M17 39 L16 48 M23 39 L24 48" stroke="${INK}" stroke-width="6.6" stroke-linecap="round"/>
    <path d="M17 39 L16 48 M23 39 L24 48" stroke="${PANTS}" stroke-width="4.2" stroke-linecap="round"/>
    <ellipse cx="15.6" cy="49" rx="3" ry="1.8" fill="${SHOES}"/>
    <ellipse cx="24.4" cy="49" rx="3" ry="1.8" fill="${SHOES}"/>
    <path d="M13.6 21 L10 33 M26.4 21 L30 33" stroke="${INK}" stroke-width="5.4" stroke-linecap="round"/>
    <path d="M13.6 21 L10 33 M26.4 21 L30 33" stroke="${SKIN}" stroke-width="3" stroke-linecap="round"/>
    <path d="M13.6 21 L12 26.5 M26.4 21 L28 26.5" stroke="${SHIRT}" stroke-width="3" stroke-linecap="round"/>
    <path d="M13 20.5 Q20 16.5 27 20.5 Q25.6 27 26.6 32 Q27.4 37 24.4 40 L15.6 40 Q12.6 37 13.4 32 Q14.4 27 13 20.5 Z" fill="${SHIRT}" stroke="${INK}" stroke-width="1.3" stroke-linejoin="round"/>
    <path d="M14.2 34 Q20 36 25.8 34 Q26.6 38 24.4 40 L15.6 40 Q13.4 38 14.2 34 Z" fill="${PANTS}" stroke="${INK}" stroke-width="1.1" stroke-linejoin="round"/>`,
  // Box torso, box arms and box legs, like a classic blocky avatar.
  blocky: `
    <g stroke="${INK}" stroke-width="1.3" stroke-linejoin="round">
      <rect x="12" y="34" width="7.8" height="15" rx="1.2" fill="${PANTS}"/>
      <rect x="20.2" y="34" width="7.8" height="15" rx="1.2" fill="${PANTS}"/>
      <rect x="12" y="45.5" width="7.8" height="3.5" rx="1" fill="${SHOES}"/>
      <rect x="20.2" y="45.5" width="7.8" height="3.5" rx="1" fill="${SHOES}"/>
      <rect x="4.6" y="18" width="7" height="16" rx="1.2" fill="${SKIN}"/>
      <rect x="28.4" y="18" width="7" height="16" rx="1.2" fill="${SKIN}"/>
      <rect x="4.6" y="18" width="7" height="8" rx="1.2" fill="${SHIRT}"/>
      <rect x="28.4" y="18" width="7" height="8" rx="1.2" fill="${SHIRT}"/>
      <rect x="12" y="18" width="16" height="16.5" rx="1.4" fill="${SHIRT}"/>
    </g>`,
};

/** A small picture of a body `shape` ("human" or "blocky") for its choice button. */
export function shapePicture(shape) {
  const holder = document.createElement("span");
  holder.innerHTML = `<svg class="shape-pic" viewBox="0 0 40 52" aria-hidden="true" focusable="false">${PICTURES[shape] ?? ""}<g stroke="${INK}" stroke-width="1.3">${HEAD}</g></svg>`;
  return holder.firstElementChild;
}
