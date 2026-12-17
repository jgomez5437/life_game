// All artwork shares a 128-unit canvas and the property icon outline.
const p=(c,d,w=2.3)=>`<path d="${d}" fill="${c}" stroke-width="${w}"/>`;
const l=(c,d,w=2)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
const group=(t,b)=>`<g transform="${t}">${b}</g>`;
const box=(x,y,w,h,c,s=2)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" stroke-width="${s}" rx=".8"/>`;
const ink='#262626', cream='#fff2d6',white='#fffdf4', lawn='#82c568', glass='#80cfee',roof='#536e92';
const bush=(x,y,k=1)=>group(`translate(${x} ${y}) scale(${k})`,p('#449c69','M0 0Q-3 -11 3 -10Q8 -21 13 -10Q22 -13 19 3Z'));
const tree=(x,y,k=1)=>group(`translate(${x} ${y}) scale(${k})`,l(ink,'M0 0V-10',3)+p('#369569','M0 -5C-15 -5 -5 -32 0 -32S15 -5 0 -5Z')+p('#8cd76d','M-1 -30Q-7 -19 -5 -11Q0 -14 -1 -30',0));
const garage=
p(lawn,'M5 97L49 77L123 86L123 96L81 117L5 103Z')+
p('#eee5d5','M29 90L78 98L59 112L12 103Z',0)+
p('#d2b48b','M84 53L115 42V88L84 105Z')+
p(cream,'M14 45L49 20L85 55V105L14 92Z')+
p('#bf583b','M49 19L81 12L121 44L87 59Z')+
p('#893e33','M87 59L121 44L120 49L87 64Z')+
p('#fffaf0','M8 46L49 19L88 58V65L49 27L8 53Z')+
l('#ed8860','M61 20L92 50M75 17L105 45',1.8)+
group('matrix(1 .18 0 1 14 44)',
box(8,6,55,43,white)+box(11,9,49,39,'#5e4b46')+
p('#ab7b56','M12 16H59V37L12 41Z',0)+
box(11,9,49,8,'#d3dcdf',1.6)+l('#8494a6','M12 13H59',1.1)+
l('#ffe790','M30 20H44',2.8)+
box(22,35,33,12,'#be5036')+box(20,33,37,4,'#ffc065')+
box(28,23,17,10,ink,1.3)+box(30,24.5,13,7,glass,0)+l(white,'M32 29L36 26',1.3)+
l('#ffbd80','M41 40H50M41 44H50',1.5)+
box(48,27,5,6,'#a9e2ca',1.3)+
box(6,35,15,12,'#e8a759',1.6)+box(15,42,17,10,'#ffca78',1.6)+
l(cream,'M13 36V40M24 43V47',2.6))+
group('matrix(1 -.42 0 1 92 65)',box(0,0,16,15,glass)+l(white,'M2 6H14')+l(ink,'M8 1V14'))+
p('#536e92','M43 40L49 36L55 42L55 46L43 44Z',1.7)+
bush(5,97,.76)+group('translate(97 98) skewY(-25)',bush(0,0,1.22))+
l(ink,'M6 103L81 117L123 96',2.3);
const wing=(x,y,k)=>group(`translate(${x} ${y}) scale(${k} 1)`,
p('#2870a1','M0 0Q-2 19 43 14V42Q-1 49 0 28Z')+
p('#79d7ed','M3 7Q10 17 40 14V40Q14 45 3 34Z',0)+
p('#c4f5ff','M15 13L25 15L13 38L7 34Z',0)+
l('#264562','M10 11V36M22 14V41M34 15V42',1.8)+
p('#ebf3fc','M0 16Q7 30 43 24V29Q5 35 0 21Z',1.8)+
p('#f4f8fd','M0 29Q5 43 43 38V43Q-2 49 0 29Z',2)+
p('#c6d8ed','M-1 0V6Q5 21 45 16V10Z')+
p(white,'M45 -8Q7 -12 -1 0Q2 14 45 11Z')+
p('#68be80','M38 -3Q19 -5 10 1Q13 6 38 6Z',1.6));
const campus=
p(lawn,'M5 89L51 63L123 81V94L76 119L5 102Z')+
p('#d5e3ea','M30 83L94 89L86 101L104 104L93 109L72 104L62 115L48 112L58 101L24 96Z',0)+
p('#2881ae','M42 21L77 12L94 19V81L76 92L42 85Z')+
p('#69c9eb','M43 23L76 30V90L43 84Z')+
p('#b5f1ff','M45 27L61 30L45 64ZM54 70L71 31L75 32L60 70Z',0)+
l('#275579','M53 26V78M65 28V84M84 25V81',1.7)+
[34,47,60,73].map(y=>p('#ecf8ff',`M42 ${y}l34 6 18 -10v5l-18 10 -34 -6Z`,1.8)).join('')+
p('#d0dfef','M40 19L76 25L96 16V23L76 33L40 26Z')+
p(white,'M40 19L63 9L96 16L76 26Z')+
p('#3b82b1','M52 18L64 13L84 17L74 22Z',1.5)+
l('#bceffe','M61 16L74 19',1.3)+
p('#4b6790','M48 67L78 72V93L49 88Z')+
p(glass,'M54 75L72 78V92L54 89Z')+l(ink,'M63 78V90')+
wing(8,53,1)+wing(120,48,-1)+
p('#f4f7ff','M48 72L57 66L81 70L74 77Z')+
tree(13,94,.82)+tree(113,95,.97)+bush(17,101,.88)+bush(81,106,.78)+
p(ink,'M5 101L76 118L123 93V95L76 120L5 103Z',0);

// The front facade slopes down to the right, the side recedes to the right.
const front = (x,y,art) => group(`matrix(1 .18 0 1 ${x} ${y})`,art);
const side = (x,y,art) => group(`matrix(1 -.42 0 1 ${x} ${y})`,art);
const row = (xs,draw) => xs.map(draw).join('');
const dot = (x,y,r,c,w=2.3) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke-width="${w}"/>`;
const navy='#345171', ocean='#3288b9', red='#ec5941', gold='#ffb938';
const lot = p(lawn,'M5 89L45 73L123 86V98L80 118L5 104Z') +
    p('#e4e6dc','M43 93L75 99L57 113L27 107Z',0);
const entry = box(0,0,20,26,navy) + box(3,3,14,23,glass,1.5) +
    l(white,'M5 13L12 5M13 17L15 15') + l(ink,'M10 4V26');
const pane = box(0,0,14,19,glass) + l(white,'M3 7L7 3') + l(ink,'M7 1V18M1 10H13',1.4);
const incubator = lot +
    side(82,37,box(0,0,30,69,'#994b3c') + row([10,39],y=>group(`translate(8 ${y})`,pane))) +
    front(15,25,box(0,0,67,69,'#d97855') +
        row([6,26,46],x=>group(`translate(${x} 9)`,pane+box(-1,19,16,3,cream,1.6))) +
        row([6,47],x=>group(`translate(${x} 44)`,pane)) +
        l('#f8a67d','M3 35H12M13 39H20M56 34H63M3 6H9M57 6H64',2) +
        group('translate(23 43)',entry) + p('#3f987e','M22 34H48L44 44H16Z') +
        box(16,43,28,4,'#6cd2ae',1.5)) +
    p('#efd5ae','M12 22L43 10L115 22L82 35Z')+
    p(roof,'M26 22L44 15L100 23L82 30Z',1.5)+
    p(cream,'M12 22L82 35L115 22V28L82 42L12 29Z')+
    l(ink,'M82 35V42')+tree(115,94,1.12)+bush(6,99,1.15)+bush(81,106,.8);

const officeBlock = (x,y,w,h) => group(`translate(${x} ${y})`,
    front(0,0,box(0,0,w,h,cream) +
        row([7,28],top=>group(`translate(4 ${top})`,
            box(0,0,w-8,14,glass) + l(white,'M4 9L10 3M11 10L16 5') +
            row([.25,.5,.75],f=>l(navy,`M${(w-8)*f} 1v12`))))) +
    side(w,w*.18,box(0,0,23,h,'#c4b99f')+box(4,7,15,14,ocean)+box(4,28,15,14,ocean)) +
    p(roof,`M-3 0L19 -12L${w+4} ${w*.18-15}L${w+25} ${w*.18-10}L${w} ${w*.18+3}Z`) +
    l('#a7c3e2',`M16 -5L${w-2} ${w*.18-6}`));
const officePark = lot + officeBlock(55,28,40,55) + officeBlock(10,44,49,51) +
    front(56,66,box(0,0,29,37,navy)+group('translate(5 11)',entry))+
    p(white,'M53 65L73 55L99 61L86 72Z') + p('#97a9bd','M53 65L86 72L99 61V66L86 77L53 70Z') +
    tree(105,96,1.12)+tree(116,94,.8)+bush(7,100,1.08)+bush(32,105,.83);

const skyscraper = p('#b8c9d7','M9 98L53 82L119 94L75 118Z') +
    l('#bbd2e7','M65 6V22')+box(58,13,14,10,'#7189a8')+
    p('#dbe7ef','M33 24L62 17L99 23L74 32Z') +
    side(74,32,box(0,0,25,74,'#326691')+
        row([8,20,32,44,56,68],y=>l(ink,`M1 ${y}h23`,1.6)) + l('#9ad4f5','M11 2V67',3))+
    front(33,24,box(0,0,41,75,glass) +
        p('#bfefff','M2 8H22L2 43ZM14 52L39 9V24L23 52Z',0) +
        row([8,20,32,44,56,68],y=>l(navy,`M1 ${y}h39`,2.3)) +
        l(white,'M5 3V68M35 3V68',3)+l(navy,'M20 1V67'))+
    p(white,'M33 24L74 32L99 23V30L74 39L33 31Z')+
    p('#d3e2ee','M24 78L76 88L105 77V96L76 109L24 99Z') +
    front(28,83,box(0,0,42,13,ocean)+group('translate(14 -2) scale(.76)',entry))+
    side(79,91,box(0,0,22,13,navy)+l(glass,'M7 1V12M15 1V12'))+
    tree(17,100,.98)+bush(87,106,.92);

// Industry artwork is independent of headquarters tier.
const cloud = row([61,82],y=>group(`translate(0 ${y})`,
    p('#b5cae4','M18 3L40 -7L109 1L89 14Z')+
    p(roof,'M89 14L109 1V19L89 32Z')+
    front(18,3,box(0,0,71,19,navy)+dot(10,10,3,'#66f3ad',1)+dot(20,10,3,gold,1)+
        l('#bfdcf4','M38 7H61M38 12H61'))))+
    p('#8ccfff','M30 74C3 73 5 38 28 36C32 7 76 0 86 30C111 21 131 65 99 74Z')+
    p('#e3f7ff','M16 57Q16 39 33 40C36 14 73 9 83 34Q55 16 40 48Q23 44 16 57',0)+
    l(navy,'M46 41L34 51L46 60M81 41L93 51L81 60M69 35L59 65',5);
const ecommerce = p('#48ac96','M14 36L65 27L77 93L6 103Z')+
    p('#247d74','M65 27L80 35L88 99L77 93Z')+
    l(ink,'M26 49V27C26 8 53 6 53 25V44',5)+l('#f6d283','M26 49V27C26 8 53 6 53 25V44',2.5)+
    p('#f9b860','M40 56L87 67V117L40 104Z')+
    p('#c77c38','M87 67L119 51V99L87 117Z')+
    p('#ffd888','M40 56L73 41L119 51L87 67Z')+
    p(cream,'M57 60L89 45L101 47L70 63V77L57 74Z',1.4)+
    front(47,83,box(0,0,24,14,white,1.4)+l(ink,'M5 4V10M9 4V10M15 4V10M19 4V10',1.6));
const ev = box(77,18,35,69,'#43c597',3)+box(82,24,25,19,navy)+
    p('#fff87c','M96 26L87 35H94L91 41L102 32H95Z',0)+
    l(ink,'M111 34Q121 34 121 47V83Q121 98 110 91',6)+l('#b4c3ce','M111 34Q121 34 121 47V83Q121 98 110 91',2)+
    p('#3b9be9','M7 79L27 70L40 49Q58 41 82 49L105 70L114 78V95L92 105L9 96Z')+
    p('#254969','M31 70L44 51Q57 47 72 52L80 72Z')+
    p(glass,'M78 52L102 71H86Z',1.7)+l(glass,'M46 65L53 55M56 65L62 56',2.5)+
    p('#2164a6','M7 80L74 86L92 82L92 105L9 96Z')+
    l('#95dcff','M18 78L72 83L85 79',2)+l(white,'M11 85L24 87M57 90L70 90',4)+l(ink,'M33 91L48 93',3)+
    row([29,90],x=>group(`translate(${x} ${x===29?98:100})`,dot(0,0,12,'#354051')+dot(0,0,6,'#b2c6d9')));
const biotech = p('#e2f6fa','M40 19H69V52L96 96Q102 110 85 111H20Q3 111 12 94L40 52Z')+
    p('#32cbb3','M33 73Q46 66 61 73L73 71L91 99Q93 105 84 105H21Q14 105 19 97Z',1.7)+
    box(34,12,41,11,glass)+l(roof,'M41 60H50M46 48H53M46 36H56')+
    dot(45,89,6,'#bcffdc',1.5)+dot(58,80,3,white,1)+dot(32,96,3,white,1)+
    group('rotate(33 94 76)',p(white,'M78 52A16 16 0 0 1 110 52V95A16 16 0 0 1 78 95Z')+
        p(red,'M78 75H110V95A16 16 0 0 1 78 95Z')+l('#ffc1a1','M85 81V96',3)+l(glass,'M85 53V66',3));
const dining = p('#ffdf97','M13 57H111V105H13Z')+
    box(21,65,48,31,navy)+box(77,64,25,41,'#bd4630')+box(81,68,17,23,glass)+
    p(red,'M7 46L19 25H104L117 46V54Q110 65 101 55Q93 65 85 55Q77 65 69 55Q61 65 53 55Q45 65 37 55Q29 65 21 55Q13 65 7 54Z')+
    row([21,53,85],x=>p(white,`M${x} 46L${x*.78+14} 26h12L${x+16} 46V55q-8 10 -16 0Z`,1.3))+
    l(ink,'M8 46H116')+box(6,103,112,8,'#b8bfcd')+
    p(gold,'M27 80C28 64 61 64 63 80Z')+box(27,81,36,6,'#834125',1.4)+l(lawn,'M28 81H62',2.4)+box(28,87,34,5,gold,1.3)+
    dot(62,23,15,red)+l(white,'M55 16V23H61V16M58 17V31M68 16V31',2.2);
const development =
    box(81,24,12,80,gold)+l(ink,'M82 34L92 44L82 54L92 64L82 74L92 84L82 94')+
    p(gold,'M9 33L79 18L88 6L95 20L119 26V33Z')+
    l('#ffd884','M11 32L87 7L117 26M24 34V49',1.8)+box(7,47,33,13,'#bac9d4')+
    box(73,28,22,16,gold)+box(76,31,12,9,glass,1.5)+
    front(17,69,box(0,0,46,37,cream)+row([7,24],y=>box(6,y,33,8,ocean)))+
    p(roof,'M17 69L40 59L86 67L63 77Z')+side(63,77,box(0,0,23,37,'#a8b6c4'))+
    front(74,83,box(0,0,40,28,'#85d2fe')+l(white,'M6 7H32V21H6ZM20 8V21M20 15H32'))+
    p(white,'M111 84Q115 78 120 85V111Q117 116 111 113Z');

const designs = {
    garage, incubator, office_park: officePark, skyscraper, global_campus: campus,
    tech_saas: cloud, ecommerce, auto_tech: ev, biotech, fast_food: dining, real_estate_dev: development
};

export function businessIcon(id) {
    if (!Object.hasOwn(designs, id)) return '<i class="fas fa-building" aria-hidden="true"></i>';
    return `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 128 128"
        class="shrink-0" aria-hidden="true" data-business-icon="${id}" stroke="#262626"
        stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">${designs[id]}</svg>`;
}
