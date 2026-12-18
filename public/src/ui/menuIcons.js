// Menu illustrations share a 128-unit canvas. Labels are provided by the surrounding controls.
const artwork = {
    social: `
<g transform="rotate(-9 52 64)">
<rect x="19" y="9" width="67" height="110" rx="12" fill="#344969"/>
<rect x="25" y="16" width="55" height="86" rx="6" fill="#72d7ff"/>
<path d="M41 17H64" stroke="#344969" stroke-width="8"/>
<path d="M33 40L44 29M33 54L54 33" stroke="#cdffff" stroke-width="5"/>
<circle cx="52" cy="110" r="4" fill="#fffaf1" stroke="none"/>
</g>
<path fill="#f34c61" d="M59 27H107Q120 27 120 40V69Q120 82 107 82H81L62 96V82Q46 82 46 69V40Q46 27 59 27Z"/>
<path fill="#fffaf1" stroke="none" d="M83 72C45 46 74 31 83 46C92 31 121 46 83 72Z"/>`,

    repair: `
<g transform="rotate(42 64 64)">
<path fill="#c1d5e9" d="M50 55Q24 39 49 9V34H79V9Q104 39 78 55V110Q64 130 50 110Z"/>
<rect x="49" y="62" width="30" height="56" rx="10" fill="#ff8437"/>
<path stroke="#ffe497" stroke-width="5" d="M57 72V95"/>
<circle cx="64" cy="106" r="5" fill="#344969"/>
</g>`,

    report: `
<path fill="#fffaf1" d="M20 8H83L109 34V119H20Z"/>
<path fill="#9ee9ff" d="M83 8V34H109Z"/>
<path stroke="#344969" stroke-width="7" d="M36 31H62M36 48H90"/>
<path stroke="#419af2" stroke-width="13" d="M42 101V86M64 101V73"/>
<path stroke="#38d9ab" stroke-width="13" d="M86 101V63"/>`,

    heart: `
<path fill="#f34c48" d="M64 111C52 98 6 70 9 40C12 8 48 9 64 34C80 9 116 8 119 40C122 70 76 98 64 111Z" stroke-width="2.6"/>
<path fill="none" stroke="#ffbba2" stroke-width="6" d="M21 43Q22 26 39 27"/>
<path fill="none" stroke="#fffaf1" stroke-width="6" d="M22 63H43L52 46L65 82L76 57L83 63H105"/>`,

    diet: `
<path fill="#98472d" d="M60 47Q59 26 47 17L54 12Q70 24 68 47Z" stroke-width="2.6"/>
<path fill="#80d24a" d="M65 36Q70 7 103 10Q96 43 65 36Z" stroke-width="2.6"/>
<path fill="#f34c48" d="M64 42C16 19 1 69 32 108Q42 122 64 113Q86 122 96 108C127 69 112 19 64 42Z" stroke-width="2.6"/>
<path fill="#c42d43" d="M28 92Q81 118 105 55Q111 79 94 106Q85 119 64 110Q41 122 28 92" stroke-width="0"/>
<path fill="none" stroke="#ffd2ad" stroke-width="7" d="M29 71Q27 52 44 50"/>`,

    gym: `
<g transform="rotate(-33 64 64)">
<rect x="6" y="55" width="116" height="18" fill="#c1d5e9" rx="4"/>
<rect x="13" y="41" width="14" height="46" fill="#344969" rx="4"/>
<rect x="24" y="30" width="19" height="68" fill="#419af2" rx="6"/>
<path fill="none" stroke="#9ee9ff" stroke-width="4" d="M30 51V37H36"/>
<g transform="translate(128 0) scale(-1 1)">
<rect x="13" y="41" width="14" height="46" fill="#344969" rx="4"/>
<rect x="24" y="30" width="19" height="68" fill="#419af2" rx="6"/>
<path fill="none" stroke="#9ee9ff" stroke-width="4" d="M30 51V37H36"/>
</g>
<path fill="none" stroke="#fffaf1" stroke-width="4" d="M49 61H79"/>
</g>`,

    clinic: `
<rect x="42" y="16" width="44" height="27" fill="#344969" rx="8"/>
<rect x="50" y="24" width="28" height="17" fill="#9ee9ff" rx="4"/>
<rect x="10" y="35" width="108" height="74" fill="#bc3145" rx="12"/>
<rect x="10" y="32" width="108" height="69" fill="#f34c48" rx="12"/>
<path fill="none" stroke="#ffa784" stroke-width="5" d="M18 53V47Q18 40 26 40H43"/>
<circle cx="64" cy="66" r="27" fill="#fffaf1" stroke-width="2.6"/>
<path fill="none" stroke="#f34c48" stroke-width="10" d="M64 51V81M49 66H79"/>`,

    compass: `
<circle cx="64" cy="19" r="13" fill="#ffbf42" stroke-width="2.6"/>
<circle cx="64" cy="69" r="50" fill="#ffbf42" stroke-width="2.6"/>
<circle cx="64" cy="69" r="41" fill="#344969" stroke-width="2.6"/>
<path fill="#fffaf1" d="M39 96L54 59L74 79Z" stroke-width="2.6"/>
<path fill="#f34c48" d="M89 42L54 59L74 79Z" stroke-width="2.6"/>
<circle cx="64" cy="69" r="6" fill="#fff1bd" stroke-width="2.6"/>
<path fill="none" stroke="#fffaf1" stroke-width="4" d="M64 35V41M64 97V103M30 69H36M92 69H98"/>`,

    skills: `
<path fill="#419af2" d="M8 30H120V106H76Q64 118 52 106H8Z" stroke-width="2.6"/>
<path fill="#fffaf1" d="M15 21Q41 14 64 29V99Q40 87 15 96Z" stroke-width="2.6"/>
<path fill="none" stroke="#88aecf" stroke-width="4" d="M25 40Q38 38 54 44M25 54Q38 52 54 58M25 68Q38 66 54 72"/>
<g transform="translate(128 0) scale(-1 1)">
<path fill="#fffaf1" d="M15 21Q41 14 64 29V99Q40 87 15 96Z" stroke-width="2.6"/>
<path fill="none" stroke="#88aecf" stroke-width="4" d="M25 40Q38 38 54 44M25 54Q38 52 54 58M25 68Q38 66 54 72"/>
</g>
<g transform="rotate(34 89 66)">
<rect x="81" y="16" width="16" height="75" fill="#ffbf42" rx="4"/>
<rect x="81" y="13" width="16" height="15" fill="#f34c48" rx="4"/>
<path fill="#fff1bd" d="M81 90H97L89 109Z" stroke-width="2.6"/>
<path fill="none" stroke="#262626" stroke-width="4" d="M89 105V109"/>
</g>`,

    travel: `
<g transform="rotate(-8 55 68)">
<rect x="37" y="20" width="38" height="26" fill="#344969" rx="8"/>
<rect x="45" y="27" width="22" height="17" fill="#88bbce" rx="4"/>
<rect x="15" y="42" width="93" height="69" fill="#158e9e" rx="11"/>
<rect x="9" y="36" width="93" height="70" fill="#49cbbb" rx="11"/>
<path fill="none" stroke="#95f1d5" stroke-width="4" d="M16 64V49Q16 43 22 43H89"/>
<rect x="23" y="36" width="11" height="70" fill="#ffbf42" rx="2"/>
<rect x="79" y="36" width="11" height="70" fill="#ffbf42" rx="2"/>
<rect x="19" y="63" width="18" height="13" fill="#fff1bd" rx="2"/>
<rect x="76" y="63" width="17" height="13" fill="#fff1bd" rx="2"/>
<circle cx="55" cy="82" r="13" fill="#fff1bd" stroke-width="2.6"/>
<path fill="#ff9050" d="M44 83L52 76L58 82L64 78L66 85Q54 100 44 83Z" stroke-width="0"/>
</g>
<path fill="#fffaf1" d="M113 9Q124 5 119 18L101 41L110 75L101 84L85 55L66 70L65 84L59 88L51 71L36 64L41 58L54 59L72 40L44 24L53 16L88 27Z" stroke-width="2.6"/>
<path fill="#b1d2eb" d="M116 14L98 40L106 75L101 80L86 52L59 72Z" stroke-width="0"/>
<path fill="none" stroke="#419af2" stroke-width="3" d="M103 24L107 28"/>`,

    relocate: `
<circle cx="55" cy="71" r="48" fill="#419af2" stroke-width="2.6"/>
<path fill="#80d24a" d="M11 54Q25 18 64 24L56 40L35 44L31 59L44 71L30 77L21 59Z M42 70L73 80L51 108L45 90L35 81Z M88 44L101 61Q106 88 85 105L74 79L81 59Z" stroke-width="2"/>
<path fill="#f34c48" d="M90 79C82 67 62 49 62 35A28 28 0 0 1 118 35Q118 51 90 79Z" stroke-width="2.6"/>
<circle cx="90" cy="35" r="12" fill="#fffaf1" stroke-width="2.6"/>`,

    play: `
<g transform="rotate(-16 52 67)">
<rect x="17" y="20" width="62" height="84" fill="#fffaf1" rx="7"/>
<path fill="#262626" d="M29 28L22 39L29 48L36 39Z" stroke-width="2.6"/>
<path fill="#262626" d="M45 40L29 70H59Z" stroke-width="2.6"/>
</g>
<g transform="rotate(12 77 55)">
<rect x="47" y="13" width="61" height="85" fill="#fffaf1" rx="7"/>
<path fill="#f34c48" d="M59 21L53 30L59 39L65 30Z" stroke-width="0"/>
<path fill="#f34c48" d="M78 72C42 44 70 34 78 45C90 33 112 48 78 72Z" stroke-width="1.9"/>
</g>
<g transform="translate(88 86)">
<circle cx="0" cy="0" r="32" fill="#af2640" stroke-width="2.6"/>
<circle cx="0" cy="-3" r="31" fill="#f34c48" stroke-width="2.6"/>
<g transform="rotate(0 0 -3)">
<path fill="#fffaf1" d="M-4 -32H4L3 -23H-3Z" stroke-width="0"/>
</g>
<g transform="rotate(45 0 -3)">
<path fill="#fffaf1" d="M-4 -32H4L3 -23H-3Z" stroke-width="0"/>
</g>
<g transform="rotate(90 0 -3)">
<path fill="#fffaf1" d="M-4 -32H4L3 -23H-3Z" stroke-width="0"/>
</g>
<g transform="rotate(135 0 -3)">
<path fill="#fffaf1" d="M-4 -32H4L3 -23H-3Z" stroke-width="0"/>
</g>
<g transform="rotate(180 0 -3)">
<path fill="#fffaf1" d="M-4 -32H4L3 -23H-3Z" stroke-width="0"/>
</g>
<g transform="rotate(225 0 -3)">
<path fill="#fffaf1" d="M-4 -32H4L3 -23H-3Z" stroke-width="0"/>
</g>
<g transform="rotate(270 0 -3)">
<path fill="#fffaf1" d="M-4 -32H4L3 -23H-3Z" stroke-width="0"/>
</g>
<g transform="rotate(315 0 -3)">
<path fill="#fffaf1" d="M-4 -32H4L3 -23H-3Z" stroke-width="0"/>
</g>
<circle cx="0" cy="-3" r="20" fill="#fffaf1" stroke-width="2.6"/>
<circle cx="0" cy="-3" r="15" fill="#cc304a" stroke-width="0"/>
<path fill="#fffaf1" d="M0 -14L10 -3L0 8L-10 -3Z" stroke-width="0"/>
</g>`,

    mask: `
<path fill="#344969" d="M9 31Q33 43 64 37Q95 43 119 31L113 74Q94 106 64 78Q34 106 15 74Z" stroke-width="2.6"/>
<path fill="#fff1bd" d="M24 52L52 62Q30 79 24 52Z" stroke-width="2.6"/>
<g transform="translate(128 0) scale(-1 1)">
<path fill="#fff1bd" d="M24 52L52 62Q30 79 24 52Z" stroke-width="2.6"/>
</g>
<path fill="none" stroke="#7694bd" stroke-width="4" d="M17 41L38 46M90 46L111 41"/>`,

    crime: `
<path fill="#743e81" d="M18 49L39 22L28 10Q75 4 103 34L113 56Z" stroke-width="2.6"/>
<path fill="#a385ff" d="M13 49Q64 27 115 49L120 70H8Z" stroke-width="2.6"/>
<g transform="translate(0 20)">
<path fill="#344969" d="M9 31Q33 43 64 37Q95 43 119 31L113 74Q94 106 64 78Q34 106 15 74Z" stroke-width="2.6"/>
<path fill="#fff1bd" d="M24 52L52 62Q30 79 24 52Z" stroke-width="2.6"/>
<g transform="translate(128 0) scale(-1 1)">
<path fill="#fff1bd" d="M24 52L52 62Q30 79 24 52Z" stroke-width="2.6"/>
</g>
<path fill="none" stroke="#7694bd" stroke-width="4" d="M17 41L38 46M90 46L111 41"/>
</g>`,

    gem: `
<path fill="#9ee9ff" d="M8 46L33 16H95L120 46L64 111Z" stroke-width="2.6"/>
<path fill="#419af2" d="M8 46H120L64 111Z" stroke-width="2.6"/>
<path fill="#63e8f3" d="M41 46L64 16L87 46L64 111Z" stroke-width="2.6"/>
<path fill="none" stroke="#262626" stroke-width="3" d="M33 16L41 46H87L95 16"/>
<path fill="none" stroke="#fffaf1" stroke-width="5" d="M21 40L32 27"/>`,

    trophy: `
<path fill="#ffbf42" d="M38 26H8Q7 69 45 70V60Q22 57 20 37H38Z" stroke-width="2.6"/>
<g transform="translate(128 0) scale(-1 1)">
<path fill="#ffbf42" d="M38 26H8Q7 69 45 70V60Q22 57 20 37H38Z" stroke-width="2.6"/>
</g>
<rect x="55" y="67" width="18" height="35" fill="#ffbf42" rx="4"/>
<path fill="#ffbf42" d="M30 17H98Q98 82 64 82Q30 82 30 17Z" stroke-width="2.6"/>
<rect x="26" y="12" width="76" height="10" fill="#fff1bd" rx="4"/>
<path fill="none" stroke="#fff1bd" stroke-width="5" d="M40 30L43 48"/>
<g transform="translate(44 27) scale(.32)">
<path fill="#ff8437" d="M64 8L81 43L120 49L92 77L98 116L64 98L30 116L36 77L8 49L47 43Z" stroke-width="2.6"/>
<path fill="#fff1bd" d="M64 19L62 63L20 53L52 49Z" stroke-width="0"/>
</g>
<rect x="31" y="94" width="66" height="22" fill="#98472d" rx="4"/>
<rect x="44" y="99" width="40" height="12" fill="#ffbf42" rx="4"/>`,

    store: `
<path fill="#a385ff" d="M19 39H109L118 114H10Z" stroke-width="2.6"/>
<path fill="#7453cc" d="M105 43L115 111H22L99 98Z" stroke-width="0"/>
<path fill="none" stroke="#262626" stroke-width="12" d="M42 49V32A22 22 0 0 1 86 32V49"/>
<path fill="none" stroke="#ffbf42" stroke-width="6" d="M42 49V32A22 22 0 0 1 86 32V49"/>
<g transform="translate(36 50) scale(.44)">
<path fill="#9ee9ff" d="M8 46L33 16H95L120 46L64 111Z" stroke-width="2.6"/>
<path fill="#419af2" d="M8 46H120L64 111Z" stroke-width="2.6"/>
<path fill="#63e8f3" d="M41 46L64 16L87 46L64 111Z" stroke-width="2.6"/>
<path fill="none" stroke="#262626" stroke-width="3" d="M33 16L41 46H87L95 16"/>
<path fill="none" stroke="#fffaf1" stroke-width="5" d="M21 40L32 27"/>
</g>`,

    god: `
<circle cx="64" cy="64" r="48" fill="#754bd4" stroke-width="2.6"/>
<circle cx="64" cy="64" r="40" fill="#a385ff" stroke-width="2.6"/>
<path fill="#ffbf42" d="M61 7H102L72 51H100L32 121L50 72H25Z" stroke-width="2.6"/>
<path fill="none" stroke="#fff1bd" stroke-width="5" d="M68 15H86M63 22L37 65"/>`,

    time: `
<path fill="#9ee9ff" d="M27 22H101Q101 47 72 64Q101 81 101 106H27Q27 81 56 64Q27 47 27 22Z" stroke-width="2.6"/>
<path fill="#ff8437" d="M37 39H91L64 63Z M32 104L64 80L96 104Z" stroke-width="0"/>
<path fill="none" stroke="#ff8437" stroke-width="4" d="M64 60V76"/>
<rect x="20" y="10" width="88" height="14" fill="#ffbf42" rx="4"/>
<rect x="20" y="104" width="88" height="14" fill="#ffbf42" rx="4"/>
<path fill="none" stroke="#fffaf1" stroke-width="4" d="M36 30H52"/>`,

    school: `
<rect x="13" y="51" width="102" height="61" fill="#ffbf64" rx="4"/>
<rect x="9" y="46" width="110" height="11" fill="#f34c48" rx="4"/>
<rect x="20" y="67" width="17" height="29" fill="#9ee9ff" rx="4"/>
<g transform="translate(128 0) scale(-1 1)">
<rect x="20" y="67" width="17" height="29" fill="#9ee9ff" rx="4"/>
</g>
<rect x="42" y="40" width="44" height="73" fill="#fff1bd" rx="4"/>
<rect x="51" y="82" width="26" height="31" fill="#419af2" rx="4"/>
<path fill="none" stroke="#262626" stroke-width="3" d="M64 83V112M64 9V32"/>
<path fill="#f34c48" d="M64 8L93 16L64 23Z M33 51L64 24L95 51Z" stroke-width="2.6"/>
<circle cx="64" cy="65" r="12" fill="#fffaf1" stroke-width="2.6"/>
<path fill="none" stroke="#262626" stroke-width="2.5" d="M64 58V65L69 68"/>
<rect x="8" y="110" width="112" height="7" fill="#c1d5e9" rx="4"/>`,

    degree: `
<path fill="#419af2" d="M27 49H101V88Q64 110 27 88Z" stroke-width="2.6"/>
<path fill="#344969" d="M6 46L64 18L122 46L64 74Z" stroke-width="2.6"/>
<path fill="none" stroke="#779cce" stroke-width="4" d="M24 45L64 26"/>
<path fill="none" stroke="#ffbf42" stroke-width="4" d="M64 45L107 56V89"/>
<circle cx="64" cy="45" r="5" fill="#ffbf42" stroke-width="2.6"/>
<path fill="#ffbf42" d="M107 81L98 107H116Z" stroke-width="2.6"/>
<circle cx="107" cy="83" r="6" fill="#ff8437" stroke-width="2.6"/>`,

    university: `
<rect x="18" y="42" width="92" height="65" fill="#344969" rx="4"/>
<rect x="21" y="43" width="12" height="60" fill="#fffaf1" rx="1"/>
<rect x="46" y="43" width="12" height="60" fill="#fffaf1" rx="1"/>
<rect x="71" y="43" width="12" height="60" fill="#fffaf1" rx="1"/>
<rect x="96" y="43" width="12" height="60" fill="#fffaf1" rx="1"/>
<path fill="#b3ceee" d="M8 42L64 10L120 42V50H8Z" stroke-width="2.6"/>
<circle cx="64" cy="32" r="9" fill="#ffbf42" stroke-width="2.6"/>
<rect x="15" y="99" width="98" height="10" fill="#fffaf1" rx="4"/>
<rect x="7" y="108" width="114" height="9" fill="#c1d5e9" rx="4"/>`,

    diploma: `
<g transform="rotate(-24 64 64)">
<rect x="12" y="35" width="104" height="56" fill="#fff1bd" rx="12"/>
<rect x="12" y="35" width="104" height="44" fill="#fffaf1" rx="10"/>
<rect x="50" y="35" width="26" height="45" fill="#f34c48" rx="4"/>
<path fill="#f34c48" d="M51 70L39 106L55 100L64 113L71 79L82 102L91 88L80 66Z" stroke-width="2.6"/>
<circle cx="64" cy="68" r="20" fill="#ffbf42" stroke-width="2.6"/>
<circle cx="64" cy="68" r="12" fill="#ff8437" stroke-width="2.6"/>
<path fill="none" stroke="#fff1bd" stroke-width="4" d="M59 65L64 60"/>
</g>`,

    clock: `
<g transform="rotate(-35 27 28)">
<rect x="7" y="14" width="42" height="24" fill="#f34c48" rx="11"/>
</g>
<path fill="none" stroke="#262626" stroke-width="9" d="M38 96L30 113"/>
<g transform="translate(128 0) scale(-1 1)">
<g transform="rotate(-35 27 28)">
<rect x="7" y="14" width="42" height="24" fill="#f34c48" rx="11"/>
</g>
<path fill="none" stroke="#262626" stroke-width="9" d="M38 96L30 113"/>
</g>
<circle cx="64" cy="66" r="49" fill="#419af2" stroke-width="2.6"/>
<circle cx="64" cy="66" r="40" fill="#fffaf1" stroke-width="2.6"/>
<path fill="none" stroke="#344969" stroke-width="6" d="M64 39V66L85 77"/>
<circle cx="64" cy="66" r="6" fill="#f34c48" stroke-width="2.6"/>
<path fill="none" stroke="#ff8437" stroke-width="5" d="M31 66H36M92 66H97M64 95V99"/>`,

    career: `
<rect x="42" y="16" width="44" height="27" fill="#98472d" rx="8"/>
<rect x="50" y="24" width="28" height="17" fill="#fff1bd" rx="4"/>
<rect x="10" y="38" width="108" height="73" fill="#75372a" rx="9"/>
<rect x="10" y="34" width="108" height="71" fill="#b95c34" rx="9"/>
<rect x="26" y="39" width="11" height="65" fill="#8c422e" rx="2"/>
<g transform="translate(128 0) scale(-1 1)">
<rect x="26" y="39" width="11" height="65" fill="#8c422e" rx="2"/>
</g>
<path fill="#df8141" d="M10 46Q10 34 20 34H108Q118 34 118 46V63Q64 87 10 63Z" stroke-width="2.6"/>
<path fill="none" stroke="#ffb36d" stroke-width="4" d="M17 51V46Q17 41 24 41H103"/>
<rect x="50" y="63" width="28" height="25" fill="#ffbf42" rx="4"/>
<path fill="none" stroke="#fff1bd" stroke-width="3" d="M55 68H73"/>
<path fill="none" stroke="#98472d" stroke-width="4" d="M64 75V81"/>
<circle cx="30" cy="61" r="3" fill="#fff1bd" stroke-width="0"/>
<g transform="translate(128 0) scale(-1 1)">
<circle cx="30" cy="61" r="3" fill="#fff1bd" stroke-width="0"/>
</g>`,

    startup: `
<g transform="rotate(40 64 64)">
<path fill="#ff7e28" d="M49 92Q47 113 64 132Q81 113 79 92Z" stroke-width="2.6"/>
<path fill="#ffef79" d="M58 97L64 122L71 97Z" stroke-width="0"/>
<path fill="#f34c48" d="M42 54Q19 69 25 101L51 85Z" stroke-width="2.6"/>
<g transform="translate(128 0) scale(-1 1)">
<path fill="#f34c48" d="M42 54Q19 69 25 101L51 85Z" stroke-width="2.6"/>
</g>
<rect x="46" y="86" width="36" height="13" fill="#344969" rx="4"/>
<path fill="#fffaf1" d="M64 -5C34 14 36 64 47 89H81C92 64 94 14 64 -5Z" stroke-width="2.6"/>
<path fill="#b6d6ed" d="M75 14Q87 51 67 87H80Q94 42 75 14Z" stroke-width="0"/>
<path fill="#f34c48" d="M44 23Q49 4 64 -5Q78 4 84 23Z" stroke-width="2.6"/>
<circle cx="64" cy="47" r="15" fill="#344969" stroke-width="2.6"/>
<circle cx="64" cy="47" r="10" fill="#9ee9ff" stroke-width="2.6"/>
<path fill="none" stroke="#fffaf1" stroke-width="3" d="M59 47L64 42"/>
<path fill="none" stroke="#db443c" stroke-width="5" d="M46 80H82"/>
</g>
<path fill="#ffbf42" d="M30 20L33 30L43 33L33 36L30 46L27 36L17 33L27 30ZM105 80L108 88L116 91L108 94L105 102L102 94L94 91L102 88Z" stroke-width="1.5"/>`,

    company: `
<rect x="43" y="12" width="62" height="102" fill="#419af2" rx="4"/>
<rect x="83" y="12" width="22" height="102" fill="#344969" rx="4"/>
<rect x="14" y="48" width="47" height="66" fill="#64d8dc" rx="4"/>
<path fill="none" stroke="#fffaf1" stroke-width="9" d="M55 26H72M55 40H72M26 62H48M26 79H48M94 27V33M94 46V52M94 65V71"/>
<rect x="28" y="92" width="18" height="22" fill="#344969" rx="4"/>
<rect x="8" y="109" width="110" height="9" fill="#c1d5e9" rx="4"/>`,

    poll: `
<rect x="12" y="51" width="104" height="63" fill="#419af2" rx="4"/>
<path fill="#344969" d="M12 54L23 38H105L116 54Z" stroke-width="2.6"/>
<path fill="none" stroke="#262626" stroke-width="5" d="M27 47H101"/>
<path fill="#fffaf1" d="M38 47L32 11L89 6L96 47Z" stroke-width="2.6"/>
<path fill="none" stroke="#1ab584" stroke-width="7" d="M51 28L61 37L78 17"/>
<g transform="translate(38 58) scale(.41)">
<path fill="#ffbf42" d="M64 8L81 43L120 49L92 77L98 116L64 98L30 116L36 77L8 49L47 43Z" stroke-width="2.6"/>
<path fill="#fff1bd" d="M64 19L62 63L20 53L52 49Z" stroke-width="0"/>
</g>`,

    microphone: `
<g transform="rotate(38 64 64)">
<path fill="#344969" d="M43 52H85L76 119H52Z" stroke-width="2.6"/>
<circle cx="64" cy="35" r="33" fill="#c1d5e9" stroke-width="2.6"/>
<path fill="none" stroke="#fffaf1" stroke-width="5" d="M42 30Q46 16 59 14"/>
<rect x="30" y="30" width="68" height="11" fill="#344969" rx="4"/>
<rect x="45" y="67" width="38" height="12" fill="#ffbf42" rx="4"/>
<path fill="none" stroke="#9ee9ff" stroke-width="5" d="M64 89V98"/>
</g>`,

    memoir: `
<g transform="rotate(10 64 64)">
<rect x="21" y="14" width="86" height="100" fill="#98472d" rx="9"/>
<rect x="25" y="90" width="80" height="18" fill="#fff1bd" rx="4"/>
<rect x="21" y="11" width="86" height="85" fill="#4866be" rx="7"/>
<path fill="none" stroke="#344969" stroke-width="5" d="M34 14V93"/>
<rect x="44" y="28" width="51" height="29" fill="#fff1bd" rx="4"/>
<path fill="none" stroke="#98472d" stroke-width="4" d="M53 38H85M53 47H75"/>
<path fill="#f34c48" d="M76 99H92V119L84 113L76 119Z" stroke-width="2.6"/>
</g>`,

    retired: `
<circle cx="78" cy="47" r="34" fill="#ffbf42" stroke-width="2.6"/>
<path fill="#9ee9ff" d="M9 66Q32 54 64 66T119 66V90H9Z" stroke-width="2.6"/>
<path fill="#ffcb74" d="M8 99Q48 70 120 101L107 112H19Z" stroke-width="2.6"/>
<g transform="rotate(-25 49 42)">
<path fill="none" stroke="#98472d" stroke-width="6" d="M49 30V96"/>
<path fill="#f34c48" d="M7 42Q49 -17 91 42Z" stroke-width="2.6"/>
<path fill="#fffaf1" d="M33 42Q49 -17 65 42Z" stroke-width="2.6"/>
</g>`,

    star: `
<path fill="#ffbf42" d="M64 8L81 43L120 49L92 77L98 116L64 98L30 116L36 77L8 49L47 43Z" stroke-width="2.6"/>
<path fill="#fff1bd" d="M64 19L62 63L20 53L52 49Z" stroke-width="0"/>`,

    market: `
<rect x="16" y="39" width="96" height="68" fill="#ffe1a7" rx="4"/>
<rect x="23" y="60" width="42" height="33" fill="#9ee9ff" rx="4"/>
<path fill="none" stroke="#fffaf1" stroke-width="4" d="M30 79L43 66M37 85L56 66"/>
<rect x="71" y="59" width="33" height="48" fill="#344969" rx="4"/>
<rect x="77" y="65" width="21" height="23" fill="#9ee9ff" rx="4"/>
<circle cx="80" cy="96" r="3" fill="#ffbf42" stroke-width="0"/>
<rect x="10" y="104" width="108" height="9" fill="#adbcd0" rx="4"/>
<rect x="20" y="14" width="88" height="12" fill="#98472d" rx="4"/>
<path fill="#f34c48" d="M21 23h17.2L31 45V49a11 11 0 0 1 -22 0V45Z" stroke-width="2.1"/>
<path fill="#fffaf1" d="M38.2 23h17.2L53 45V49a11 11 0 0 1 -22 0V45Z" stroke-width="2.1"/>
<path fill="#f34c48" d="M55.4 23h17.2L75 45V49a11 11 0 0 1 -22 0V45Z" stroke-width="2.1"/>
<path fill="#fffaf1" d="M72.6 23h17.2L97 45V49a11 11 0 0 1 -22 0V45Z" stroke-width="2.1"/>
<path fill="#f34c48" d="M89.8 23h17.2L119 45V49a11 11 0 0 1 -22 0V45Z" stroke-width="2.1"/>
<path fill="none" stroke="#262626" stroke-width="2" d="M10 45H118"/>
<rect x="20" y="91" width="48" height="7" fill="#cc7746" rx="4"/>`,

    invest: `
<rect x="14" y="76" width="21" height="34" fill="#344969" rx="4"/>
<rect x="42" y="60" width="21" height="50" fill="#419af2" rx="4"/>
<rect x="70" y="43" width="21" height="67" fill="#9ee9ff" rx="4"/>
<path fill="#38d9ab" d="M7 56L42 25L61 37L87 16L78 8L117 9L111 45L101 32L62 58L44 46L17 70Z" stroke-width="2.6"/>
<path fill="none" stroke="#b9f9cb" stroke-width="3" d="M15 56L42 31L61 42L91 19"/>
<g transform="translate(89 85)">
<circle cx="3" cy="4" r="29" fill="#bd6a20" stroke-width="2.6"/>
<circle cx="0" cy="0" r="29" fill="#ffbf42" stroke-width="2.6"/>
<circle cx="0" cy="0" r="22" fill="#ffdf79" stroke-width="1.6"/>
<path fill="none" stroke="#a7581c" stroke-width="5" d="M8 -11H-2C-14 -11 -14 0 0 0S14 11 2 11H-8M0 -16V16"/>
</g>`,

    lock: `
<rect x="32" y="10" width="64" height="72" fill="#c1d5e9" rx="30"/>
<rect x="45" y="24" width="38" height="55" fill="#344969" rx="18"/>
<rect x="16" y="52" width="96" height="63" fill="#ff8437" rx="10"/>
<rect x="16" y="50" width="96" height="55" fill="#ffbf42" rx="10"/>
<path fill="none" stroke="#fff1bd" stroke-width="5" d="M26 69V61H46"/>
<circle cx="64" cy="74" r="10" fill="#344969" stroke-width="2.6"/>
<path fill="none" stroke="#344969" stroke-width="8" d="M64 75V91"/>`,

    home: `
<rect x="22" y="51" width="84" height="61" fill="#fff1bd" rx="4"/>
<path fill="#f34c48" d="M7 55L64 9L121 55L112 66L64 28L16 66Z" stroke-width="2.6"/>
<rect x="35" y="66" width="26" height="24" fill="#9ee9ff" rx="4"/>
<rect x="71" y="65" width="23" height="47" fill="#98472d" rx="4"/>
<path fill="none" stroke="#262626" stroke-width="3" d="M48 66V90M35 78H61"/>
<circle cx="78" cy="90" r="3" fill="#ffbf42" stroke-width="0"/>
<rect x="11" y="109" width="106" height="8" fill="#80d24a" rx="4"/>`,

    manager: `
<rect x="23" y="19" width="82" height="97" fill="#98472d" rx="8"/>
<rect x="30" y="26" width="68" height="83" fill="#fffaf1" rx="4"/>
<rect x="43" y="9" width="42" height="21" fill="#c1d5e9" rx="4"/>
<g transform="translate(35 32) scale(.45)">
<rect x="22" y="51" width="84" height="61" fill="#fff1bd" rx="4"/>
<path fill="#f34c48" d="M7 55L64 9L121 55L112 66L64 28L16 66Z" stroke-width="2.6"/>
<rect x="35" y="66" width="26" height="24" fill="#9ee9ff" rx="4"/>
<rect x="71" y="65" width="23" height="47" fill="#98472d" rx="4"/>
<path fill="none" stroke="#262626" stroke-width="3" d="M48 66V90M35 78H61"/>
<circle cx="78" cy="90" r="3" fill="#ffbf42" stroke-width="0"/>
<rect x="11" y="109" width="106" height="8" fill="#80d24a" rx="4"/>
</g>
<path fill="none" stroke="#419af2" stroke-width="5" d="M42 93H75"/>
<g transform="rotate(34 95 84)">
<circle cx="95" cy="68" r="18" fill="#ffbf42" stroke-width="2.6"/>
<circle cx="95" cy="68" r="7" fill="#fffaf1" stroke-width="2.6"/>
<path fill="#ffbf42" d="M89 85H101V98H111V109H101V116H89Z" stroke-width="2.6"/>
</g>`,

    car: `
<rect x="16" y="78" width="20" height="30" fill="#344969" rx="4"/>
<g transform="translate(128 0) scale(-1 1)">
<rect x="16" y="78" width="20" height="30" fill="#344969" rx="4"/>
</g>
<path fill="#419af2" d="M11 68L23 58L34 30Q64 22 94 30L105 58L117 68V96H11Z" stroke-width="2.6"/>
<path fill="#9ee9ff" d="M33 56L42 35H86L95 56Z" stroke-width="2.6"/>
<path fill="none" stroke="#fffaf1" stroke-width="5" d="M47 50L57 40"/>
<rect x="18" y="68" width="22" height="13" fill="#fff1bd" rx="4"/>
<g transform="translate(128 0) scale(-1 1)">
<rect x="18" y="68" width="22" height="13" fill="#fff1bd" rx="4"/>
</g>
<rect x="43" y="81" width="42" height="12" fill="#344969" rx="4"/>`,
};

export function menuIcon(key, size = 32) {
    if (!Object.hasOwn(artwork, key)) return '';
    const px = Number.isFinite(size) && size > 0 ? size : 32;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="${px}" height="${px}"
        data-menu-icon="${key}" class="shrink-0 pointer-events-none" aria-hidden="true" focusable="false"
        stroke="#262626" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${artwork[key]}</svg>`;
}
