const frame = 'M64 7L99 19L119 48L114 86L91 110L64 122L37 110L14 86L9 48L29 19Z';
const horn = 'M49 51L16 8L60 40Z';
function medal(emblem, [base, shade]) {
    return `<g stroke="#282334" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
<path d="${frame}" fill="#a65720" transform="translate(0 3)"/>
<path d="${frame}" fill="#ffc34e"/>
<path fill="#fff1a1" stroke="none" d="M64 8.5L98 20L110 37L91 25L64 17L33 27L12 48L30 20Z"/>
<path fill="#cb7827" stroke="none" d="M10 48L20 52L24 82L16 86ZM118 48L108 52L104 82L112 86ZM38 109L43 100L64 112L85 100L90 109L64 120Z"/>
<path d="M64 16L93 26L110 50L106 82L85 103L64 112L43 103L22 82L18 50L35 26Z" fill="${base}"/>
<path fill="${shade}" stroke="none" d="M20 51L37 28L65 18L92 28L108 51L105 69Q75 19 20 51Z"/>
<path d="M40 106L64 116L88 106" stroke="#ffe488" fill="none"/>
${emblem}
<path fill="#ffc148" d="M64 87L69 96L80 98L72 106L74 117L64 112L54 117L56 106L48 98L59 96Z"/>
<path d="M64 90V104L52 99L60 98Z" fill="#fffacc" stroke="none"/>
<path d="M64 104L76 99L70 105L72 114Z" fill="#dc8021" stroke="none"/>
<path fill="#fff6b2" stroke="none" d="M100 14L103 22L111 25L103 28L100 36L97 28L89 25L97 22ZM32 85L34 90L39 92L34 94L32 99L30 94L25 92L30 90Z"/>
</g>`;
}

const locked = id => `<g stroke="#1e293b" stroke-width="3" stroke-linejoin="round"><path fill="#536580" d="${frame}"/><path fill="#334155" d="M64 17L93 27L109 51L105 81L85 102L64 111L43 102L23 81L19 51L35 27Z"/>${id === 'unicorn_tycoon' ? `<path fill="#536580" d="${horn}"/>` : ''}<path d="M47 64V53A17 17 0 0 1 81 53V64" fill="none" stroke="#92a3bb" stroke-width="9"/><rect x="36" y="59" width="56" height="38" rx="8" fill="#92a3bb"/><path d="M64 76V84" stroke-width="7"/><circle cx="64" cy="74" r="5" fill="#1e293b"/></g>`;

const unicorn = `<path fill="#0e9f91" d="M55 39Q84 20 99 48L91 46Q108 60 99 79L95 70Q96 91 74 101L51 93L63 62Z"/>
<path d="M66 36Q84 31 93 43L80 40Q96 50 98 64Q89 51 78 50Q93 64 89 78Q83 56 68 53Z" fill="#52f3c3" stroke="none"/>
<path fill="#fcf6e6" d="M46 46Q49 34 66 36L78 24Q82 34 76 43C86 56 74 69 89 88L71 101L47 92Q62 84 63 68Q54 76 43 74L36 81Q27 83 23 71L40 50Z"/>
<path d="M66 43Q76 48 73 62T81 88L66 96L55 91Q69 79 67 62L60 66Q72 55 66 43Z" fill="#aec6db" stroke="none"/>
<path fill="#90a6bd" stroke="none" d="M25 70L35 69L44 61L39 72L33 79Q26 78 25 70Z"/>
<path d="M31 72L33 71M47 54L53 53L49 57Z" stroke-width="3"/>
<path d="M70 38L76 30L74 39Z" fill="#b96b39" stroke="none"/>
<path d="M46 44Q49 31 67 36Q65 47 50 49L54 43Z" fill="#43e1b3"/>
<path d="${horn}" fill="#ffcf56"/>
<path d="M23 15L57 40L54 43Z" fill="#fff5ad" stroke="none"/>
<path d="M36 33L40 28M42 41L48 34M48 48L56 39" stroke="#a55a28" stroke-width="2"/>`;

// Shared enamel colors and drawing primitives. The star covers the bottom center at y=87.
const enamels = {
    life: ['#315eaa', '#1a305d'],
    business: ['#075951', '#0d363c'],
    crime: ['#a53145', '#551f38'],
    luck: ['#7b45ba', '#392453'],
    wild: ['#ca582a', '#712e35']
};
const ink = '#282334', ivory = '#fff5d9', gold = '#ffc34e', light = '#fff29c', bronze = '#c17429';
const red = '#f34d5c', blue = '#409cf2', mint = '#4ee2ae', green = '#159868', pink = '#ffa2ba';
const steel = '#93afce', silver = '#e5f6ff', navy = '#354567', brown = '#935136';
const path = (fill, d, width = 2.4) => `<path fill="${fill}" stroke-width="${width}" d="${d}"/>`;
const line = (color, width, d) => `<path fill="none" stroke="${color}" stroke-width="${width}" d="${d}"/>`;
const dot = (x,y,r,fill,width = 2) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke-width="${width}"/>`;
const box = (x,y,w,h,fill,r = 3) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
const group = (transform, art) => `<g transform="${transform}">${art}</g>`;
const mirror = art => art + group('translate(128 0) scale(-1 1)', art);
const repeat = (xs, draw) => xs.map(draw).join('');
const heart = (x,y,k,color = red) => group(`translate(${x} ${y}) scale(${k})`,
    path(color,'M0 13C-5 7 -20 -1 -12 -10Q-6 -16 0 -8Q7 -16 13 -9C19 0 6 8 0 13Z') +
    line(pink,2.5,'M-10 -4Q-9 -9 -5 -8'));
const check = (x,y,k) => group(`translate(${x} ${y}) scale(${k})`,
    dot(0,0,16,green) + line(ivory,5,'M-9 0L-2 7L10 -7'));
const gem = (x,y,k) => group(`translate(${x} ${y}) scale(${k})`,
    path('#72e1ff','M-30 -6L-17 -20H17L30 -6L0 24Z') +
    path(blue,'M-28 -5H-10L0 22L28 -5H10L0 22Z',0) +
    path('#fff','M-16 -19L-10 -6L0 -19L10 -6L16 -19Z',0) +
    line(ink,1.7,'M-29 -6H29M-17 -19L0 23L17 -19M-10 -6L0 -19L10 -6'));
const crown = path(gold,'M40 53L34 27L52 38L64 18L76 38L94 27L88 53Z') +
    path(light,'M39 34L51 42L64 23L57 49H43Z',0) + box(39,48,50,8,bronze) +
    dot(64,42,6,red) + mirror(dot(35,27,4,light));
const clock = dot(64,57,29,gold) + dot(64,57,23,ivory) +
    line(ink,4,'M53 45L64 57L77 42') + dot(64,57,3,bronze);
const capitol = box(35,60,58,28,steel) +
    repeat([38,52,66,80], x=>box(x,59,9,29,ivory,1)) +
    box(30,82,68,9,silver) + path(ivory,'M27 60L64 40L101 60Z') + dot(64,53,4,gold);

const emblems = {
    unicorn_tycoon: unicorn,
    centenarian:
        box(34,62,60,28,pink) + line(ivory,5,'M37 79H91') +
        path(ivory,'M31 61Q64 48 97 61V69Q91 78 85 68Q77 80 70 68Q63 79 56 68Q46 80 40 68Q32 76 31 68Z') +
        repeat([44,64,84],x=>group(`translate(${x} 0)`,
            box(-4,43,8,14,red,1) + path(gold,'M0 43Q-11 42 1 25Q13 41 0 43Z') + dot(0,39,3,light,0))) +
        box(28,86,72,7,gold),
    the_godfather:
        path(navy,'M27 86L38 64L64 56L90 64L101 86L78 97H50Z') +
        path(ivory,'M44 62L64 94L84 62Z') + path(ink,'M51 63L64 69L77 63V77L64 71L51 77Z') +
        path('#3b3649','M37 55L44 29Q48 22 64 30Q80 22 84 29L91 55Z') +
        path(red,'M40 43Q64 47 88 43L90 54H38Z') +
        path(ink,'M22 57Q62 45 106 55Q101 67 64 64Q26 66 22 57Z') +
        line(steel,2,'M47 39L49 33L59 36') + dot(83,76,7,red) + dot(85,74,3,pink,0),
    supermax_houdini:
        mirror(group('rotate(-26 42 70)',dot(42,70,19,steel) + dot(42,70,11,navy) +
            box(33,43,18,15,silver) + line(ink,4,'M42 48V52') + line(silver,3,'M28 70Q28 78 36 82'))) +
        line(ink,9,'M38 48L46 35L54 40M90 48L82 35L74 40') +
        line(silver,5,'M38 48L46 35L54 40M90 48L82 35L74 40') +
        line(light,4,'M64 34V21M57 30L51 24M71 30L77 24') +
        path(gold,'M68 42L53 64H63L58 80L77 56H66Z',1.6),
    mega_jackpot:
        box(29,37,70,51,red,9) + box(35,44,58,34,ivory) +
        line(bronze,2,'M54 45V77M74 45V77') +
        repeat([39,59,79],x=>line(red,5,`M${x} 53h10l-8 16`)) +
        repeat([48,64,80],x=>dot(x,34,6,gold)) +
        line(ink,7,'M98 70L108 62V43') + line(steel,3,'M98 70L108 62V43') + dot(108,42,7,red),
    living_on_the_edge:
        heart(64,60,2.5) + line(ink,8,'M23 61H48L56 45L66 76L75 56L81 61H104') +
        line(light,4.5,'M23 61H48L56 45L66 76L75 56L81 61H104'),
    real_estate_baron:
        mirror(box(27,52,26,34,blue) + path(red,'M21 57L40 38L57 57Z') +
            box(33,63,9,13,ivory,1)) +
        box(45,32,38,59,ivory) + box(41,27,46,9,gold) +
        repeat([42,58],y=>repeat([51,67],x=>box(x,y,10,10,navy,1))) + box(57,74,14,17,brown,1),
    polymath_scholar:
        box(35,73,60,16,red) + box(30,59,60,15,green) +
        line(ivory,6,'M36 67H82M44 81H89') +
        path(navy,'M42 40V57Q64 69 86 57V40Z') + path(ink,'M23 40L64 23L105 40L64 55Z') +
        line(gold,3,'M64 39L95 43V62') + dot(95,64,5,gold) + dot(64,39,4,gold),
    gold_digger:
        dot(64,68,28,gold) + dot(64,68,19,'#833547') +
        line(light,3,'M40 67Q41 52 54 47') + gem(64,39,.88) + heart(64,69,.84),
    diamond_hands:
        mirror(path('#ffc792','M48 95L28 72L25 47Q29 39 35 48L43 67L54 76L44 62Q44 53 52 58L64 74V92Z') +
            line('#ce794c',3,'M32 61L36 73L48 85')) + gem(64,45,1.03),
    junk_food_immortal:
        box(30,73,68,16,'#ed9335',8) + box(28,62,72,15,brown,7) +
        path(gold,'M29 60H99L78 75L56 66L41 71Z') +
        path(mint,'M26 55L36 49H94L102 57Q100 68 89 61Q82 69 71 61Q54 70 48 60Q30 68 26 55Z') +
        path('#ffad42','M29 54C30 17 96 17 99 54Z') +
        line(ivory,3,'M44 43L47 40M59 36L62 38M74 44L78 42M85 47L87 49') +
        line(light,4,'M45 24Q64 15 83 24Q64 33 45 24Z'),
    clean_getaway:
        path(gold,'M46 48L38 27L56 31L66 22L75 32L89 27L81 48Q115 93 77 93H49Q13 92 46 48Z') +
        path(bronze,'M80 51Q107 90 75 91H46Q81 86 80 51Z',0) +
        box(42,41,44,9,brown) + line(light,4,'M39 75Q38 66 47 58') +
        line(ink,4,'M72 60Q56 54 56 64C56 70 73 65 73 74Q73 82 55 77M64 54V83') +
        line(ivory,3,'M18 60H35M12 70H27M24 80H34'),
    dynasty_founder:
        dot(42,53,18,green) + dot(85,53,18,green) + dot(64,41,21,mint) +
        path(brown,'M47 91L58 77L57 66L36 51L60 59L64 36L69 60L92 49L71 69L73 80L83 91Z') +
        repeat([[40,51],[64,37],[88,51]],([x,y])=>dot(x,y,8,gold)) + heart(64,74,.85),
    globe_trotter:
        dot(61,60,34,blue) +
        path(mint,'M29 54L39 36L54 28L59 34L50 43L54 51L43 54L42 64L33 61ZM46 63L65 68L60 77L52 86L50 76L44 71ZM69 29L84 37L92 48L78 47L73 53L64 43ZM71 57L88 56L93 67L78 84L73 73L67 68Z',1.6) +
        line(light,3,'M33 47C-8 88 73 78 103 42') +
        group('translate(-3 7)', path(ivory,'M102 21L100 41L106 54L101 58L93 49L84 58L84 65L74 58L79 54L85 42L69 40L73 35L91 34Z')),
    near_death_experience:
        mirror(path(ivory,'M60 84Q30 89 29 64L22 52L19 32L53 49Z') +
            line(steel,3,'M25 51L43 61M31 65L47 71')) +
        heart(64,64,1.8) + line(light,4,'M44 32Q64 21 84 32Q64 43 44 32Z') +
        path(ivory,'M61 51H67V60H76V67H67V76H61V67H52V60H61Z',1),
    hall_of_fame_goat:
        mirror(line(gold,6,'M45 39H26Q26 66 54 65')) +
        box(57,62,14,23,bronze) + box(41,80,46,11,gold) +
        path(gold,'M39 31H89Q90 67 64 72Q38 67 39 31Z') +
        path(bronze,'M80 35H87Q87 64 64 70Q78 62 80 35Z',0) +
        line(light,4,'M46 38L49 53') + box(36,27,56,8,light) +
        path('#9d511c','M64 39L68 47L77 48L70 55L72 64L64 59L56 64L58 55L51 48L60 47Z',1.4),
    top_of_the_ladder:
        box(50,42,28,18,bronze) + box(29,50,70,40,brown,7) +
        path('#d98843','M29 54Q64 45 99 54V66L64 74L29 66Z') + box(57,65,14,13,gold) +
        path(gold,'M40 35L52 29L64 22L76 29L88 35H74V45H54V35Z') +
        line(ivory,3,'M38 59H48M61 70H67'),
    renaissance_master:
        path('#ffca7b','M63 93C16 103 15 44 50 31C73 20 100 41 83 58C70 68 46 60 63 78Z') +
        dot(39,58,6,red) + dot(53,42,6,blue) + dot(40,76,6,green) +
        line(ink,10,'M69 77V42L96 34V68') + line(light,5,'M69 77V42L96 34V68M70 51L96 43') +
        dot(62,77,9,gold) + dot(89,68,9,gold),
    full_house:
        box(35,50,58,40,ivory) + box(78,30,11,19,brown,1) +
        path(red,'M22 53L64 21L106 53L99 61L64 35L29 61Z') +
        heart(64,62,1.14) + mirror(box(41,66,8,12,blue,1)),
    yard_kingpin:
        box(32,41,64,47,navy,4) + repeat([39,54,69,84],x=>box(x,46,6,43,steel,1)) +
        box(29,80,70,9,silver) + crown,
    dark_horse_whisperer:
        path('#242434','M41 90Q67 78 63 60L48 68L38 80L24 71L40 44L41 25L55 34Q69 27 77 21L76 34Q101 42 99 76L89 68L94 87L74 94Z') +
        path('#5c6081','M29 67L48 43L60 41L45 55L40 68ZM66 38Q86 44 93 63Q75 47 76 85L64 89Q77 60 66 38Z',0) +
        line(gold,4,'M36 55L49 68L77 45M57 34L67 50') +
        dot(49,47,3,ivory,0) + dot(33,69,2,ivory,0) +
        line(light,4,'M81 34Q99 43 98 70M92 38L103 52'),
    head_of_state:
        path(ivory,'M44 53V46Q45 32 64 31Q83 32 84 53Z') +
        line(gold,3,'M64 18V34') + path(red,'M65 17H86L80 23L86 29H65Z',1.5) +
        line(steel,3,'M56 45L60 35M72 45L68 35') + capitol,
    landslide_victory:
        box(28,56,72,33,blue) + path(steel,'M28 57L40 43H88L100 57Z') +
        line(ink,4,'M40 51H88') +
        group('rotate(-12 64 40)',box(45,21,38,33,ivory,2) + line(green,6,'M52 35L60 43L76 30')) +
        line(ivory,5,'M40 77H86') + line(light,6,'M40 77H73') + line(ink,2,'M74 71V83'),
    local_to_national:
        path(steel,'M26 88V71H45V55H64V39H84V88Z') +
        path(ivory,'M26 71H45V55H64V39H84L95 46H76V62H57V78H38Z') +
        path(navy,'M38 78H57V62H76V46H95V89H38Z') +
        line(gold,4,'M75 41V16') + path(red,'M76 16H101L94 24L101 32H76Z') +
        line(light,4,'M29 55L54 30M39 30H54V45'),
    impeached:
        capitol + group('rotate(35 65 49)',box(59,42,12,49,brown) +
            box(39,24,52,27,brown) + box(37,21,10,33,gold) + box(83,21,10,33,gold) +
            line('#e7a361',4,'M53 30H77')) +
        dot(83,73,15,red) + line(ivory,4,'M77 67L89 79M89 67L77 79'),
    clean_hands:
        path(mint,'M64 20L94 33Q94 74 64 91Q34 74 34 33Z') +
        path(green,'M64 24L90 36Q89 69 64 85Z',0) +
        line(ivory,7,'M46 51L59 64L82 40') +
        mirror(path(light,'M29 55L32 63L39 66L32 69L29 77L26 69L19 66L26 63Z',1.3)),
    workaholic_statesperson:
        clock + box(36,66,56,25,brown) + box(53,58,22,9,gold) +
        path('#d58a4a','M36 66H92V75L64 81L36 75Z') + box(59,74,10,10,gold,1) +
        line(light,3,'M27 52L23 47M29 41L26 36M100 52L105 47M98 41L101 36'),
    teflon_politician:
        path(red,'M63 15Q71 36 82 36L83 24Q116 67 79 89L48 88Q15 73 37 35L46 49Q61 36 63 15Z') +
        path(gold,'M63 39L76 63L87 49Q95 79 65 87Q33 83 42 58L50 67Z',0) +
        path(silver,'M64 44L91 53Q91 79 64 94Q37 79 37 53Z') + check(64,67,1)
};

export function achievementBadge(item, unlocked) {
    const { id, category } = item;
    if (!Object.hasOwn(emblems, id)) {
        return `<i class="fas ${unlocked ? 'fa-trophy' : 'fa-lock'}" aria-hidden="true"></i>`;
    }
    const art = unlocked ? medal(emblems[id], enamels[category] ?? enamels.life) : locked(id);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="100%" height="100%"
        data-achievement-badge="${id}" data-unlocked="${Boolean(unlocked)}" aria-hidden="true">${art}</svg>`;
}
