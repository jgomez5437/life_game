// Shared by the persistent bar, inline dashboard and desktop action panel.
const artwork = {
    assets: `
<g stroke="#202339" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round">
<g transform="translate(8 87)">
<path fill="#ec8a1c" d="M0 0H70V16C70 33 0 33 0 16Z" stroke-width="3.8"/>
<path fill="none" stroke="#ffce44" stroke-width="7" d="M20 13V22"/>
<path fill="none" stroke="#ffeb89" stroke-width="4" d="M9 11V17"/>
<ellipse cx="35" rx="35" ry="12" fill="#ffce46"/>
<path fill="none" stroke="#fff397" stroke-width="4" d="M10 -2Q23 -9 44 -7"/>
</g>
<g transform="translate(8 68)">
<path fill="#ec8a1c" d="M0 0H70V16C70 33 0 33 0 16Z" stroke-width="3.8"/>
<path fill="none" stroke="#ffce44" stroke-width="7" d="M20 13V22"/>
<path fill="none" stroke="#ffeb89" stroke-width="4" d="M9 11V17"/>
<ellipse cx="35" rx="35" ry="12" fill="#ffce46"/>
<path fill="none" stroke="#fff397" stroke-width="4" d="M10 -2Q23 -9 44 -7"/>
</g>
<g transform="translate(8 49)">
<path fill="#ec8a1c" d="M0 0H70V16C70 33 0 33 0 16Z" stroke-width="3.8"/>
<path fill="none" stroke="#ffce44" stroke-width="7" d="M20 13V22"/>
<path fill="none" stroke="#ffeb89" stroke-width="4" d="M9 11V17"/>
<ellipse cx="35" rx="35" ry="12" fill="#ffce46"/>
<path fill="none" stroke="#fff397" stroke-width="4" d="M10 -2Q23 -9 44 -7"/>
</g>
<g transform="translate(8 30)">
<path fill="#ec8a1c" d="M0 0H70V16C70 33 0 33 0 16Z" stroke-width="3.8"/>
<path fill="none" stroke="#ffce44" stroke-width="7" d="M20 13V22"/>
<path fill="none" stroke="#ffeb89" stroke-width="4" d="M9 11V17"/>
<ellipse cx="35" rx="35" ry="12" fill="#ffce46"/>
<path fill="none" stroke="#fff397" stroke-width="4" d="M10 -2Q23 -9 44 -7"/>
</g>
<circle cx="84" cy="78" r="37" fill="#bf6216" stroke-width="3.8"/>
<circle cx="84" cy="74" r="37" fill="#ffba24" stroke-width="3.8"/>
<circle cx="84" cy="74" r="28" fill="#ffda54" stroke-width="2.6"/>
<path fill="none" stroke="#fff397" stroke-width="4" d="M54 68Q58 48 78 44"/>
<path fill="none" stroke="#924510" stroke-width="6" d="M94 60H80C67 60 67 74 83 74C100 74 100 88 87 88H73M84 54V94"/>
<g transform="translate(99 22) scale(1)">
<path fill="#ffdb55" d="M0 -16Q2 -3 14 0Q2 3 0 16Q-2 3 -14 0Q-2 -3 0 -16Z" stroke-width="2.6"/>
</g>
</g>`,

    work: `
<g stroke="#202339" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round">
<rect x="40" y="14" width="48" height="31" fill="#33559b" rx="10"/>
<rect x="51" y="24" width="26" height="18" fill="#b5eaff" rx="3"/>
<rect x="9" y="36" width="110" height="77" fill="#1d4888" rx="13"/>
<rect x="9" y="34" width="110" height="72" fill="#2868c0" rx="11"/>
<rect x="25" y="51" width="12" height="55" fill="#184781" rx="2"/>
<rect x="91" y="51" width="12" height="55" fill="#184781" rx="2"/>
<path fill="#479fff" d="M9 48Q9 34 23 34H105Q119 34 119 48V64Q64 85 9 64Z" stroke-width="3.8"/>
<path fill="none" stroke="#a2e8ff" stroke-width="5" d="M17 53V48Q17 42 24 42H96"/>
<rect x="49" y="62" width="30" height="27" fill="#ffba24" rx="5"/>
<path fill="none" stroke="#fff397" stroke-width="4" d="M55 68H73"/>
<path fill="none" stroke="#bf6216" stroke-width="5" d="M64 76V81"/>
<circle cx="31" cy="61" r="3.5" fill="#fffdf2" stroke-width="0"/>
<circle cx="97" cy="61" r="3.5" fill="#fffdf2" stroke-width="0"/>
</g>`,

    age: `
<g stroke="#202339" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round">
<g transform="translate(0 7)">
<path fill="#09786f" d="M64 9L109 56Q113 62 106 62H86V102Q86 110 78 110H50Q42 110 42 102V62H22Q15 62 19 56Z" stroke-width="3.8"/>
</g>
<path fill="#3ce2a2" d="M64 9L109 56Q113 62 106 62H86V102Q86 110 78 110H50Q42 110 42 102V62H22Q15 62 19 56Z" stroke-width="3.8"/>
<path fill="#14b98d" d="M64 15L105 59H82V102Q82 106 76 106H64Z" stroke-width="0"/>
<path fill="none" stroke="#c6ffcc" stroke-width="6" d="M32 52L63 20M50 70V96"/>
<g transform="translate(102 94) scale(1)">
<path fill="#ffdb55" d="M0 -16Q2 -3 14 0Q2 3 0 16Q-2 3 -14 0Q-2 -3 0 -16Z" stroke-width="2.6"/>
</g>
<g transform="translate(20 27) scale(0.79)">
<path fill="#ffdb55" d="M0 -16Q2 -3 14 0Q2 3 0 16Q-2 3 -14 0Q-2 -3 0 -16Z" stroke-width="2.6"/>
</g>
</g>`,

    social: `
<g stroke="#202339" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round">
<path fill="#7953c7" d="M57 47H99Q121 47 121 69V81Q121 99 104 102L108 118L82 103H58Q39 103 39 83V66Q39 47 57 47Z" stroke-width="3.8"/>
<path fill="none" stroke="#c5a4ff" stroke-width="5" d="M111 67V81Q111 87 104 90"/>
<path fill="#d52e64" d="M7 42Q7 15 35 15H68Q96 15 96 42V57Q96 82 69 82H49L20 101L24 80Q7 77 7 57Z" stroke-width="3.8"/>
<path fill="#ff608a" d="M10 43Q10 18 35 18H68Q93 18 93 42V48Q93 73 69 73H34Q10 73 10 52Z" stroke-width="0"/>
<path fill="none" stroke="#ffc2cf" stroke-width="5" d="M17 40Q19 25 35 25H48"/>
<path fill="#fffdf2" d="M52 66C9 41 39 21 52 38C65 21 95 41 52 66Z" stroke-width="2.7"/>
<circle cx="66" cy="92" r="4" fill="#fffdf2" stroke-width="0"/>
<circle cx="82" cy="92" r="4" fill="#fffdf2" stroke-width="0"/>
<circle cx="98" cy="92" r="4" fill="#fffdf2" stroke-width="0"/>
</g>`,

    more: `
<g stroke="#202339" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round">
<rect x="12" y="17" width="44" height="41" fill="#5739b7" rx="10"/>
<rect x="12" y="13" width="44" height="39" fill="#9574ff" rx="10"/>
<path fill="none" stroke="#f0d6ff" stroke-width="5" d="M20 31v-4q0 -6 6 -6h10"/>
<rect x="71" y="17" width="44" height="41" fill="#843bdd" rx="10"/>
<rect x="71" y="13" width="44" height="39" fill="#c08aff" rx="10"/>
<path fill="none" stroke="#f0d6ff" stroke-width="5" d="M79 31v-4q0 -6 6 -6h10"/>
<rect x="12" y="76" width="44" height="41" fill="#843bdd" rx="10"/>
<rect x="12" y="72" width="44" height="39" fill="#c08aff" rx="10"/>
<path fill="none" stroke="#f0d6ff" stroke-width="5" d="M20 90v-4q0 -6 6 -6h10"/>
<g transform="translate(94 93) rotate(45)">
<rect x="-19" y="-17" width="40" height="39" fill="#d87c1a" rx="9"/>
<rect x="-22" y="-21" width="40" height="39" fill="#ffcb45" rx="9"/>
<path fill="none" stroke="#fff397" stroke-width="5" d="M-14 -5V-9Q-14 -14 -9 -14H1"/>
</g>
</g>`,

    home: `
<g stroke="#202339" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round">
<rect x="22" y="51" width="84" height="61" fill="#ffda87" rx="7"/>
<rect x="84" y="21" width="15" height="34" fill="#279f90" rx="3"/>
<path fill="#128477" d="M7 58L64 12L121 58L111 71L64 34L17 71Z" stroke-width="3.8"/>
<path fill="#46e7ac" d="M7 54L59 10Q64 6 69 10L121 54L111 66L64 28L17 66Z" stroke-width="3.8"/>
<path fill="none" stroke="#c9ffcb" stroke-width="4" d="M20 51L61 17"/>
<rect x="36" y="68" width="23" height="22" fill="#7bddff" rx="4"/>
<path fill="none" stroke="#fffdf2" stroke-width="3" d="M41 79L47 73"/>
<rect x="68" y="66" width="24" height="46" fill="#b36536" rx="4"/>
<circle cx="75" cy="89" r="3" fill="#ffba24" stroke-width="0"/>
<rect x="15" y="106" width="98" height="10" fill="#2dc29b" rx="4"/>
</g>`
};

export function navigationIcon(key) {
    if (!Object.hasOwn(artwork, key)) return '';
    const size = key === 'age' ? 38 : 32;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="${size}" height="${size}"
        data-nav-icon="${key}" aria-hidden="true" focusable="false" class="pointer-events-none shrink-0">${artwork[key]}</svg>`;
}
