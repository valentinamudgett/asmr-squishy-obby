const GOLD = "#e2b340";
const PEARL = "#f7f4ee";
const PINK = "#ff8fb8";
const MUTED = "#c4bbb4";

const chain = (color, dash = "") =>
  `<path d="M7 16 C13 24 27 24 33 16" fill="none" stroke="${color}" stroke-width="1.7" stroke-linecap="round" ${dash}/>
   <path d="M20 23.2 V28" stroke="${color}" stroke-width="1.35" stroke-linecap="round" ${dash}/>`;

const PICTURES = {
  none: `
    ${chain(MUTED, 'stroke-dasharray="2.4 2.1"')}
    <circle cx="20" cy="35" r="5.4" fill="none" stroke="${MUTED}" stroke-width="1.4"/>
    <path d="M16.4 31.4 L23.6 38.6" stroke="${MUTED}" stroke-width="1.5" stroke-linecap="round"/>`,
  classic: `
    ${chain(GOLD)}
    <ellipse cx="20" cy="35.2" rx="5.3" ry="6.3" fill="${PINK}" stroke="${GOLD}" stroke-width="1.25"/>
    <ellipse cx="18.2" cy="32.8" rx="1.5" ry="2.1" fill="#fff" opacity="0.7"/>`,
  clover: `
    ${chain(GOLD)}
    <g transform="translate(20 36)">
      <circle cx="0" cy="-4.15" r="4.05" fill="${PEARL}" stroke="${GOLD}" stroke-width="0.7"/>
      <circle cx="4.15" cy="0" r="4.05" fill="${PEARL}" stroke="${GOLD}" stroke-width="0.7"/>
      <circle cx="0" cy="4.15" r="4.05" fill="${PEARL}" stroke="${GOLD}" stroke-width="0.7"/>
      <circle cx="-4.15" cy="0" r="4.05" fill="${PEARL}" stroke="${GOLD}" stroke-width="0.7"/>
      <g fill="${GOLD}">
        <circle cx="0" cy="-8.3" r="0.72"/>
        <circle cx="2.5" cy="-7.9" r="0.62"/>
        <circle cx="-2.5" cy="-7.9" r="0.62"/>
        <circle cx="8.3" cy="0" r="0.72"/>
        <circle cx="7.9" cy="-2.5" r="0.62"/>
        <circle cx="7.9" cy="2.5" r="0.62"/>
        <circle cx="0" cy="8.3" r="0.72"/>
        <circle cx="2.5" cy="7.9" r="0.62"/>
        <circle cx="-2.5" cy="7.9" r="0.62"/>
        <circle cx="-8.3" cy="0" r="0.72"/>
        <circle cx="-7.9" cy="-2.5" r="0.62"/>
        <circle cx="-7.9" cy="2.5" r="0.62"/>
      </g>
    </g>`,
};

/** A small picture of a necklace choice ("none", "classic", or "clover") for its button. */
export function necklacePicture(id) {
  const holder = document.createElement("span");
  holder.innerHTML = `<svg class="necklace-pic" viewBox="0 0 40 52" aria-hidden="true" focusable="false">${PICTURES[id] ?? ""}</svg>`;
  return holder.firstElementChild;
}
