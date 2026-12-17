import { clubIcon } from './clubIcons.js';

// All geometry uses a 128-unit square. Keep shared glass, trim and ink
// consistent with the original suburban house at small display sizes.
const cream = '#FFF2D6';
const trim = '#FFFCF1';
const slate = '#536F94';
const glass = '#88CBE6';
const deep = '#52799A';
const tile = '#CE6046';
const wood = '#BF7849';
const lawn = '#7DBE70';
const sand = '#F6D490';
const water = '#55C6CE';
const path = (d, fill, width = 2.3) =>
    `<path d="${d}" fill="${fill}" ${width ? `stroke-width="${width}"` : 'stroke="none"'}/>`;
const group = (transform, content) => `<g transform="${transform}">${content}</g>`;
const repeat = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('');
const shrub = (x,y) => group(`translate(${x} ${y})`,
    path('M0 0Q-5-10 4-10Q10-23 16-10Q25-12 24 4Z','#469F68') +
    path('M6 1Q7-8 13-5Q22-10 24 4Z','#93CD60',1.8));
const pine = (x,y,s=1) => group(`translate(${x} ${y}) scale(${s})`,
    path('M-2 0V-13H3V0Z',wood) +
    path('M0-48L-11-26H-6L-15-9H15L7-26H11Z','#318663') +
    path('M0-44L-9-27H0V-10H12L5-27H0Z','#69B676',0));
const palm = (x,y,s=1) => group(`translate(${x} ${y}) scale(${s})`,
    path('M0 0Q4-26-3-49L1-50Q10-28 6 1Z',wood) +
    path('M0-49Q-14-66-22-45Q-13-51-6-47Q-21-44-14-29Q-8-43 0-45Q12-42 15-32Q20-46 6-49Q16-53 23-47Q19-64 4-53Q3-68-10-65Z','#49A868'));
const ground = (fill=lawn) => path('M5 99L49 80 123 94 122 104 79 119 7 106Z',fill);
const waves = path('M7 101L71 112 119 96 122 104 78 121 7 109Z', water) +
    '<path d="M25 107L48 111M85 114L105 107" fill="none" stroke="#fff" stroke-width="1.6"/>';
const pool = path('M18 100L37 96 77 104 60 112Z',water,2) +
    path('M28 100L38 98 59 103 39 101Z',trim,0);

// Draw the front and side in local coordinates so windows follow the facade.
function block(x,y,w,h,depth,front,side,roof,face,flank='') {
    const rise = depth*.32;
    const drop = w*.16;
    return group(`translate(${x} ${y})`,
        group('matrix(1 .16 0 1 0 0)',path(`M0 0H${w}V${h}H0Z`,front)+face) +
        group(`matrix(1 -.32 0 1 ${w} ${drop})`,path(`M0 0H${depth}V${h}H0Z`,side)+flank) +
        path(`M0 0L${depth} ${-rise}l${w} ${drop} -${depth} ${rise}Z`,roof));
}
function windows(x,y,cols,rows,w,h,gap,dy,color=glass,arched=false) {
    return repeat(rows,r=>repeat(cols,c=>group(`translate(${x+c*(w+gap)} ${y+r*dy})`,
        path(arched ? `M0 ${h}V5Q${w/2}-4 ${w} 5V${h}Z` : `M0 0H${w}V${h}H0Z`,color,1.9) +
        (w>=10 && !arched ? path(`M1 2H${w-2}L1 ${h-2}Z`,'#CBECF7',0) : ''))));
}
const door = (x,y,fill=tile) => group(`translate(${x} ${y})`,
    path('M0 0H13V22H0Z',fill) + path('M3 4H10V10H3Z',cream,0) +
    '<circle cx="10" cy="15" r="1.3" fill="#FFE099" stroke="none"/>');
const bands = (w,n,dy,y,fill=trim) => repeat(n,i=>
    path(`M-2 ${y+i*dy}h${w+4}v4h-${w+4}Z`,fill,1.7));

const house = `
  <g>
    <path fill="#7DBE70" d="M7 96L57 76 121 91 119 101 75 117 9 103Q4 102 7 96Z"/>
    <path fill="#ECE7D9" stroke="none" d="M45 98L57 100 39 108 27 106ZM69 103L97 109 81 114 56 110Z"/>
  </g>
  <g>
    <path fill="#CDBB9A" d="M65 46L112 34V87L65 104Z"/>
    <path fill="#FFF2D6" d="M14 41L39 20 66 50V104L14 94Z"/>
    <path fill="#AC9877" stroke="none" d="M67 50L111 37V43L67 56Z"/>
  </g>
  <g>
    <path fill="#536F94" d="M38 17L84 9 117 38 70 51Z"/>
    <path fill="#394F70" d="M70 51L117 38 116 42 70 55Z"/>
    <path fill="#FFFCF1" d="M8 42L38 17 70 51V56L38 24 9 48Z"/>
    <g transform="translate(-7 4)">
    <path fill="#C46A52" d="M88 26V13L99 15V30Z"/>
    <path fill="#8E4B40" d="M99 15L105 13V27L99 30Z"/>
    <path fill="#FFFCF1" d="M86 10L94 8 107 10V14L99 16 86 14Z"/>
    </g>
  </g>
  <g>
    <g transform="matrix(1 .16 0 1 22 43)">
      <path fill="#82C5EA" d="M0 0H11V14H0ZM21 0H32V14H21Z"/>
      <path stroke="#FFFEF5" stroke-width="2" d="M2 6H9M23 6H30M-1 16H12M20 16H33"/>
    </g>
    <circle cx="38" cy="35" r="3" fill="#82C5EA" stroke-width="1.9"/>
  </g>
  <g>
    <path fill="#E7D2AD" stroke="none" d="M15 67L65 76V85L15 76Z"/>
    <path fill="#8EC9E9" d="M22 73L37 76V89L22 86Z"/>
    <path stroke="#FFFDF4" stroke-width="1.8" d="M29 76V86"/>
    <path fill="#CE5447" d="M43 76L56 78V101L43 98Z"/>
    <path fill="#FFEAC4" stroke="none" d="M46 80L53 81V86L46 85Z"/>
    <circle cx="52.5" cy="92" r="1.25" fill="#FFDF93" stroke="none"/>
    <path fill="#FFFCF1" d="M12 66L17 67V95L12 94ZM59 74L64 75V104L59 103Z"/>
    <path fill="#536F94" d="M15 60L67 69 64 78 8 68Z"/>
    <path fill="#FFFCF1" d="M39 97L58 101V105L35 100Z"/>
  </g>
  <g>
    <path fill="#CDBB9A" d="M98 79L119 70V99L98 110Z"/>
    <path fill="#FFF2D6" d="M64 76L81 60 99 80V110L64 103Z"/>
    <path fill="#536F94" d="M81 58L103 51 123 71 103 82Z"/>
    <path fill="#FFFCF1" d="M60 75L81 58 103 82V87L81 65 60 81Z"/>
    <path fill="#EEE9DD" d="M69 81L94 86V109L69 104Z"/>
    <path fill="none" stroke="#998E7D" stroke-width="1.6" d="M71 93L92 97M71 98L92 102"/>
    <path fill="#52799A" stroke="none" d="M72 85L77 86V90L72 89ZM79 86L84 87V91L79 90ZM86 88L91 89V93L86 92Z"/>
  </g>
  <g>
    <path fill="#469F68" d="M8 97Q4 94 7 88Q9 81 14 86Q19 75 24 88Q33 89 28 101Z"/>
    <path fill="#83C866" d="M17 99Q14 91 23 92Q29 84 33 93Q42 94 37 103Z"/>
    <path fill="#469F68" d="M103 108Q99 99 107 97Q111 87 116 93Q124 89 122 100Z"/>
  </g>
`;

const apartment = ground() +
    block(18,37,55,63,36,'#F4C07D','#CB824F',slate,
        windows(7,8,3,2,10,11,6,17) + door(21,41,slate) + windows(6,44,1,1,9,11,0,0) +
        windows(40,44,1,1,9,11,0,0) + bands(55,1,0,36),
        windows(6,8,2,3,9,11,6,17,deep)) +
    block(41,22,23,10,16,cream,'#AF8865',slate,'') +
    shrub(6,100) + shrub(91,98);

const townhouse = ground() +
    block(49,35,48,65,24,'#BCCDAB','#718F84',slate,
        windows(28,9,1,2,13,12,0,18) + door(28,43),windows(7,9,1,3,10,12,0,18,deep)) +
    block(13,30,44,71,18,'#EB9A75','#B56548',slate,
        windows(6,9,2,2,12,12,8,18) + bands(44,1,0,40) +
        path('M6 48H38V71H6Z',trim) + path('M9 55H35M9 63H35','none',1.6),
        windows(4,11,1,2,9,12,0,18,deep)) +
    path('M9 29L35 14 61 36 57 40 12 33Z',slate) + shrub(93,100);

const condo = ground() +
    block(42,22,42,79,26,slate,'#375371',cream,
        windows(6,5,2,4,12,13,5,18) + bands(42,4,18,17),
        windows(5,5,2,4,6,13,4,18,deep) + bands(26,4,18,17)) +
    block(16,45,40,59,23,cream,'#BDA887',trim,
        windows(5,6,2,2,12,12,6,17) + bands(40,2,17,17) + door(14,37,slate)) +
    shrub(5,102) + shrub(91,99);

const penthouse = ground('#A5B3C0') +
    block(28,39,49,65,32,'#406994','#28476A','#EDD096',
        windows(5,5,3,4,10,11,5,15) + bands(49,1,0,0,'#F9CB64'),
        windows(5,5,2,4,8,11,6,15,deep)) +
    block(35,22,40,16,27,'#415271','#293F56',trim,
        windows(3,2,2,1,15,11,4,0,'#FFE49E'),windows(5,2,1,1,16,11,0,0,glass)) +
    block(44,13,25,9,16,'#FAC768',wood,cream,'') +
    block(13,84,38,21,16,slate,'#35485F',cream,windows(5,4,2,1,12,16,4,0,'#FFDD89')) +
    shrub(88,101);

const villa = ground() +
    block(14,55,78,40,25,cream,'#CBB588',tile,
        windows(7,9,4,1,12,22,5,0,glass,true),windows(6,9,1,1,12,22,0,0,deep,true)) +
    path('M10 56L28 38 61 29 119 43 94 70Z',tile) +
    block(42,35,32,66,22,'#FFE1AE','#DBA669',tile,
        windows(5,9,2,1,9,17,4,0,glass,true) + bands(32,1,0,27) + door(10,44,'#7E523C'),
        windows(6,9,1,1,10,16,0,0,deep,true)) +
    path('M39 35L66 15 99 33 75 41Z',tile) +
    shrub(7,97) + shrub(92,95) + pool;

const estate = ground(sand) +
    block(17,48,77,44,24,trim,'#BFCCCE',slate,
        windows(6,5,4,2,12,15,6,19) + bands(77,1,0,19), windows(5,5,1,2,14,15,0,19,deep)) +
    block(44,27,40,23,22,trim,'#BFCCCE',slate,
        windows(4,4,2,1,14,16,4,0),windows(5,4,1,1,12,16,0,0,deep)) +
    block(55,69,42,28,24,cream,'#CCC1A4',slate, windows(4,4,2,1,15,23,4,0,glass)) +
    pool + waves + palm(22,98,.79) + shrub(88,100);

const oceanview = ground(sand) +
    block(22,32,58,69,27,trim,'#80B8BA','#3F9CA9',
        windows(6,5,3,3,12,14,5,21,'#4CB9CF') + bands(58,3,21,18),
        windows(6,5,1,3,14,14,0,21,deep) + bands(27,3,21,18)) +
    block(42,20,29,12,19,trim,'#80B8BA','#3F9CA9','') +
    waves + palm(104,98,.8) + shrub(9,100);

function pitched(wall, side, roof, face) {
    return path('M16 59L49 29 83 65V108L16 97Z',wall) +
        path('M83 65L113 53V95L83 108Z',side) +
        group('matrix(1 .16 0 1 16 57)',face) +
        group('matrix(1 -.38 0 1 87 72)',windows(1,1,2,1,9,19,4,0,deep)) +
        path('M48 24L79 16 119 55 87 69Z',roof) +
        path('M9 57L48 24 88 68 85 74 48 33 12 64Z',trim) +
        '<circle cx="48" cy="47" r="5" fill="#83C6DD"/>';
}

const cottage = ground(sand) +
    pitched('#84D9CF','#388D92',tile,
        windows(5,6,1,1,14,16,0,0) + windows(47,6,1,1,14,16,0,0) +
        door(26,16,'#F5BC46') + bands(67,1,0,36)) +
    path('M12 54L78 65 86 74 7 61Z',slate) +
    path('M11 62L15 63V97L11 96ZM76 73L80 74V108L76 107Z',trim) +
    waves + palm(103,97,.84);

const cabin = ground() + pine(103,83,1.32) +
    pitched('#DE975B','#97583A','#326C61',
        path('M0 9H66M0 18H66M0 27H66M0 36H66','none',1.4) +
        windows(7,9,2,1,12,16,3,0,'#FFE1A1') + door(43,18,'#874733')) +
    waves + path('M52 103L65 105 40 118 26 115Z',wood) +
    pine(17,101,.86);

const chalet = ground() + pine(104,93,1.25) +
    path('M17 94L48 19 87 106Z','#E8B378') +
    path('M48 14L81 8 117 88 85 106Z','#405777') +
    path('M7 97L48 12 93 106 85 111 48 31 16 101Z',trim) +
    path('M36 67L48 41 60 71Z',glass) + path('M48 44V68M40 58L55 60','none',2) +
    path('M22 72L76 81V108L22 100Z','#A06240') +
    group('matrix(1 .16 0 1 22 72)',windows(5,5,1,1,13,14,0,0,'#FFD481') +
        windows(36,5,1,1,13,14,0,0,'#FFD481') + door(21,5,slate) + bands(54,1,0,0)) +
    pine(108,102,.85) + pine(12,101,.6);

const adobe = ground(sand) +
    block(40,34,42,49,25,'#F9BA7E','#C47850','#E19663',
        windows(7,9,2,1,10,15,8,0,deep),windows(7,8,1,1,10,15,0,0,slate)) +
    block(14,63,72,37,29,'#F5AC75','#C06D49','#FBCD95',
        windows(6,10,1,1,14,15,0,0,deep) + door(29,15,'#349794') +
        windows(50,10,1,1,14,15,0,0,deep) +
        repeat(6,i=>path(`M${4+i*12} 1h5v5h-5Z`,'#775043',1.4)),
        windows(6,10,1,1,13,15,0,0,deep)) +
    path('M100 103V90Q87 91 88 75Q91 69 94 75V82L100 83V62Q104 56 108 62V77H113V69Q117 63 120 69V78Q120 85 108 85V103Z','#53AD76') +
    shrub(8,100);

const loft = ground('#BFC5C8') +
    block(81,22,11,51,10,'#BE6242','#853F37',tile,bands(11,1,0,1)) +
    block(13,42,75,56,27,'#CA714E','#944839',slate,
        windows(6,6,3,2,17,19,6,23,glass,true)+bands(75,1,0,25,cream) +
        path('M14 9V23M37 9V23M60 9V23M14 32V47M37 32V47M60 32V47','none',1.6),
        windows(6,6,1,2,14,19,0,23,deep,true)) +
    path('M12 42V26L35 40V26L61 44V29L88 47V54Z','#DE895E') + waves + shrub(7,98);

const canal = ground('#ACA79C') +
    block(49,26,46,71,18,'#E8A455','#B97848',slate,
        windows(7,6,2,3,11,15,9,21,glass,true),windows(4,6,1,3,10,15,0,21,deep)) +
    block(15,33,47,72,19,'#DC7965','#A35046',slate,
        windows(6,4,2,2,13,16,9,23,glass,true) + bands(47,2,23,20) +
        door(17,50,'#246C75'), windows(5,6,1,3,9,15,0,21,deep)) +
    path('M14 34L38 12 64 42Z','#DC7965') + '<circle cx="38" cy="28" r="4" fill="#FFE7B2"/>' +
    waves + path('M95 111V83L101 81V109ZM111 106V91L116 89V104Z',wood);

const courtyard = ground() +
    block(17,44,71,44,25,'#FFE2AE','#D79C6D',tile,
        windows(6,8,4,1,11,21,5,0,glass,true),windows(6,9,1,1,12,21,0,0,deep,true)) +
    path('M10 45L30 26 61 20 119 39 90 58Z',tile) +
    block(75,64,25,40,19,cream,'#D79C6D',tile,windows(6,8,1,1,13,19,0,0,glass,true)) +
    shrub(42,83) + pine(65,89,.84) +
    block(11,77,65,25,7,cream,'#D79C6D',tile,
        path('M23 25V12Q32-5 42 12V25Z','#40817D')) + shrub(7,98) + shrub(88,104);

const brownstone = ground('#B7C6AB') +
    block(24,24,56,73,25,'#B96A50','#824539','#513B39',
        windows(6,8,3,2,10,14,7,19,glass,true) + bands(56,1,0,1,'#E1A87A') +
        bands(56,1,0,42,'#E1A87A') + door(7,47,'#325958') + windows(28,50,1,1,20,16,0,0),
        windows(6,8,1,3,12,14,0,19,deep)) +
    path('M31 95L45 97 35 111 12 107Z','#D6C7B4') +
    path('M24 100L41 103M19 104L38 107M15 106V93L29 84V98M36 110V96L49 87V99','none',2) +
    shrub(68,105) + shrub(91,97);

const illustrations = {
    apartment, townhouse, house, condo, villa, estate, penthouse, cottage,
    oceanview, cabin, adobe, chalet, loft, canal, courtyard, brownstone
};

export function propertyIcon(type, clubId) {
    if (type === 'island') return clubIcon(clubId >= 201 && clubId <= 205 ? clubId : 'islands');
    const artwork = Object.hasOwn(illustrations, type) ? illustrations[type] : house;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="90%" height="90%"
        aria-hidden="true" stroke="#262626" stroke-width="2.3" stroke-linejoin="round" stroke-linecap="round">${artwork}</svg>`;
}
