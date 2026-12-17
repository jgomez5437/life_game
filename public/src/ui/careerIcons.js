// Shared 128-unit canvas for career cards and current jobs.
const fire = `
<path fill="#722837" d="M18 86L22 102Q64 115 106 102L110 86Z"/>
<path fill="#ed4531" d="M18 80C18 39 36 21 64 21S110 39 110 80Z"/>
<path fill="#ac2927" stroke="none" d="M21 72Q26 35 51 26Q34 42 37 70ZM107 72Q103 35 77 26Q94 42 91 70Z"/>
<path fill="#ff6443" d="M53 52L56 20Q64 14 72 20L75 52Z"/>
<path fill="none" stroke="#ffaf7a" stroke-width="4" d="M31 52Q35 40 45 34M62 23V34"/>
<path fill="#343542" d="M17 68Q64 61 111 68L112 84H16Z"/>
<path stroke="#ffde69" stroke-width="6" d="M24 75L36 74M92 74L104 75"/>
<path fill="#a22322" d="M6 92V98Q64 114 122 98V92Z"/>
<path fill="#ff5137" d="M17 81Q64 76 111 81L122 93Q64 104 6 93Z"/>
<path fill="none" d="M18 90L40 91M88 91L110 90" stroke="#ff9666" stroke-width="3"/>
<path fill="#ffca49" d="M38 43Q52 42 64 32Q76 42 90 43L88 66Q87 83 64 91Q41 83 40 66Z"/>
<path fill="#313343" d="M44 48Q56 46 64 40Q72 46 84 48L82 66Q81 78 64 85Q47 78 46 66Z" stroke-width="1.8"/>
<path fill="#ff7835" stroke="none" d="M64 79Q45 73 55 57L59 63Q65 58 63 47Q83 64 73 75Z"/>
<path fill="#ffea80" stroke="none" d="M64 79Q55 74 66 62Q74 76 64 79Z"/>`;
const medicine=`
<path fill="#faf9ee" d="M44 18L24 26Q16 28 15 39L6 94L25 100L31 77L28 114Q64 121 100 114L97 77L103 100L122 94L113 39Q111 28 104 26L84 18Z"/>
<path fill="#bbcfdf" stroke="none" d="M31 45L38 84L34 111L61 116L30 113L32 76L24 98L12 94L21 88ZM98 44L91 88L96 113L77 116L99 113L96 76L104 98L118 94L107 89Z"/>
<path fill="#209791" d="M41 17L51 11H77L88 17L64 87Z"/>
<path fill="#174962" d="M49 14H79L64 35Z"/>
<path fill="none" stroke="#69e0ce" stroke-width="5" d="M48 15L64 38L80 15"/>
<path fill="#dfeaf4" d="M51 11L34 24L45 36L36 42L64 83L92 42L83 36L94 24L77 11L64 71Z"/>
<path d="M64 83V116M13 85L26 89M102 89L115 85" fill="none"/>
<circle cx="57" cy="91" r="2"/><circle cx="57" cy="105" r="2"/>
<path fill="#d8e9f3" d="M73 78H94V97L84 102L73 97Z"/>
<path d="M83.5 83V94M78 88.5H89" stroke="#e3424e" stroke-width="4"/>
<path d="M44 17Q32 20 34 43M84 17Q99 21 95 57" fill="none" stroke="#253c5b" stroke-width="5"/>
<path d="M27 40C20 82 49 82 43 40" fill="none" stroke="#283550" stroke-width="6"/>
<path d="M27 40C20 82 49 82 43 40" fill="none" stroke="#83abc7" stroke-width="2.6"/>
<path d="M26 40H30M41 40H45" stroke-width="5"/>
<circle cx="95" cy="61" r="11" fill="#466381"/><circle cx="95" cy="61" r="6" fill="#cfebf7" stroke-width="1.7"/>`
const law=`
<path fill="#8e343e" d="M16 86L77 75L111 85V105L50 118L16 108Q10 98 16 86Z"/>
<path fill="#fae4b5" d="M18 90L51 99L108 88V101L50 113L18 104Z"/>
<path fill="#c24a40" d="M16 86L76 74L112 84L50 98Z"/>
<path fill="#722a3a" d="M16 86L50 98Q45 107 50 118L16 108Q10 100 16 86Z"/>
<path d="M22 92L21 105M41 99L40 111" stroke="#ffcb62" stroke-width="3"/>
<path d="M56 105L100 96" stroke="#c8a372" stroke-width="1.5"/>
<path fill="#c68829" d="M44 86L57 78L61 30H67L71 78L84 86Q64 96 44 86Z"/>
<path d="M63 38L62 77" stroke="#fff2a2" stroke-width="3"/>
<path fill="#f4b73c" d="M19 31L55 23L64 18L73 23L109 31L105 37L72 31L64 36L56 31L23 37Z"/>
<circle cx="64" cy="20" r="8" fill="#ffd25e"/><circle cx="62" cy="18" r="2.7" stroke="none" fill="#fff6ae"/>
${[25,103].map(x=>`<g transform="translate(${x} 0)">
<path d="M-17 62L0 34L17 62M0 35V61" stroke="#262626" stroke-width="4" fill="none"/>
<path d="M-17 62L0 34L17 62M0 35V61" stroke="#ffd774" stroke-width="1.9" fill="none"/>
<circle cy="34" r="4.5" fill="#ffce52"/>
<path fill="#e9a333" d="M-20 60H20Q17 76 0 76Q-17 76 -20 60Z"/>
<path d="M-14 64H12M-9 68H0" stroke="#ffeb89" stroke-width="3"/></g>`).join('')}`

// Draw only from known catalog entries. Job titles from saves never become SVG markup.
const ink = '#262626', navy = '#354766', blue = '#3a8fe5', sky = '#88dbfa', white = '#fff9eb';
const red = '#ec4b40', gold = '#ffc349', tan = '#f2ac68', brown = '#985337', pink = '#ff92a4';
const teal = '#31c6ac', green = '#48ae63', silver = '#b8cee1', purple = '#9060df';
const path = (fill,d,w=2.4) => `<path fill="${fill}" d="${d}" stroke-width="${w}"/>`;
const line = (stroke,w,d) => `<path fill="none" stroke="${stroke}" stroke-width="${w}" d="${d}"/>`;
const box = (x,y,w,h,c,r=3) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" rx="${r}"/>`;
const dot = (cx,cy,r,c,w=2.4) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${c}" stroke-width="${w}"/>`;
const group = (t,art) => `<g transform="${t}">${art}</g>`;
const place = (x,y,k,art) => group(`translate(${x} ${y}) scale(${k})`,art);
const row = (xs,fn) => xs.map(fn).join('');
const pair = art => art + group('translate(128 0) scale(-1 1)',art);
const star = path(gold,'M0 -17L5 -6L17 -5L8 4L11 16L0 10L-11 16L-8 4L-17 -5L-5 -6Z');
const heart = path(red,'M0 17C-36 -5 -14 -25 0 -11C14 -25 36 -5 0 17Z') + line(pink,3,'M-12 -5Q-10 -10 -6 -9');
const cross = path(red,'M-6 -17H6V-6H17V6H6V17H-6V6H-17V-6H-6Z',1.5);
const coin = dot(0,0,19,gold)+dot(0,0,14,'#ffe68b',1.6)+line('#aa5d1f',3,'M5 -7H-2Q-11 -4 0 0T3 7H-5M0 -10V10');
const pill = group('rotate(36)',path(white,'M-14 -20A14 14 0 0 1 14 -20V19A14 14 0 0 1 -14 19Z')+
    path(red,'M-14 0H14V19A14 14 0 0 1 -14 19Z')+line(sky,3,'M-7 -20V-9')+line(pink,3,'M-7 8V18'));
const handle = (d,c) => line(ink,10,d)+line(c,5,d);
const bag = c => path(c,'M24 42H89L99 114H13Z')+path('#994361','M89 42L105 37L118 105L99 114Z')+
    path('#ffd3a2','M24 42L42 36H105L89 42Z')+handle('M37 54V33C37 6 76 6 76 33V54',white);
const cap = path(navy,'M31 44V78Q64 94 97 78V44Z')+path('#526b96','M6 42L64 16L122 42L64 67Z')+
    line(gold,4,'M64 42L106 53V79')+dot(64,42,5,gold)+path(gold,'M106 72L99 96H113Z');
const book = c => box(14,77,98,28,c,6)+box(23,82,88,17,white)+line('#d2b68f',2,'M34 90H106');
const wheels = pair(dot(33,96,15,navy)+dot(33,96,7,silver));
const jacket = c => path(c,'M45 14H83L109 26L121 97L101 101L94 73L97 115H31L34 73L27 101L7 97L19 26Z')+
    pair(path('#2f555a','M34 46L41 109H33L35 73L25 99L16 96L25 91Z',0)+line(ink,2,'M10 86L28 90'));
const suit = c => jacket(c)+path(white,'M43 15H85L64 88Z')+path(red,'M55 17H73L68 30L73 61L64 83L55 61L60 30Z')+
    pair(path('#567093','M42 12L30 29L43 38L35 44L64 88Z'))+line(ink,2,'M64 88V115');
const shield = path(gold,'M64 9Q81 24 109 24V58Q108 96 64 118Q20 96 19 58V24Q47 24 64 9Z')+
    path(navy,'M64 21Q79 32 99 33V58Q98 89 64 106Q30 89 29 58V33Q49 32 64 21Z');
const display = box(12,17,104,75,navy,7)+box(18,23,92,60,'#183459')+
    path(silver,'M53 92H75L80 105H92V112H36V105H48Z');
const chart = box(17,70,19,39,blue)+box(43,55,19,54,sky)+box(69,41,19,68,teal)+
    path(green,'M9 53L41 23L60 34L84 14L78 7L110 8L104 38L95 27L62 52L43 41L17 66Z');
const mug = path(white,'M80 49C137 39 122 96 78 91L80 78Q119 74 84 61Z')+
    path(white,'M14 45H92Q93 107 55 107Q16 107 14 45Z')+
    path(brown,'M14 45C15 26 91 26 92 45C91 65 15 65 14 45Z')+
    line(silver,5,'M38 26C27 18 44 14 36 6M61 24C51 17 67 11 61 6');
const cloche = dot(64,32,8,gold)+path(silver,'M16 84Q19 38 64 38Q109 38 112 84Z')+
    line(white,6,'M29 71Q34 53 55 49')+path(white,'M6 83H122L109 96H19Z');
const code = line(teal,6,'M46 39L29 53L46 66M82 39L99 53L82 66')+line(white,6,'M70 34L58 72');

const tracks = {
    fire_service: fire, medicine, law,
    retail: bag('#f26d70')+group('rotate(23 87 73)',path(gold,'M68 62L83 46L101 62V99H68Z')+
        dot(84,59,3,white)+line(brown,3,'M75 86L94 70')+dot(77,73,3,brown,0)+dot(92,85,3,brown,0)),
    food_service: path(white,'M33 86V68C-3 69 0 22 31 27C42 -3 85 -3 97 27C128 22 131 69 95 68V86Z')+
        line(silver,4,'M32 28Q22 43 35 51M97 28Q106 43 94 51M50 51V79M78 51V79')+
        box(30,77,68,17,white)+path(red,'M33 103L64 110L94 103L79 121L64 115L48 121Z'),
    trades: path(gold,'M17 76C17 8 111 8 111 76L123 86V97Q64 116 5 97V86Z')+
        path('#ee8a23','M13 81Q65 67 115 81L121 87Q64 79 7 87Z')+
        path('#ffe381','M51 68L52 21Q64 15 76 21L77 68Z')+pair(line(white,4,'M29 63Q30 46 42 39'))+
        line(brown,3,'M9 92Q64 105 119 92'),
    law_enforcement: shield+place(64,60,1.86,star)+dot(64,60,10,blue)+line(white,3,'M60 58L64 54'),
    logistics: box(8,31,67,61,'#ffad36')+path('#eb5137','M75 49H99L119 75V96H75Z')+
        path(sky,'M83 56H96L110 74H83Z')+box(6,88,116,10,silver)+wheels+
        line(white,6,'M19 48H60M19 60H50M19 72H39'),
    software_eng: display+code,
    graphic_design: group('rotate(34 64 64)',box(45,79,38,38,purple)+box(41,78,46,12,gold)+
        path('#d4e9ff','M64 7L96 58L80 78H48L32 58Z')+path(sky,'M65 13L92 58L79 76H64Z',0)+
        line(ink,3,'M64 9V56')+dot(64,57,7,navy))+dot(27,22,10,pink)+dot(16,46,8,teal)+dot(54,13,7,gold),
    education_track: book(red)+group('translate(0 -5)',cap),
    nursing: jacket('#30b6ae')+path('#1c576c','M45 15H83L64 46Z')+line('#88f3e3',5,'M43 16L64 49L85 16')+
        place(62,78,1.48,heart)+line(white,4,'M39 78H51L57 68L64 87L72 73L77 78H86'),
    banking: box(19,41,90,62,silver)+row([23,47,71,95],x=>box(x,42,11,57,white))+
        path(white,'M7 43L64 12L121 43Z')+dot(64,31,7,gold)+box(12,98,104,12,white)+place(91,89,1.32,coin),
    psychiatry: path('#b3ddef','M84 116H32L36 90C-2 36 52 -9 91 24Q106 35 103 54L116 75H102V94H82Z')+
        path(pink,'M42 69C20 65 25 42 36 42C35 25 58 18 64 27C77 16 98 33 89 45C103 57 83 74 72 67L66 80L53 68Z')+
        line('#ae476d',3,'M64 28Q52 35 63 48L55 57M36 42Q51 40 48 51M89 45Q73 41 74 57'),
    corp_finance: chart+place(94,87,1.32,coin),
    real_estate: path(white,'M17 54L60 19L102 55V103H17Z')+path(red,'M7 52L60 10L113 52L104 63L60 28L16 63Z')+
        box(28,60,22,24,sky)+box(61,58,26,45,brown)+group('rotate(40 84 86)',box(78,83,12,42,gold)+
        path(gold,'M89 106H100V114H89Z')+dot(84,71,18,gold)+dot(84,71,8,navy)),
    military: jacket('#739362')+path('#354836','M45 15H83L64 41Z')+pair(path('#b5c779','M45 13L34 30L45 40L64 42Z')+
        box(32,63,24,22,'#57774c')+box(31,60,26,9,'#adbc83')+box(20,24,23,8,'#496448'))+
        line(ink,2,'M64 42V113')+place(84,49,.61,star)+line(gold,6,'M34 51H53')+line(red,6,'M39 51H45'),
    journalism: box(28,28,91,84,silver,8)+box(10,16,96,96,white,5)+box(20,48,34,28,sky)+
        path(green,'M21 74L33 57L44 67L53 59V75Z',1.5)+line(navy,7,'M23 32H92')+
        line('#61799c',4,'M65 50H94M65 61H94M65 72H94M22 87H93M22 98H81'),
    marketing_track: group('rotate(-17 64 64)',box(28,61,19,51,navy)+box(11,43,39,31,red,8)+
        path(white,'M38 43L90 19V99L38 74Z')+path('#f1c6a2','M40 64L88 78V95L40 73Z',0)+
        path(red,'M90 19C67 20 67 97 90 99C110 98 110 20 90 19Z')+dot(91,59,9,gold)+
        line(gold,5,'M111 45L117 39M113 59H123M111 73L117 79')),
    social_work: place(64,46,2.07,heart)+pair(path('#f7b481','M12 44Q20 40 23 50L30 69L48 80L35 66Q33 57 43 60L60 76L64 99L35 106L11 73Z')+
        path(blue,'M27 104L60 94L65 113L33 121Z')),
    pharmacy: box(17,33,64,79,teal,10)+box(23,15,52,20,white)+line(silver,3,'M33 19V30M44 19V30M55 19V30M66 19V30')+
        box(17,50,64,44,white)+place(48,72,.92,cross)+place(93,84,1.1,pill),
    mafia_syndicate: path(navy,'M15 105L25 77L64 62L103 77L113 105L64 119Z')+
        path(white,'M39 71L64 116L89 71Z')+path(red,'M55 74H73L68 86L72 104L64 116L56 104L60 86Z')+
        path('#49465b','M23 60L33 20Q37 13 64 22Q91 13 95 20L105 60Z')+
        path(red,'M27 42Q64 49 101 42L104 60H24Z')+
        path(ink,'M7 63Q17 48 64 53Q111 48 121 63Q107 74 64 74Q21 74 7 63Z')+
        line(silver,3,'M39 33L42 26L58 30')+dot(92,89,8,red)+dot(94,87,3,pink,0),
    pro_athlete: path(blue,'M34 14L51 9Q64 30 77 9L94 14L115 49L100 62L94 54V115H34V54L28 62L13 49Z')+
        pair(line(white,5,'M23 37L39 48M19 45L35 56M40 104H64'))+
        line(white,8,'M52 45H77L58 85')+line(gold,4,'M48 12Q64 40 80 12'),
    politician: suit(navy)+path('#cf8143','M19 71H109L98 116H30Z')+box(15,66,98,12,brown)+
        pair(line(ink,4,'M40 65L34 48L46 43')+dot(46,43,4,navy))+place(64,97,.81,star)
};

const partTime = {
    'Babysitter': group('rotate(26 64 64)',box(36,39,56,79,white,14)+box(33,29,62,18,sky)+
        path(tan,'M41 29Q40 20 54 18Q54 6 64 6Q74 6 74 18Q88 20 87 29Z')+
        line(blue,3,'M38 60H50M38 73H46M38 86H50')+place(68,81,.82,heart)),
    'Amusement Park Crew': dot(64,55,43,sky)+dot(64,55,36,navy)+
        row([0,60,120,180,240,300],angle=>group(`rotate(${angle} 64 55)`,line(white,3,'M64 55V13')+dot(64,13,9,angle%120?gold:red)))+
        handle('M32 115L64 55L96 115',red)+dot(64,55,11,gold)+box(20,110,88,8,blue),
    'Movie Theater Crew': box(16,46,96,66,navy,6)+path(white,'M52 62L82 79L52 96Z')+
        box(14,36,100,16,ink)+row([20,46,72,98],x=>line(white,9,`M${x} 48l8 -9`))+
        group('rotate(-10 16 35)',box(14,20,100,16,ink)+row([20,46,72,98],x=>line(white,9,`M${x} 24l8 9`))),
    'Dog Walker': path(tan,'M22 59Q21 21 64 21Q107 21 106 59L101 92Q63 121 27 92Z')+
        pair(path(brown,'M50 24Q16 7 8 66Q15 92 29 74Z')+dot(44,59,6,ink)+dot(42,57,2,white,0))+
        box(53,85,22,31,pink,10)+path(white,'M64 66Q103 61 91 91Q79 101 64 91Q49 101 37 91Q25 61 64 66Z')+
        path(ink,'M53 71Q64 67 75 71Q73 81 64 83Q55 81 53 71Z'),
    'Fast Food Crew': box(18,78,92,26,tan,12)+box(13,65,102,19,brown,9)+path(gold,'M13 64H114L88 80L49 67L29 75Z')+
        path(green,'M14 49H112Q126 73 99 62Q88 76 68 61Q52 76 39 63Q8 75 14 49Z')+
        path('#ffae48','M13 54C15 5 113 5 115 54Z')+line(white,4,'M33 42L38 38M54 30L58 33M74 41L79 37M91 43L96 46'),
    'Security Guard': shield+handle('M50 60V50A14 14 0 1 1 78 50V60',silver)+box(42,57,44,31,gold)+dot(64,70,4,ink)+line(ink,4,'M64 70V79'),
    'Grocery Clerk': group('rotate(20 85 44)',box(75,7,21,71,tan,10)+line(white,3,'M77 21L86 25M77 34L86 38'))+
        dot(42,47,19,red)+path(green,'M43 31Q42 9 65 15Q61 31 43 31Z')+box(11,52,106,13,gold)+
        path('#ea6145','M13 65H115L103 110H25Z')+row([39,56,73,90],x=>line(white,6,`M${x} 77v20`))+
        handle('M24 57L59 25L104 57',navy),
    'Landscaper': group('rotate(33 64 64)',box(57,27,14,58,tan)+box(42,9,44,24,green,8)+box(50,15,28,11,white)+
        path(silver,'M37 68H91Q93 107 64 121Q35 107 37 68Z')+line(white,4,'M48 78Q48 95 60 104'))+
        path(green,'M63 100Q61 67 110 63Q117 104 63 100Z')+line('#28694d',3,'M62 103L98 76'),
    'Tutor': box(10,16,108,85,tan)+box(17,23,94,69,'#236553')+line(white,5,'M27 54H45M36 45V63M57 48H70M57 59H70M84 44Q106 35 94 53L90 59')+
        dot(90,70,3,white,0)+box(42,86,24,6,white)+box(66,94,40,15,blue),
    'Waiter/Waitress': cloche+path(red,'M27 13L64 24L101 13V38L64 27L27 38Z')+box(56,16,16,19,'#ac3131'),
    'Ride-Share Driver': box(43,14,42,18,gold,6)+path(blue,'M11 62L29 29H99L117 62V98H11Z')+
        path(navy,'M22 60L35 35H93L106 60Z')+line(sky,4,'M39 51L51 40M54 51L60 45')+
        pair(box(15,88,20,25,ink,6)+dot(29,76,9,white))+box(47,76,34,12,navy),
    'Barista': mug+place(54,79,.78,heart)+line(silver,6,'M15 110H99'),
    'Library Assistant': group('translate(0 5)',book(red))+group('translate(-4 -24)',book(teal))+
        group('translate(4 -53)',book(blue))+path(gold,'M72 29H90V76L81 68L72 76Z'),
    'Pharmacy Tech': box(19,19,74,93,blue,6)+box(26,26,60,79,white)+box(37,12,38,20,silver)+
        place(56,55,.8,cross)+line(navy,4,'M37 79H68M37 91H60')+place(92,84,1.06,pill),
    'Freelancer': box(14,20,100,76,navy,6)+box(20,26,88,60,sky)+
        path(white,'M15 94H113L123 108H5Z')+path(silver,'M5 108H123L117 114H11Z')+
        group('rotate(35 69 53)',box(61,6,16,69,gold)+box(61,5,16,14,pink)+path(tan,'M61 74H77L69 91Z')),
    'Personal Trainer': group('rotate(-30 64 64)',box(5,56,118,16,silver)+line(white,3,'M43 60H85')+
        pair(box(12,39,16,50,navy,5)+box(24,27,21,74,blue,6)+line(sky,4,'M31 36V80')))
};

export function careerIcon(key, size = 48) {
    if (typeof key !== 'string') return '<i class="fas fa-briefcase" aria-hidden="true"></i>';
    const art = Object.hasOwn(tracks, key) ? tracks[key] : Object.hasOwn(partTime, key) ? partTime[key] : null;
    if (!art || !Number.isFinite(size)) return '<i class="fas fa-briefcase" aria-hidden="true"></i>';
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 128 128"
        class="shrink-0" aria-hidden="true" data-career-icon="${key}" stroke="#262626"
        stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">${art}</svg>`;
}
