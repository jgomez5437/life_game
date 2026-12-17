// Paint applies only to body panels. Glass, lights, trim and wheels stay neutral.
export const vehiclePaints = {
    white: { label: 'White', body: '#F5F5F5', shade: '#999999' },
    graphite: { label: 'Graphite', body: '#808793', shade: '#505765' },
    red: { label: 'Red', body: '#FF6060', shade: '#BC303B' },
    blue: { label: 'Blue', body: '#549EFF', shade: '#2760BE' },
    green: { label: 'Green', body: '#44C797', shade: '#16765F' }
};

export function paintKey(key) {
    return typeof key === 'string' && Object.hasOwn(vehiclePaints, key) ? key : 'white';
}

const ink = '#262626';
const silver = '#999999';
const light = '#F5F5F5';
const path = (d, fill = ink, width = 0) =>
    `<path d="${d}" fill="${fill}" ${width ? `stroke-width="${width}"` : 'stroke="none"'}/>`;
const line = (d, width = 1.6) => path(d, 'none', width);
const glass = (windshield, reflection, side, pillars, paint) =>
    path(windshield, ink, 1) + path(reflection, silver) + path(side, ink, 1.5) + path(pillars, paint);

function wheel(x, y, scale, edge = false) {
    return `<g transform="translate(${x} ${y}) scale(${scale}) skewY(-11)" fill="${edge ? silver : ink}">
        <ellipse cx="-3" rx="12" ry="15" stroke-width="${edge ? 3.8 : 2}"/>
        <ellipse rx="10.8" ry="15" ${edge ? '' : 'stroke="none"'}/>
        ${edge ? '' : `<g stroke="none"><ellipse rx="7" ry="10.8" fill="${light}"/>
        <ellipse rx="5.3" ry="8.7"/><ellipse rx="2.6" ry="4.5" fill="${silver}"/></g>`}
    </g>`;
}

const wheels = edge => wheel(70, 80, 1, edge) + wheel(109, 69, .87, edge);
const tire = '<rect x="11" y="68" width="19" height="21" rx="8"/>';

function car(outline, side, details, { body, shade }) {
    return `<g fill="${silver}" stroke="${silver}" stroke-width="3.8">
        ${path(outline, silver, 3.8)}${tire}${wheels(true)}
    </g>
    <g fill="${ink}">${path('M13 72 106 51 117 66 108 73 57 90 16 85Z', ink, 2)}${tire}</g>
    ${path(outline, body, 2.5)}${path(side, shade)}${details}
    <g fill="${ink}" stroke="none">
        <ellipse cx="69" cy="80" rx="12" ry="16"/><ellipse cx="108" cy="69" rx="9" ry="13"/>
    </g>${wheels(false)}`;
}

function seriesThree(paint) {
    return car(
        'M6 81L7 69 11 61 34 51Q51 34 59 34Q75 32 90 36L109 46 120 47 122 54 121 68 118 71C118 49 100 52 99 76L82 82C83 56 58 60 57 89L48 92 10 86Z',
        'M52 90L58 65 70 55 119 49 120 67 119 68C117 48 98 52 98 75L83 80C82 55 56 59 56 87Z',
        path('M35 51Q52 36 59 37L82 38 66 54Z', ink, 1) +
        path('M40 50L56 38H68L55 51Z', silver) +
        path('M72 54L87 39 92 40 105 48Z', ink, 1.5) +
        path('M90 39L88 52 85 52 88 39Z', paint.body) +
        path('M19 62L36 52M34 63L65 54M60 64L100 55M84 75L96 71M83 62L82 73', 'none', 1.5) +
        path('M8 63L15 65 16 70 9 68ZM39 66L57 63 52 70 41 71Z', ink, 1.5) +
        path('M42 68L54 65 51 68 44 69Z', light) +
        path('M19 65L26 66 26 73 20 72ZM30 66L37 66 36 73 30 74Z', ink, 2) +
        path('M10 75L16 77 14 83 10 81ZM21 78L36 79 40 86 18 83ZM45 78L54 75 52 84 45 86Z', ink, 1) +
        path('M70 56Q67 50 74 49Q82 48 79 53Z', paint.body, 2) +
        path('M114 50L121 49 121 54 116 54Z', ink, 1), paint
    );
}

function carrera(paint) {
    return car(
        'M6 79Q5 70 12 63Q17 54 32 53C47 40 52 36 70 36Q89 35 107 48L119 51Q123 53 121 69L118 71C118 49 100 52 99 76L82 82C83 56 58 60 57 89Q48 95 11 85Q6 84 6 79Z',
        'M56 88Q58 73 47 72Q56 60 72 60Q82 60 94 53Q106 47 120 53L120 68 119 68C117 48 98 52 98 75L83 80C82 55 56 59 56 88Z',
        path('M34 54Q49 40 59 40Q71 39 83 41L67 57Z', ink, 1) +
        path('M39 53Q53 41 61 41L68 41 55 54Z', silver) +
        path('M73 57L87 42Q95 44 104 51Z', ink, 1.5) +
        path('M90 43L89 55 87 55 88 43Z', paint.body) +
        path('M23 63Q26 58 34 54M38 64L48 56', 'none', 1.5) +
        path('M10 64C14 54 24 55 20 63C16 71 8 70 10 64Z', light, 2) +
        path('M43 67C45 57 59 57 56 66C53 75 41 76 43 67Z', light, 2.4) +
        path('M9 72L17 74 15 81 9 79ZM21 76Q31 78 40 77L38 84 20 82ZM44 77L55 75 53 83 43 85Z', ink, 1) +
        path('M84 75L96 71M87 60L92 59', 'none', 1.6) +
        path('M72 59Q68 53 75 52Q82 51 80 56Z', paint.body, 2) +
        path('M115 54L121 53 121 57 117 57Z', ink, 1), paint
    );
}

function rav4(paint) {
    return car(
        'M6 82L6 62 10 54 31 45 45 28Q52 24 78 26L114 27 120 42 122 66 118 71 116 59 110 54 103 56 99 63 99 76 82 82 81 70 74 63 64 65 58 74 57 89 47 92 11 87Z',
        'M51 89L57 58 69 48 119 42 121 65 119 68 117 58 110 53 102 55 98 62 98 75 83 80 82 69 74 62 63 64 57 74 56 88Z',
        path('M32 45L46 30 77 31 65 48Z', ink, 1.5) +
        path('M37 44L48 31 61 32 51 45Z', silver) +
        path('M71 48L82 31 111 31 115 39Z', ink, 1.5) +
        path('M90 30L89 46 86 46 87 30ZM102 30L107 42 103 43 98 30Z', paint.body) +
        path('M65 26L69 23 94 24 98 27M61 58L99 50M86 56L85 72', 'none', 2) +
        path('M8 55L18 59 20 64 8 60ZM37 61L57 55 52 62 36 66Z', ink, 1) +
        path('M41 62L54 58 51 61 41 64Z', light) +
        path('M14 65L27 68 42 66 37 78 19 76Z', ink, 1.5) +
        path('M19 68L27 70 38 69 36 72 22 71Z', silver) +
        path('M6 76L13 79 19 82 39 84 45 80 55 78 56 88 47 92 10 87 6 83Z', ink, 1) +
        path('M15 82L41 85 39 88 17 86Z', silver) +
        path('M55 87L56 73 63 63 75 61 83 69 84 77 97 73 97 62 102 54 111 52 118 58 120 68 117 70 111 57 104 58 100 76 81 82 76 67 66 67 59 87Z', ink, 2) +
        path('M70 50Q67 44 74 43Q82 42 79 47Z', paint.body, 2) +
        path('M111 43L120 41 121 47 115 47Z', ink, 1), paint
    );
}

// Shared perspective anchors at the A-pillar and wheel arches let each roof
// and front fascia change independently without moving the wheels.
const arches = '118 71C118 49 100 52 99 76L82 82C83 56 58 60 57 89L48 92 10 86Z';
const flank = 'M52 90L58 65 70 55 119 49 120 67 119 68C117 48 98 52 98 75L83 80C82 55 56 59 56 87Z';
const cabins = {
    compact: ['Q45 33 54 32H96L116 46', 'M70 54L83 36 95 36 111 46Z', 'M94 35L94 51 91 51 91 35Z'],
    hatch: ['Q42 31 52 29L102 30 116 45', 'M70 54L81 34 100 34 112 45Z', 'M91 33L92 52 89 52 88 33Z'],
    sedan: ['Q50 33 57 33L90 34 109 46', 'M71 54L86 38 91 38 104 47Z', 'M90 37L88 52 85 52 87 37Z'],
    fastback: ['Q60 17 108 45', 'M71 54Q90 28 104 46Z', 'M90 38L87 52 84 52 87 38Z'],
    coupe: ['Q50 35 59 35Q82 32 109 46', 'M71 54L86 39 103 47Z', 'M95 43L95 50 93 50 93 42Z'],
    classic: ['L48 31H92L107 46', 'M70 54L82 35 90 35 103 46Z', 'M89 34V52H86V34Z']
};

function roadCar(profile, fascia, paint) {
    const [roof, side, pillars] = cabins[profile];
    const high = ['hatch', 'compact', 'classic'].includes(profile);
    const top = profile === 'hatch' ? 34 : high ? 36 : 39;
    return car('M6 81L7 69 11 61 34 51' + roof + 'L120 47 122 54 121 68 ' + arches, flank,
        glass(`M35 51Q48 ${top} 55 ${top}H${high ? 77 : 81}L66 54Z`,
            `M40 50L54 ${top+1}H67L54 51Z`, side, pillars, paint.body) +
        line('M20 61L36 52M35 62L65 54M60 64L100 55M84 75L96 71') +
        (profile === 'coupe' ? '' : line('M84 61L83 73')) +
        path('M70 56Q67 50 74 49Q82 48 79 53Z', paint.body, 2) +
        path('M114 50L121 49 121 54 116 54Z') + fascia, paint);
}

function utility(profile, fascia, paint) {
    const pickup = profile === 'pickup' || profile === 'ranger';
    const square = ['box','bronco','pickup','ranger'].includes(profile);
    const cab = profile === 'ranger' ? 86 : 99;
    const roof = pickup ? `L42 27H${cab}V42L120 39`
        : square ? 'L39 24H115L120 42'
        : profile === 'sport' ? 'Q50 27 59 28Q92 24 118 43'
        : 'L46 27Q61 23 105 27L119 42';
    const side = pickup ? `M71 48L78 31H${cab-4}V44Z`
        : profile === 'sport' ? 'M71 48L85 32Q99 32 111 41Z'
        : `M71 48L${square ? 77 : 82} 31H${square ? 112 : 103}L114 40Z`;
    return car('M6 82L6 59 10 53 31 45' + roof + 'L122 55 121 68 ' + arches,
        'M51 89L57 58 69 48 119 42 120 67 119 68C117 48 98 52 98 75L83 80C82 55 56 59 56 87Z',
        glass(square ? 'M32 45L41 29H73L66 48Z' : 'M32 45L49 31H79L66 48Z',
            square ? 'M36 44L43 30H57L49 45Z' : 'M38 44L51 32H66L53 45Z', side,
            profile === 'ranger' ? 'M0 0' : 'M90 31L89 46 86 46 87 31Z', paint.body) +
        line('M61 58L99 50M86 56L85 72M83 77L98 73') +
        (pickup ? line(`M${cab} 42V52L119 48`, 2) : path('M112 44L120 42 121 48 116 48Z')) +
        path('M70 50Q67 44 74 43Q82 42 79 47Z', paint.body, 2) +
        path('M7 76L17 80 42 83 55 78 56 88 47 92 10 87Z') +
        path('M14 82L43 85 40 88 16 86Z', silver) + fascia, paint);
}

function exotic(profile, fascia, paint) {
    const wedge = profile === 'wedge';
    const outline = wedge ? 'M6 82L9 71 40 55 65 40H91L110 48 121 47'
        : 'M6 82Q6 66 34 55Q54 37 70 37Q91 36 109 48L120 49';
    return car(outline + 'L122 55 121 68 ' + arches,
        'M51 90L58 71 72 59 120 51 120 68 119 68C117 48 98 52 98 75L83 80C82 55 56 59 56 87Z',
        glass(wedge ? 'M40 56L66 43H86L68 59Z' : 'M36 56Q55 37 84 42L67 59Z',
            'M46 56L65 44H77L59 57Z', 'M74 58L90 43 105 50Z','M92 44L94 54 92 54 90 44Z', paint.body) +
        path('M72 60Q68 53 79 52L81 57Z', paint.body, 2) +
        path('M8 82L47 88 57 84 56 89 48 92 10 86ZM83 78L99 71 99 76 82 82Z') +
        fascia, paint);
}

function beetle(paint) {
    return car('M6 80Q6 64 15 60L28 54C44 17 91 14 111 48Q125 53 121 68L' + arches,
        'M51 88Q49 63 69 60Q94 57 111 48L120 58 119 68C117 48 98 52 98 75L83 80C82 55 56 59 56 87Z',
        glass('M31 54Q42 33 73 33L65 56Z','M36 53L49 38 61 36 50 54Z',
            'M70 56L78 34Q98 37 104 49Z','M88 36L90 54H87L85 36Z',paint.body) +
        line('M24 60Q22 79 31 79T42 60M84 74L97 70',2) +
        path('M10 65C12 54 24 56 20 66S8 74 10 65ZM43 69C44 56 59 56 56 68S42 79 43 69Z',light,2.5) +
        path('M6 76Q32 85 55 79V85Q31 90 6 81Z',silver,2),paint);
}

function bike(moped, {body, shade}) {
    const tires = edge => wheel(33,86,1.24,edge) + wheel(97,74,1.1,edge);
    const frame = moped
        ? 'M30 42L43 40 53 74 67 71Q63 54 82 52L104 50Q117 59 110 73L60 85 48 85Z'
        : 'M31 50L44 42 67 48 80 56 95 46Q114 44 115 60L101 57 84 75 55 84Z';
    const bars = moped ? 'M16 38L38 31 58 36M31 33L22 20H15' : 'M20 39L42 33 61 26 68 27M45 35L41 21H34';
    return `<g stroke="${silver}" fill="${silver}" stroke-width="4">${tires(true)}
        ${path(frame,silver,5)}${line(bars,8)}</g>` + tires(false) +
        line(bars,5) + line('M32 85L40 38',9) + path('M31 83L38 41H41L35 83Z',silver) +
        path(frame,body,3) +
        (moped ? path('M70 72Q70 58 86 57H103L107 65Z',shade) +
            path('M64 53Q61 47 70 46L97 43Q105 44 102 49L72 57Z',ink,2) +
            path('M23 43Q36 33 42 43L48 67 25 68Z',body,2.5)
            : path('M44 55L62 62 72 56 90 59 77 78 57 81Z',ink,2) +
            path('M52 59L61 62 65 70 70 60 80 59 72 75 63 77Z',silver) +
            path('M44 44Q57 32 74 49Q67 63 45 56Z',body,3) +
            path('M46 47Q58 53 71 48Q65 59 47 54Z',shade) +
            path('M70 49L85 48 96 40 104 45 87 56 75 55Z',ink,2) +
            path('M57 82L111 69V75L61 89Z',silver,2)) +
        path('M15 80Q19 60 39 64L50 74Q29 69 15 80Z',body,2) +
        path('M23 39Q23 28 35 29L44 32 40 44 29 47Z',body,2.5) +
        '<ellipse cx="28" cy="38" rx="7" ry="9" fill="#F5F5F5"/>';
}

// Each catalog ID has its own front or signature body details.
const thin = 'M8 63L20 66 18 70 8 67ZM37 67L57 62 51 69 38 71Z';
const sharp = 'M8 62L21 68 18 71 8 66ZM37 68L58 61 52 70 43 71Z';
const lower = 'M10 76L17 79 15 83 10 82ZM22 78L38 80 41 86 18 83ZM45 78L55 75 52 84 45 86Z';
const truckLights = 'M7 55L17 57V69L7 67ZM43 59L56 55 54 68 43 70Z';
const sportLights = 'M9 69L23 71 18 75 8 72ZM36 73L57 65 51 72 41 76Z';
const vents = 'M9 75L20 78 14 82 9 81ZM42 79L56 74 51 84 44 85Z';
const intake = 'M84 64L103 55 94 72 85 76Z';
const roundLights = '<ellipse cx="13" cy="62" rx="5" ry="6" fill="#F5F5F5"/><circle cx="49" cy="64" r="7" fill="#F5F5F5"/>';

const models = {
    // Bolide — high wing and crossed racing lights
    101: p => exotic('wedge', path('M89 41L92 30 122 26 124 35 107 38 112 49 104 48 99 39ZM6 75L23 65 29 84 55 62 52 86 11 82ZM81 62L106 55 87 76Z') +
        path('M24 72Q30 62 36 73L34 84H26Z',p.body,2) +
        '<path d="M10 70L21 80M12 80L20 69M38 69L51 80M39 82L52 66" stroke="#92ffff" stroke-width="3"/>',p),
    // Huayra Codalunga — teardrop lamps and long tail
    102: p => exotic('round', path('M7 76Q25 87 55 75L50 86 13 82ZM10 71Q15 58 23 70ZM38 72Q43 59 57 65L51 73ZM83 63L112 54 90 72Z') +
        path('M12 69H19V71H12ZM43 68H49V71H43ZM51 66H54V69H51Z',light) +
        line('M64 56L59 45H51M78 53L86 43H95M26 72Q22 55 50 50',2),p),
    // Centodieci — five circular vents and split intakes
    103: p => exotic('wedge', path('M7 72L23 69 19 74H7ZM37 69L59 62 55 68 38 73ZM7 77L20 76 21 84 10 82ZM38 77L56 71 49 86 36 85ZM22 84Q19 58 36 71L34 85Z') +
        path('M41 70L55 65 54 67 41 72Z', light) + [0,1,2,3,4].map(i =>
            `<circle cx="${85+i*5}" cy="${66-i*2}" r="2.3" stroke="none"/>`).join(''),p),
    // Sweptail — brushed silver grille and sloping roof
    104: p => roadCar('coupe', path('M16 57L43 60V87L16 83Z',silver,2) +
        line('M20 59V83M25 60V84M30 61V84M35 62V85M40 62V85M30 58V50M81 72L117 52',2) +
        path('M7 63H15V69H7ZM44 65L58 63 54 70H44Z',light,2),p),
    // La Voiture Noire — wraparound side trim
    105: p => exotic('round', path('M8 69L22 72 20 77 6 74ZM38 72L59 63 55 71 38 77ZM20 72Q28 58 37 72L34 86 23 85ZM84 58L108 52 85 76Z') +
        path('M101 50Q69 54 87 77L98 73 86 81Q63 53 101 50ZM40 73L56 66 54 69 40 75ZM26 54L30 55 31 66 28 66Z',light),p),
    // Boat Tail — two-tone coachwork and gold pinstripes
    106: p => roadCar('classic', path('M9 62L34 51 65 54 48 63ZM91 34L107 45 119 47 96 50Z','#47556c') +
        path('M17 59L42 62V86L17 83Z',ink,2) + path('M7 64H16V70H7ZM43 65H57V70H43Z',light,2) +
        path('M20 61L22 61V82H20ZM26 62H28V83H26ZM32 63H34V84H32ZM38 64H40V84H38ZM59 61L121 48V51L59 64Z','#ffcc76'),p),
    // Used lot
    // Beater Hatchback
    1: p => roadCar('hatch', path('M8 62L54 65V74L7 70ZM9 77L54 81V86L9 82Z') +
        path('M10 64L19 65V69L10 68ZM40 67H51V71H40Z',light) + line('M88 69L94 62M91 70L95 66'),p),
    // Vintage Moped
    2: p => bike(true,p),
    // Rusty Toyota Camry
    3: p => roadCar('classic',path(thin + 'M21 66L36 67 35 72 22 71ZM14 77L48 80 44 85 17 82Z') + line('M79 31H92'),p),
    // Rusty Honda Civic
    4: p => roadCar('sedan',path('M8 62Q25 70 56 63L51 71 11 69ZM16 75L46 78 42 85 19 82Z') +
        path('M10 65L19 68H11ZM38 68L53 65 49 69H38Z', light),p),
    // Old Ford Ranger
    5: p => utility('ranger',path(truckLights + 'M18 57L42 59V70L18 68Z') +
        path('M9 58L15 59V64L9 63ZM45 61L54 59 52 65H45ZM20 62L40 64V66L20 64Z',silver),p),
    // Used Mazda 3
    6: p => roadCar('compact',path(sharp + 'M17 72L46 74Q32 97 17 72Z') + line('M85 73L98 62'),p),
    // Used Ford Fiesta
    7: p => roadCar('hatch',path('M10 62L20 71 8 68ZM39 72L58 60 52 70ZM15 76L21 70 38 72 45 80 36 85 22 83Z') +
        path('M20 76L40 78 40 80 20 78Z',silver),p),
    // Used Honda Fit
    8: p => roadCar('hatch',path('M13 59L22 69 39 70 57 58 54 71 11 69ZM12 74L51 77 45 86 17 82Z') +
        path('M44 69L55 61 51 68Z',light) + line('M60 71L95 58',2),p),
    // Used Jeep Grand Cherokee
    9: p => utility('box',path('M7 56L56 58 55 67 7 65ZM14 71L48 73 45 79 17 76Z') +
        path('M8 58L16 59V64L8 63ZM43 60H54V65H43Z',light) +
        Array.from({length:7},(_,i)=>`<rect x="${18+i*3.5}" y="56" width="3.5" height="13" rx="1.5" fill="#262626" stroke="${silver}" stroke-width="1"/>`).join(''),p),
    // Used Harley Cruiser
    10: p => bike(false,p),
    // Used BMW 328i
    11: p => roadCar('classic',path(thin + lower + 'M20 65L27 66 26 74 20 72ZM30 66H37L36 74H30Z') +
        path('M40 68L53 65 49 69H40Z',light),p),
    // Used Nissan Altima
    12: p => roadCar('sedan',path('M10 61L22 68H37L57 59 52 70 42 71 35 79 23 78 17 70 9 69ZM18 80L42 82V86L17 84Z') +
        path('M18 67L25 74H34L42 68 36 77 23 76Z',silver),p),
    // Classic VW Beetle
    13: beetle,

    // Auto mall
    // Honda Civic LX
    14: p => roadCar('fastback',path('M8 63L30 65 57 62 51 69 11 68ZM9 73L52 75 47 85 17 83Z') +
        path('M9 64L18 66H10ZM38 66L54 64 50 67H38ZM16 74L22 82 17 81ZM44 75L39 84 44 83Z',light),p),
    // Toyota Camry SE
    15: p => roadCar('sedan',path(sharp + 'M10 74L28 70 51 75 47 86 13 82Z') +
        path('M15 76L44 78 44 80 15 78ZM18 80L42 82 42 84 18 82Z',silver),p),
    // Hyundai Elantra N
    16: p => roadCar('fastback',path('M8 62L28 66 57 61 49 83 29 87 10 81Z') +
        path('M10 65L20 68 12 69ZM39 67L54 64 50 68 38 70Z',light) + line('M82 61L96 70 83 73M99 39H113',2),p),
    // Subaru Forester
    17: p => utility('tall',path('M7 54L18 57 16 66 8 65ZM41 59L57 54 54 66 44 67ZM17 62L22 56 36 57 44 63 38 74 22 72Z') +
        path('M19 60L41 62 40 65 20 63Z',silver) + line('M59 26L66 22H97L102 27',3),p),
    // Toyota RAV4 Hybrid
    18: rav4,
    // Mazda CX-5 Turbo
    19: p => utility('sport',path('M8 56L18 59 41 60 58 54 51 62 43 64Q31 92 16 63L8 60Z') +
        path('M16 62Q28 84 44 62Q30 91 16 62Z',silver),p),
    // Tesla Model 3 EV
    20: p => roadCar('fastback',path('M10 60L21 68Q8 70 10 60ZM36 70L57 60Q54 72 36 70ZM13 79Q30 85 50 80L43 86 18 83Z') +
        line('M21 72Q29 76 37 73'),p),
    // Chevrolet Silverado 1500
    21: p => utility('pickup',path('M7 54L31 58 57 55 54 74 8 71Z') +
        path('M8 61L32 64 56 61V65L32 68 8 65Z',silver) +
        path('M9 56L19 58V61L9 59ZM41 59L55 57V60L41 62Z',light),p),
    // Ford Bronco 4x4
    22: p => utility('bronco',path('M6 53L31 56 57 53 56 70 7 68Z') + roundLights +
        path('M8 60L56 62V65L8 63Z',light) + line('M38 25H116M99 29V41',4),p),
    // Ford F-150 XL
    23: p => utility('pickup',path(truckLights + 'M16 55L44 57V74L16 72Z') +
        path('M9 57L16 58V61H12V65H16V68L9 67ZM43 60L55 57V68L43 70V67L52 65V61L43 63Z',light) +
        path('M18 60L41 62V65L18 63ZM18 66L41 68V71L18 69Z',silver),p),
    // Audi A4 Quattro
    24: p => roadCar('sedan',path(sharp + 'M16 73L21 64 38 65 45 76 39 85 20 83ZM10 74L15 75 17 82 10 81ZM47 76L55 73 53 83H46Z') +
        path('M22 70L38 71V73L22 72ZM21 76L40 77V79L21 78Z',silver),p),
    // Tesla Model Y EV
    25: p => utility('sport',path('M10 54L20 62Q9 64 10 54ZM37 64L57 54Q53 65 37 64ZM15 74Q31 78 49 74L44 80 17 78Z') +
        line('M20 67Q28 71 38 68'),p),
    // Ford Mustang GT
    26: p => roadCar('coupe',path(thin + lower + 'M16 68L20 63 38 64 45 69 39 77 22 76Z') +
        path('M42 67L45 66 43 70H41ZM47 66L50 65 48 69H46ZM52 65L55 64 53 68H51Z',light) + line('M106 44H120',3),p),
    // BMW 3-Series Sedan
    27: seriesThree,
    // Chevrolet Corvette Stingray
    28: p => exotic('wedge',path('M10 69L23 75 9 73ZM37 76L62 62 53 73ZM10 76L28 82 54 75 50 86 12 82ZM84 61L108 53 86 75Z') +
        path('M40 75L58 66 51 72Z',light),p),
    // BMW M4 Competition
    29: p => roadCar('coupe',path(sharp + vents + 'M17 66Q16 62 27 64L27 86 16 84ZM31 64Q41 63 41 68L42 87 31 86Z') +
        path('M20 68L22 68 21 81H19ZM34 68H36L37 82H35Z',silver),p),
    // Porsche Macan GTS
    30: p => utility('sport',path('M8 60Q13 49 21 60Q18 66 8 60ZM39 63Q48 51 57 56Q54 65 39 63ZM7 65L18 67 17 76 8 74ZM21 66L41 67 38 78 23 77ZM44 68L56 64 54 75 44 77ZM84 69L98 63 97 71 84 75Z') +
        path('M43 61L53 57 51 61Z',light),p),

    // Exotic and luxury showroom
    // Porsche 911 Carrera
    31: carrera,
    // Mercedes-AMG G 63 SUV
    32: p => utility('box',path('M17 54L43 56V73L17 71ZM8 48H17V53H8ZM47 48H56V53H47Z') +
        roundLights + path('M21 56H23V70H21ZM26 56H28V70H26ZM31 57H33V70H31ZM36 58H38V71H36Z',silver) +
        line('M38 24H115M59 60L118 49M98 30V42',3),p),
    // Aston Martin DB12
    33: p => exotic('round',path('M9 68Q15 62 21 70L9 71ZM39 72Q48 63 56 64Q52 72 39 72ZM12 76Q30 68 50 77L44 85Q29 82 17 83ZM83 62L99 60 86 66Z') +
        path('M17 77Q30 73 45 78Q29 77 17 79Z',silver),p),
    // Lamborghini Huracán
    34: p => exotic('wedge',path(sportLights + vents + 'M20 82L25 77 36 78 40 85ZM84 65L100 59 95 71 86 74Z') +
        path('M40 74L48 70 53 69 48 72 49 74 46 72Z',light) + line('M22 68L40 56M36 70L65 59'),p),
    // Ferrari Roma
    35: p => exotic('round',path('M9 67L22 69 16 72 8 70ZM36 71L56 66 50 71 38 73ZM14 74L46 76Q41 93 14 80Z') +
        path('M18 76L42 78V80L18 78ZM23 80L38 81V83L23 82Z',silver) + line('M83 71L102 57'),p),
    // Lamborghini Urus Performante
    36: p => utility('sport',path('M7 54L22 60 17 63 8 59ZM34 62L58 53 52 61 41 65ZM7 63L20 66 14 76 7 73ZM16 76L23 65 37 66 44 78ZM40 67L56 62 53 75 46 79ZM83 67L99 56 93 68Z') +
        path('M44 61L54 56 50 60 48 63Z',light),p),
    // Bentley Continental GT
    37: p => roadCar('coupe',path('M19 61L39 63 38 78 20 76ZM11 78L52 80 47 86 13 83Z') +
        '<g fill="#F5F5F5"><circle cx="12" cy="67" r="5"/><circle cx="46" cy="68" r="6"/><circle cx="56" cy="65" r="3.5"/></g>' +
        line('M83 62L98 58',3),p),
    // McLaren 720S
    38: p => exotic('round',path('M10 67Q22 64 22 78Q5 77 10 67ZM37 78Q38 65 59 63Q57 78 37 78ZM13 80L48 82 44 86 17 83ZM82 61Q91 64 104 53L85 73Z') +
        path('M10 69Q18 66 20 73ZM41 74Q46 66 56 66Z',light),p),
    // Rolls-Royce Phantom
    39: p => roadCar('classic',path('M17 57L42 60V87L17 84ZM8 62L16 63V69L8 68ZM43 64L57 62 54 70 43 71Z') +
        path('M9 64H15V66H9ZM44 66L55 64 53 67 44 68Z',light) +
        path('M20 61H22V82H20ZM25 61H27V82H25ZM30 62H32V83H30ZM35 62H37V84H35Z',silver) +
        line('M29 57V52M50 31H94',2),p),
    // Ferrari SF90 Stradale
    40: p => exotic('round',path('M9 67L24 70 19 73 8 71ZM36 72L59 65 53 72 39 75ZM9 74L19 76 26 82 38 82 45 76 57 74 50 86 13 82Z' + intake) +
        path('M39 72L55 68 50 71 42 73Z',light),p),
    // Lamborghini Revuelto
    41: p => exotic('wedge',path('M8 71L24 74 14 83 8 81ZM37 76L61 64 52 84 42 85ZM19 83L28 76 39 85ZM84 61L105 56 93 63 86 76Z') +
        line('M19 69L41 56M36 70L60 58M106 46L121 43',2) +
        path('M9 72L18 75 12 80 15 75ZM40 76L49 73 58 67 51 75 51 82 48 75Z',light),p),
    // Bugatti Chiron Hypercar
    42: p => exotic('round',path('M7 68L21 69 20 74 7 72ZM38 70L59 65 56 72 38 75ZM20 72C20 62 38 63 37 73L35 86 23 85Z' + vents) +
        path('M84 57Q106 53 96 68L87 75Z') +
        path('M41 71H44V73H41ZM46 70H49V72H46ZM51 69H54V71H51Z',light) +
        line('M104 49Q81 49 84 75',3),p),
    // Pagani Huayra Roadster
    43: p => exotic('round',path('M9 68Q19 58 23 72L10 73ZM39 73Q47 60 57 65L52 74ZM9 76Q28 84 54 76L48 86 13 82ZM85 61Q103 54 88 72Z') +
        '<g fill="#F5F5F5" stroke="none"><circle cx="15" cy="69" r="2.5"/><circle cx="46" cy="70" r="2.6"/><circle cx="52" cy="68" r="2"/></g>' +
        line('M66 56L58 47 51 47M79 54L86 45H92',3),p),
    // Koenigsegg Jesko
    44: p => exotic('wedge',path(sportLights + intake + 'M8 75L24 79 28 83 43 79 56 74 52 86 13 82ZM93 43L98 35 122 32 122 40 104 41 106 48Z') +
        line('M8 83L50 92 59 87M71 40L84 37H92',3),p)
};

export function vehicleIcon(modelId, color) {
    if (!Object.hasOwn(models, modelId)) return '<i class="fas fa-car text-slate-400" aria-hidden="true"></i>';
    const paint = vehiclePaints[paintKey(color)];
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="100%" height="100%"
        role="img" aria-label="${paint.label} paint" stroke="${ink}" stroke-width="2.3"
        stroke-linejoin="round" stroke-linecap="round">${models[modelId](paint)}</svg>`;
}
