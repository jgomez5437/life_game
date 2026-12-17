// Artwork uses a shared 128-unit canvas for the skill list and detail view.
const designs = {
    coding: `
<path fill="#95a9c7" d="M34 73L32 21Q32 15 39 16L113 29Q118 30 118 36V87L86 109L6 95V89Z"/>
<path fill="#4c6281" d="M6 89L85 102L118 82V88L86 110L6 96Z"/>
<path fill="#d6e5f3" d="M34 70L117 83L85 103L6 89Z"/>
<path fill="#344961" d="M34 71L30 21Q30 17 35 18L110 31Q115 32 115 37L116 85Z"/>
<path fill="#123049" d="M39 66L36 25L109 37L110 78Z" stroke="#82a3be" stroke-width="1.6"/>
<g transform="matrix(1 .17 .055 1 37 25)">
<path fill="#235474" stroke="none" d="M0 0H71V8H0Z"/>
<circle cx="5" cy="4" r="1.9" stroke="none" fill="#ff8070"/><circle cx="11" cy="4" r="1.9" stroke="none" fill="#ffdf62"/><circle cx="17" cy="4" r="1.9" stroke="none" fill="#46e0b5"/>
<path d="M22 16L12 24L22 32M49 16L59 24L49 32" fill="none" stroke="#51eed5" stroke-width="5"/>
<path d="M40 13L31 35" stroke="#f8fffe" stroke-width="4.5"/>
</g>
<g transform="matrix(1 .166 -1.45 1 37 74)">
<rect width="68" height="9" rx="1.5" fill="#40526a" stroke-width="1"/>
<path d="M0 3H68M0 6H68M6 0v9M13 0v9M20 0v9M27 0v9M34 0v9M41 0v9M48 0v9M55 0v9M62 0v9" stroke="#97b4cc" stroke-width=".8"/>
<rect x="23" y="11" width="21" height="4" rx=".7" fill="#a4bed5" stroke="#667b98" stroke-width=".8"/>
</g>`,

    guitar: `
<g transform="rotate(44 64 64) translate(21 -7)">
<path transform="translate(3 3)" d="M54 75C42 82 39 68 42 58Q43 51 37 55C21 66 35 82 23 92C5 109 17 137 42 137C68 137 76 115 65 99C55 86 68 83 63 70Q60 64 58 70Z" fill="#94233d"/>
<path d="M54 75C42 82 39 68 42 58Q43 51 37 55C21 66 35 82 23 92C5 109 17 137 42 137C68 137 76 115 65 99C55 86 68 83 63 70Q60 64 58 70Z" fill="#f14342"/>
<path d="M20 118Q15 104 29 92M33 78Q30 64 38 60" fill="none" stroke="#ffb298" stroke-width="3"/>
<path d="M29 127Q49 139 62 117" fill="none" stroke="#c02538" stroke-width="4"/>
<path d="M38 76Q32 90 46 111Q57 123 59 110Q52 88 59 80Q48 86 38 76Z" fill="#fff4d6" stroke-width="1.6"/>
<path d="M37 84L39 22H49L50 84Z" fill="#804936"/>
<path d="M39 26L35 10Q34 1 42 2L53 8L49 26Z" fill="#ffbf60"/>
<path d="M38 21L50 21M36 16L50 16M35 11L50 11" stroke-width="1.6"/>
<circle cx="34" cy="10" r="2.1" fill="#dce8f2" stroke-width="1.3"/><circle cx="35" cy="15" r="2.1" fill="#dce8f2" stroke-width="1.3"/><circle cx="36" cy="20" r="2.1" fill="#dce8f2" stroke-width="1.3"/>
<path d="M39 29h10M39 34.6h10M39 40.2h10M39 45.8h10M39 51.4h10M39 57h10M39 62.599999999999994h10M39 68.19999999999999h10M39 73.8h10M39 79.4h10" stroke="#e2b887" stroke-width="1.3"/>
<path d="M36 88H51M36 98H51" stroke-width="5"/>
<rect x="35" y="105" width="17" height="6" rx="1" fill="#abc4d4"/>
<path d="M42 23L41 108M46 23L46 108" stroke="#fff4ce" stroke-width="1"/>
<circle cx="55" cy="114" r="2.6" fill="#fff0b8" stroke-width="1.4"/>
</g>`,

    saxophone: `
<g transform="rotate(15 64 64)">
<path fill="#ffbd39" d="M39 24Q62 2 64 31L68 89C70 108 90 99 84 83L80 74L101 67C119 128 53 138 48 95L51 32Q51 23 42 31Z"/>
<path d="M61 33L64 91C67 116 99 101 88 81" fill="none" stroke="#c7711d" stroke-width="5"/>
<path d="M46 21Q58 14 59 25M54 35L52 90Q52 107 69 112" fill="none" stroke="#fff49c" stroke-width="3"/>
<path d="M22 31L37 20L45 30L25 36Z" fill="#40485e"/>
<path d="M39 20L45 29" stroke="#ffd974" stroke-width="4"/>
<path fill="#ed931e" d="M70 56Q82 68 83 84L104 79Q99 60 111 49Z"/>
<path d="M81 58L89 78L96 76L95 55" fill="#ffdb56" stroke="none"/>
<ellipse cx="90" cy="53" rx="24" ry="11" transform="rotate(-12 90 53)" fill="#ffcf4c"/>
<ellipse cx="90" cy="53" rx="18" ry="6.5" transform="rotate(-12 90 53)" fill="#904322" stroke-width="1.8"/>
<path d="M77 55Q84 49 98 49" stroke="#542e26" stroke-width="3" fill="none"/>
<path d="M84 83L104 78M50 34H64M47 44L46 84M60 40L61 91" fill="none" stroke-width="2"/>
<path d="M47 44h11"/><circle cx="55" cy="44" r="4.4" fill="#fff2b5" stroke-width="1.8"/><path d="M47 54h11"/><circle cx="58" cy="54" r="4.4" fill="#fff2b5" stroke-width="1.8"/><path d="M47 64h11"/><circle cx="55" cy="64" r="4.4" fill="#fff2b5" stroke-width="1.8"/><path d="M47 74h11"/><circle cx="58" cy="74" r="4.4" fill="#fff2b5" stroke-width="1.8"/><path d="M47 84h11"/><circle cx="55" cy="84" r="4.4" fill="#fff2b5" stroke-width="1.8"/>
<circle cx="63" cy="97" r="5" fill="#ffdb65"/><circle cx="72" cy="105" r="5" fill="#ffdb65"/>
</g>`,

    leadership: `
<g transform="rotate(-18 64 64)">
<path fill="#405270" d="M31 68L36 102Q37 109 44 109H55L48 66Z"/>
<path d="M39 82L46 81M40 90L47 89M41 98L48 97" stroke="#879abe"/>
<rect x="9" y="42" width="43" height="31" rx="9" fill="#ed5839"/>
<path d="M17 44V71M24 44V71" stroke="#a32a27"/>
<path fill="#fff3d9" d="M37 42Q62 41 90 17V98Q64 75 37 73Z"/>
<path fill="#efc69d" stroke="none" d="M39 62Q63 64 87 75V93Q60 72 39 71Z"/>
<path d="M44 49L69 42" stroke="#fff" stroke-width="5"/>
<ellipse cx="90" cy="57" rx="18" ry="41" fill="#ff6747"/>
<ellipse cx="91" cy="57" rx="12" ry="33" fill="#9b3024"/>
<path fill="#ffbd45" d="M79 47Q96 45 96 57T79 68Q77 57 79 47Z"/>
<path d="M113 48L119 43M114 58H123M113 68L119 73" stroke="#ffd160" stroke-width="4"/>
</g>`,

    martial_arts: `
<path fill="#f8fafc" d="M47 14H81L99 25L122 69L100 82L91 66L96 112Q64 121 32 112L37 66L28 82L6 69L29 25Z"/>
<path fill="#c8daea" stroke="none" d="M37 43L46 76L38 111L34 110L39 62L29 78L13 69L21 65L29 69ZM89 45L89 68L94 110L78 114L76 83Z"/>
<path fill="#53637a" d="M47 14H81L64 44Z"/>
<path fill="#dde8f4" d="M47 14L70 48L62 58L38 20Z"/>
<path fill="#fff" d="M81 14L42 76L55 79L90 20Z"/>
<path d="M17 59L32 68M96 68L112 59M57 91L46 114" fill="none"/>
<path fill="#333846" d="M34 74Q64 78 94 74V86Q64 90 34 86Z"/>
<path fill="#252937" d="M62 81L43 103L53 110L65 87L81 108L89 99L67 80Z"/>
<path d="M49 98L55 102M79 98L84 93" stroke="#ffba40" stroke-width="3"/>
<rect x="56" y="74" width="16" height="15" rx="4" fill="#49536a"/>
<circle cx="82" cy="53" r="7" fill="#ef4646"/>`,

    culinary: `
<path fill="#cfdae9" d="M11 63V81Q12 112 54 112Q91 112 95 80V63Z"/>
<path fill="#7187a4" stroke="none" d="M16 81Q49 97 93 74Q90 109 54 110Q22 110 16 81"/>
<path d="M33 97Q43 101 59 100" stroke="#c9e3eb" stroke-width="4" fill="none"/>
<path fill="#4c5b70" d="M85 65L116 35Q125 31 124 42L91 78Z"/>
<path d="M104 52L116 41" stroke="#f59b39" stroke-width="5"/>
<ellipse cx="53" cy="63" rx="43" ry="23" fill="#374559" stroke="#b1c8dc" stroke-width="5"/>
<path fill="#fff5cb" d="M21 60C22 45 37 52 45 46C59 34 77 48 74 56C74 66 87 67 76 75C60 84 48 73 35 76Q18 75 21 60Z"/>
<ellipse cx="49" cy="61" rx="15" ry="11" fill="#ffb520" stroke="#ae5a18"/>
<path d="M40 59Q42 55 47 55M37 35C24 21 44 22 36 10M58 30C48 20 67 17 60 7" fill="none" stroke="#fff5db" stroke-width="4"/>`,

    design: `
<path fill="#bc6837" d="M97 34C58 0 4 42 9 81C14 118 59 124 62 108C64 98 53 91 69 88C89 86 124 101 115 60Z"/>
<path fill="#ffcb79" fill-rule="evenodd" d="M95 26C57 0 4 32 9 73C14 110 59 116 62 100C64 90 53 83 69 80C89 78 124 93 115 52Q110 36 95 26ZM32 77C38 65 55 78 49 87C43 97 27 87 32 77Z"/>
<circle cx="26" cy="57" r="9" fill="#26beb1"/><circle cx="43" cy="35" r="10" fill="#447bff"/>
<circle cx="70" cy="29" r="9" fill="#a25aea"/><circle cx="96" cy="43" r="9" fill="#f24d47"/>
<circle cx="100" cy="66" r="8" fill="#fff9da"/>
<path fill="#157e89" d="M51 69L62 57Q112 120 101 118Q94 118 51 69Z"/>
<path fill="#d1e4f1" d="M47 66L60 55L72 71L61 80Z"/>
<path fill="#99352a" d="M60 56Q56 34 30 43C44 48 31 74 50 67Z"/>
<path d="M35 43Q49 38 56 48L41 54Z" fill="#ff684e" stroke="none"/>`,

    trades_tech: `
<g transform="rotate(-40 64 64)">
<path d="M55 49C23 30 50 2 53 2V30L64 37L75 30V2C101 17 92 42 73 49L77 111A13 13 0 0 1 51 111Z" fill="#a6bfd3"/>
<path d="M57 59L54 108M48 13Q37 30 54 41" stroke="#e8f7ff" stroke-width="4" fill="none"/>
<path d="M68 51L71 98" stroke="#5e7896" stroke-width="5"/>
<circle cx="64" cy="111" r="6" fill="#374659"/>
</g>
<g transform="rotate(42 64 64)">
<path fill="#d5e5ef" d="M59 76V27L56 21L59 3H69L72 21L69 27V76Z"/>
<rect x="50" y="63" width="28" height="56" rx="12" fill="#f47a27"/>
<rect x="48" y="62" width="32" height="10" rx="3" fill="#ffc13d"/>
<path d="M58 81V105M69 81V105" stroke="#913724" stroke-width="4"/>
</g>`,

    conditioning: `
<g transform="rotate(-35 64 64)">
<rect x="3" y="56" width="122" height="16" rx="5" fill="#9db4ca"/>
<path d="M42 60H86" stroke="#eefaff" stroke-width="4"/>
${[0, 1].map(i => `<g transform="translate(${128*i} 0) scale(${1-2*i} 1)">
<rect x="11" y="38" width="18" height="52" rx="6" fill="#414e68"/>
<rect x="22" y="28" width="24" height="72" rx="7" fill="#667795"/>
<path d="M28 37V87M16 46V74" stroke="#a5bad5" stroke-width="3"/>
<rect x="34" y="29" width="12" height="70" rx="5" fill="#3086dc"/>
<path d="M39 39V65" stroke="#6bd9ff" stroke-width="3"/>
</g>`).join('')}
</g>`,

    football: `
<g transform="rotate(-38 64 64)">
<path d="M4 64C4 43 41 25 64 25S124 44 124 64S87 103 64 103S4 85 4 64Z" fill="#ac4828"/>
<path d="M9 62Q57 1 117 56Q65 27 9 62" fill="#de7b43" stroke="none"/>
<path d="M7 69Q59 103 122 61Q117 91 69 101Q27 100 7 69" fill="#743125" stroke="none"/>
<path d="M22 39Q8 64 22 89L32 95Q18 64 32 33ZM106 39Q120 64 106 89L96 95Q110 64 96 33Z" fill="#ffefcd" stroke-width="1.6"/>
<path d="M7 62Q64 52 121 62" fill="none"/>
<path d="M42 57H86M46 51V63M55 50V62M64 50V62M73 50V62M82 51V63" stroke="#fff5df" stroke-width="4.5"/>
</g>`,

    basketball: `
<g transform="rotate(-25 64 64)">
<circle cx="64" cy="64" r="51" fill="#f58325"/>
<path fill="#ce4c1a" stroke="none" d="M24 94C63 119 116 71 104 34A50 50 0 0 1 24 94"/>
<path d="M28 43Q43 15 73 22" stroke="#ffbb55" stroke-width="6" fill="none"/>
<path d="M13 64Q64 45 115 64M65 13Q39 56 65 115M30 26C59 52 33 88 24 96M96 25C54 41 76 95 99 100" fill="none" stroke-width="4"/>
</g>`,

    baseball: `
<g transform="rotate(32 64 64)">
<circle cx="64" cy="64" r="50" fill="#fff6df"/>
<path fill="#ced6de" stroke="none" d="M21 87Q97 111 97 29A49 49 0 0 1 21 87"/>
<path d="M28 58Q34 31 60 26" fill="none" stroke="#fff" stroke-width="7"/>
${[0,1].map(i=>`<g transform="translate(${128*i} 0) scale(${1-2*i} 1)">
<path d="M37 22Q68 64 37 106" fill="none" stroke="#b73530"/>
<path d="M38 32L44 33L45 27M43 41L48 42L50 36M45 51L51 52L54 46M47 61L52 64L57 60M47 71L52 75L57 72M44 80L49 85L54 83M40 89L45 94L50 93M35 98L40 102L44 101" stroke="#db3934" fill="none" stroke-width="3.2"/>
</g>`).join('')}
</g>`,

    soccer: `
<g transform="rotate(12 64 64)">
<circle cx="64" cy="64" r="51" fill="#f5f9ff"/>
<path fill="#becddd" stroke="none" d="M16 78Q90 109 94 24A50 50 0 0 1 16 78"/>
<path fill="#283447" d="M64 39L84 54L76 77H52L44 54ZM49 16Q64 10 79 16L76 21H52ZM15 53Q19 36 31 26L35 38L24 55ZM113 53Q109 36 97 26L93 38L104 55ZM24 95L27 80L46 89L48 110ZM104 95L101 80L82 89L80 110ZM50 113L64 104L78 113Q64 117 50 113Z"/>
<path d="M64 39V21M44 54L24 55M84 54L104 55M52 77L46 89M76 77L82 89M27 80L13 69M101 80L115 69M35 38L52 21M93 38L76 21M46 89L64 104L82 89" fill="none"/>
</g>`,

    piano: `
<path fill="#667d9c" d="M16 64L22 104L28 103L30 68M75 73L78 118L85 117L89 68M105 49L107 86L113 83L116 48"/>
<path d="M23 103L28 102M78 117L85 116M107 86L113 83" stroke="#ffc453" stroke-width="4"/>
<path fill="#223047" d="M44 70L46 96L60 99L64 72"/>
<path d="M49 95L44 101M55 96L50 102M61 97L56 103" stroke="#fdb945" stroke-width="3"/>
<path fill="#415778" d="M10 53L31 43L117 37V57L85 87L10 71Z"/>
<path fill="#d7993d" d="M28 45Q57 19 102 28Q127 32 112 48L86 69Z"/>
<path d="M43 43L88 55M53 38L95 50M62 34L102 45" stroke="#ffdf8a"/>
<path fill="#728eaf" d="M28 45L30 12L85 23C99 25 89 32 107 32Q122 33 117 42L91 57Z"/>
<path fill="#394f76" d="M30 18L78 28C85 30 77 39 110 39L90 52L30 41Z" stroke="none"/>
<path d="M33 14L82 24M91 56L107 42" stroke="#ffd674" stroke-width="3"/>
<path fill="#354968" d="M10 53L24 42L94 56L85 70Z"/>
<g transform="matrix(1 .21 -.89 .85 24 50)">
<rect width="70" height="14" fill="#fff9e9"/>
${Array.from({length:13},(_,i)=>`<path d="M${5+i*5} 0v14" stroke-width="1"/>${[2,6,9].includes(i)?'':`<path d="M${5+i*5} 0v7" stroke-width="3"/>`}`).join('')}
</g>`,

    drums: `
<path d="M25 27V89L12 101M25 89L34 102M104 23V88L93 99M104 88L118 98" fill="none" stroke="#abbad3" stroke-width="4"/>
<g fill="#ffcb43">
<path d="M4 31Q11 23 19 23Q22 14 29 22Q44 21 46 25Q29 33 4 31Z"/>
<path d="M81 21Q86 17 98 17Q105 9 109 19Q118 21 124 28Q104 29 81 21Z"/>
</g>
${[[11,53,29,29],[87,55,29,27],[32,34,27,24],[61,33,27,24]].map(([x,y,w,h])=>`<g transform="translate(${x} ${y})">
<rect width="${w}" height="${h}" rx="5" fill="#dc4146"/>
<ellipse cx="${w/2}" rx="${w/2}" ry="5" fill="#fff6dc"/>
<path d="M6 6V${h-4}M${w-6} 6V${h-4}" stroke="#ced8e3" stroke-width="3"/>
</g>`).join('')}
<path d="M38 93L30 110M87 93L97 110" stroke="#a8bbcc" stroke-width="5"/>
<circle cx="66" cy="82" r="32" fill="#b52837"/>
<circle cx="60" cy="84" r="32" fill="#c2cfdf"/>
<circle cx="60" cy="84" r="26" fill="#29354b"/>
<circle cx="71" cy="95" r="6" fill="#141927"/>
<path d="M41 79Q46 64 62 65" fill="none" stroke="#647b99" stroke-width="4"/>`,

    bass: `
<g transform="translate(12 5) scale(.94) rotate(43 64 64)">
<path fill="#157782" d="M58 84C45 84 54 57 46 59C36 63 48 88 34 99C13 117 36 139 58 135C82 134 94 121 84 105C74 92 94 75 84 76C78 76 78 88 69 85Z"/>
<path fill="#38c8ae" d="M57 81C44 81 53 54 45 56C35 60 47 85 33 96C12 114 35 136 57 132C81 131 93 118 83 102C73 89 93 72 83 73C77 73 77 85 68 82Z"/>
<path d="M31 115Q26 108 38 98M44 86L46 74" stroke="#a1ffdf" stroke-width="3" fill="none"/>
<path fill="#22334c" d="M50 77C43 99 57 102 71 115C86 122 73 97 79 83L65 86Z"/>
<path fill="#e6a051" d="M56 89L58 12L51 2Q48 -9 60 -8L70 1L68 88Z"/>
<path d="M56 12H69M56 20H69M56 29H69M56 38H69M56 47H69M56 55H69M56 62H69M56 69H69M56 75H69M56 81H69" stroke-width="1.6"/>
<path d="M51 -4H47M54 2H50M58 7H54M60 12H56" stroke="#bccddd" stroke-width="3.5"/>
<path d="M54 93H70M54 103H70" stroke="#fff1d4" stroke-width="4"/>
<rect x="51" y="110" width="20" height="7" rx="1" fill="#c6d4e2"/>
<path d="M60 4L56 113M62 4L60 113M64 4V113M66 4L68 113" stroke="#664333" stroke-width=".9"/>
<circle cx="75" cy="118" r="3" fill="#f9ca61"/>
</g>`,

    violin: `
<path d="M36 116L118 22" stroke="#a26130" stroke-width="5"/>
<path d="M44 115L119 28" stroke="#fff0cb" stroke-width="2"/>
<g transform="translate(9 5) scale(.94) rotate(40 64 64) translate(-9 -3)">
<path d="M29 76C23 56 37 44 56 55Q64 61 72 55C92 44 105 59 99 76C86 74 86 92 96 92C115 123 82 139 64 130C41 141 15 120 31 92C44 94 43 74 29 76Z" transform="translate(0 3) scale(.86 1) translate(10 0)" fill="#963d20"/>
<path d="M34 73C30 53 42 45 56 52Q64 56 72 52C88 45 98 57 94 73C82 71 81 89 91 89C107 120 81 135 64 127C44 138 21 117 37 89C48 90 47 71 34 73Z" fill="#ef8a28"/>
<path d="M41 66Q41 56 51 57M39 104L42 96M86 111Q83 119 73 120" stroke="#ffc963" stroke-width="4" fill="none"/>
<rect x="58" y="3" width="12" height="35" rx="5" fill="#bc5721"/>
<path d="M53 13H74M53 22H74" stroke-width="4"/>
<circle cx="64" cy="3" r="7" fill="#e98629"/>
<path fill="#383849" d="M59 25H69L73 78H55ZM56 100H72L67 125H61Z"/>
<path d="M51 78C56 74 47 99 45 93M82 78C77 73 78 98 74 93" stroke-width="3" fill="none"/>
<path d="M55 90H73" stroke="#ffdf94" stroke-width="5"/>
<path d="M62 24L61 103M66 24L67 103" stroke="#f5d4a2" stroke-width="1.2"/>
</g>`,

    vocals: `
<g transform="rotate(36 64 64)">
<path fill="#394863" d="M44 51L53 119Q64 126 75 119L84 51Z"/>
<path d="M51 67L58 114" stroke="#879db9" stroke-width="4"/>
<path d="M54 117H74" stroke="#151e31" stroke-width="5"/>
<rect x="60" y="76" width="10" height="22" rx="5" fill="#182536"/>
<circle cx="65" cy="82" r="3" fill="#53edbf" stroke="none"/>
<circle cx="64" cy="35" r="32" fill="#9cb6d0"/>
<path d="M37 29Q43 6 69 7Q95 10 91 35Z" fill="#e8f4ff" stroke="none"/>
<path d="M38 19Q64 25 90 19M45 10Q64 15 83 10M34 45Q64 51 94 45M44 58Q64 62 84 58M55 6Q36 34 55 64M73 6Q92 34 73 64M64 5V65" stroke="#526883" fill="none" stroke-width="2"/>
<rect x="30" y="29" width="68" height="9" rx="4" fill="#4d6282"/>
<path d="M46 62Q64 71 82 62" fill="none" stroke="#f85c71" stroke-width="5"/>
</g>`
};

export function skillIcon(skill) {
    if (!Object.hasOwn(designs, skill.key)) return '<i class="fas fa-star" aria-hidden="true"></i>';
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="100%" height="100%"
        aria-hidden="true" data-skill-icon="${skill.key}" stroke="#262626" stroke-width="2.4"
        stroke-linejoin="round" stroke-linecap="round">${designs[skill.key]}</svg>`;
}
