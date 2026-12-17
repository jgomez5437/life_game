// Private Club illustrations share the asset catalog's 128-unit canvas.
const path = (d, fill = 'none', stroke = '#262626', width = 3) =>
    `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
const oval = (x, y, rx, ry, fill) =>
    `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}"/>`;
const place = (art, x, y, scale = 1) => `<g transform="translate(${x} ${y}) scale(${scale})">${art}</g>`;
const gold = '#ffca54', cream = '#fff2cf', sea = '#4cdddb', pink = '#ff85a8', leaf = '#50c984';
const shine = path('M0 -10Q1 -1 8 0Q1 1 0 10Q-1 1 -8 0Q-1 -1 0 -10Z', cream, '#ffc353', 2);
const palm = path('M0 0Q12 24 4 52H16Q20 24 0 0Z', '#c98246') +
    path('M0 0Q-22 -14 -32 9Q-14 3 -9 6Q-23 10 -19 28L1 6Q17 11 24 23Q26 6 13 2L34 4Q26 -12 9 -6Q11 -22 -9 -21Z', leaf);
const islet = oval(0, 0, 34, 13, '#ffda86') + place(palm, -7, -44, .78);
const hut = path('M-18 0H18V24H-18Z', cream) + path('M-24 2L0 -21L24 2Z', '#ef7953') +
    path('M-6 24V8H6V24', '#428ba6');
const lagoon = oval(64, 86, 60, 27, '#368dcd') + oval(64, 80, 59, 26, sea) +
    path('M16 87L30 90M68 99L83 97M99 88L111 84', 'none', '#f4ffff');
const sun = oval(90, 33, 19, 19, gold);
const lotus = path('M63 98Q11 97 8 52Q30 49 45 65M65 98Q117 97 120 52Q98 49 83 65', leaf) +
    path('M64 96Q20 86 26 32Q60 44 64 72Q68 44 102 32Q108 86 64 96Z', pink) +
    path('M64 96Q26 61 64 11Q102 61 64 96Z', '#ffc2d9') +
    path('M64 92Q43 68 64 45Q85 68 64 92Z', gold) + oval(64, 100, 38, 7, '#329c7e');
const gem = path('M8 47L31 20H97L120 47L64 108Z', sea) +
    path('M8 47H120M31 20L42 47L64 20L86 47L97 20M42 47L64 108L86 47', 'none', '#275681') +
    path('M64 24L49 43H79Z', '#fff', 'none') + place(shine, 102, 22, 1.35);
const peaks = path('M6 94L46 21L63 50L82 12L122 94Z', '#7599c0') +
    path('M29 52L46 21L61 47L49 43L42 52L39 45ZM58 57L82 12L105 55L86 45L81 55L74 44Z', '#ffffff');
const crown = path('M20 86L10 33L40 56L64 18L88 56L118 33L108 86Z', gold) +
    path('M20 86H108V103H20Z', '#efa133') + path('M64 48L76 65L64 81L52 65Z', pink) +
    [10,64,118].map(x => oval(x,x === 64 ? 18 : 33,8,8,cream)).join('');
const jacket = path('M10 112L15 75Q17 66 44 58H84Q111 66 113 75L118 112Z','#506485') +
    path('M44 58L64 108L84 58Z',cream) + path('M54 62H74L68 72L72 88L64 107L56 88L60 72Z',gold);
const valet = jacket + oval(64,36,26,27,'#ecaf79') +
    path('M37 36Q27 4 65 7Q97 5 91 36L76 22Q61 36 37 36Z','#593b34');
const shield = path('M64 8L113 26V58Q108 101 64 119Q20 101 15 58V26Z','#7290b4') +
    path('M64 21L99 34V59Q96 89 64 104Q32 89 29 59V34Z','#263750');
const star = path('M64 23L76 49L105 52L83 72L89 100L64 85L39 100L45 72L23 52L52 49Z',gold);
const coin = oval(64,64,51,51,'#df8939') + oval(64,61,43,43,gold);
const staffArt = {
    staff: valet + place(shine,101,33,1.5),
    tier1: coin + star,
    tier2: gem + place(shine,21,81),
    tier3: shield + path('M64 32L84 59L64 90L44 59Z','#dddff3') + path('M64 32V90L84 59Z','#676d89'),
    tier4: crown + place(shine,64,114),
    tier5: oval(64,64,49,49,'#35b594') + oval(64,64,26,49,'none') +
        path('M15 64H113M64 15V113M24 36Q64 56 104 36M24 92Q64 72 104 92') + place(shine,96,29,2),
    tier6: path('M9 46L64 10L119 46ZM17 95H111V106H17ZM9 106H119V117H9Z',gold) +
        path('M23 46H38V95H23ZM56 46H72V95H56ZM90 46H105V95H90Z',cream) + oval(64,32,7,7,pink),
    chef: path('M29 108V68C-3 62 4 19 38 28C45 0 83 0 90 28C124 19 131 62 99 68V108Z','#fff7de') +
        path('M29 83H99V107H29Z','#ff775e') + path('M48 83L43 52M80 83L85 52M64 83V46','none','#c29868',5),
    trainer: path('M12 56H116V72H12Z','#c1d9ef') +
        path('M16 42H31V86H16ZM97 42H112V86H97Z','#eb8151') +
        path('M28 26H46V102H28ZM82 26H100V102H82Z','#73bdf1') + path('M36 35V66M90 35V66','none',cream,4),
    stylist: path('M32 93L101 11Q114 28 72 65L47 90M98 93L26 11Q14 31 54 65L81 90','#d0e4ee') +
        oval(64,60,7,7,gold) + [32,96].map(x => oval(x,94,20,20,pink) + oval(x,94,10,10,'#282437')).join(''),
    assistant: path('M23 22H105V116H23Z','#8e78d3') + path('M33 32H95V104H33Z',cream) +
        path('M45 13H83V35H45Z',gold) + path('M44 57L51 65L69 46M44 86L51 94L69 75','none','#288b67',7) +
        path('M74 59H87M74 88H87'),
    guard: shield + path('M37 59L56 78L91 41','none',gold,12),
    physician: path('M47 35V18H81V35','none',cream,9) + path('M10 40Q10 31 20 31H108Q118 31 118 40V101Q118 110 108 110H20Q10 110 10 101Z','#ed6157') +
        path('M54 43H74V60H91V80H74V97H54V80H37V60H54Z',cream),
    advisor: path('M10 74H32V112H10ZM42 53H64V112H42ZM74 32H96V112H74Z',leaf) +
        path('M10 54L48 20L58 30L85 8M65 8H85V27','none',cream,6) + place(coin,60,56,.56) +
        path('M103 80Q78 74 90 91Q111 94 98 104H87M95 74V108','none','#834d2b',4)
};

const designs = {
    ...staffArt,
    crown,
    lock: path('M33 62V43A31 31 0 0 1 95 43V62H79V43A15 15 0 0 0 49 43V62Z', cream) +
        path('M18 53H110V110H18Z',gold) + oval(64,77,10,10,'#543524') + path('M64 80V96','none','#543524',9),
    islands: sun + lagoon + place(islet, 60, 76, 1.45),
    retreats: lotus,
    201: sun + lagoon + place(islet, 48, 77, 1.28) + place(hut, 87, 61, .78),
    202: lagoon + oval(63,78,46,15,cream) + path('M30 73V42H79V73ZM63 77V49H99V77Z','#fff') +
        path('M30 42A24.5 25 0 0 1 79 42ZM43 73V58H56V73M74 57H88V67H74Z','#398cef'),
    203: lagoon + path('M63 101V78L29 66M63 78L94 59','none','#a85d35',10) +
        place(hut,32,42) + place(hut,93,34) + place(shine,65,26),
    204: lagoon + oval(64,74,49,22,'#ffe293') + oval(64,75,31,13,sea) +
        place(palm,30,31,.86) + place(palm,94,42,.63),
    205: lagoon + place(islet,36,83,.8) + place(islet,90,83,.67) + place(islet,70,59,.65) + place(crown,8,0,.46),
    301: gem,
    302: peaks + place(hut,63,76,1.35) + path('M30 95Q61 86 98 95','none',cream,6),
    303: path('M64 73L80 80L65 117L52 111Z', gold) + oval(79,46,33,39,gold) +
        oval(79,46,26,32,'#91dcfa') + path('M62 47L83 23M67 55L92 27','none','#fff',5) +
        path('M13 110V69H40V110Z', '#905eb8') + path('M17 69V47L36 37V69Z',pink) + place(shine,108,18),
    304: sun + peaks + place(lotus,25,54,.61),
    305: lotus + place(shine,23,21,1.4) + place(shine,107,20) + place(shine,105,96),
    401: lagoon + path('M18 83L86 103L109 91H44Z',cream) +
        path('M64 92L47 37','none','#905334',5) + path('M6 60Q18 9 57 21Q83 23 99 42Z','#ff7659') +
        path('M33 55Q32 32 46 21Q62 26 71 47Z',cream),
    402: path('M13 26L50 36L29 77ZM115 26L78 36L99 77Z',gold) +
        path('M29 77L20 108M7 105L34 112M99 77L108 108M95 112L121 105','none',cream,4) +
        path('M18 39L44 46M84 46L110 39','none',cream,6) + place(shine,64,28,1.6) + place(shine,64,72),
    403: path('M22 115V16','none',gold,7) + path('M25 19Q63 3 112 22V83Q63 64 25 80Z','#fff') +
        path('M25 19L47 13V34L25 39ZM47 34L69 33V53L47 54ZM69 13L91 16V36L69 33ZM91 36L112 42V62L91 56ZM25 59L47 54V75L25 80ZM69 53L91 56V76L69 73Z','#252738')
};

export function clubIcon(key) {
    const art = Object.hasOwn(designs, key) ? designs[key] : crown;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="100%" height="100%"
        aria-hidden="true" stroke="#262626" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${art}</svg>`;
}
