const automatic = `
  <g transform="rotate(22 64 64)">
    <g>
      <rect x="44" y="7" width="40" height="114" rx="5" fill="#87452E"/>
      <rect x="48" y="8" width="30" height="111" rx="3" fill="#B9683C" stroke="none"/>
      <path d="M50 12V27M78 12V27M50 101V116M78 101V116" fill="none" stroke="#F6C68D" stroke-width="1.8" stroke-dasharray="3 4"/>
    </g>
    <g>
      <path fill="#DB993A" d="M34 44L40 20H47L50 37H78L81 20H88L94 44V84L88 108H81L78 91H50L47 108H40L34 84Z"/>
      <rect x="101" y="57" width="10" height="15" rx="3" fill="#FFD375"/>
      <path d="M106 61H110M106 67H110" stroke-width="1.5"/>
      <circle cx="64" cy="66" r="40" fill="#B6722F"/>
      <circle cx="62.5" cy="62.5" r="40" fill="#FFD475"/>
      <path d="M27 59A36 36 0 0 1 64 27" fill="none" stroke="#FFF4BF" stroke-width="3"/>
      <circle cx="62.5" cy="62.5" r="33" fill="#114052"/>
    </g>
    <g transform="translate(62.5 62.5)">
      <path fill="#1C6471" stroke="none" d="M-31 6A31.6 31.6 0 0 1 23-22Z"/>
      <g fill="none" stroke="#FFE29A" stroke-width="3">
        <path d="M0-27V-22M0 22V27M-27 0H-22M22 0H27" stroke-width="4"/>
        <path d="M-13.5-23.4L-12-20.8M13.5-23.4L12-20.8M-13.5 23.4L-12 20.8M13.5 23.4L12 20.8"/>
        <path d="M-23.4-13.5L-20.8-12M23.4-13.5L20.8-12M-23.4 13.5L-20.8 12M23.4 13.5L20.8 12"/>
      </g>
      <path d="M-13-8L0 0 13-15" fill="none" stroke="#FFF9E4" stroke-width="4"/>
      <path d="M-2-4L9 18" stroke="#F69462" stroke-width="1.8"/>
      <circle r="3.8" fill="#FFD475" stroke-width="1.7"/>
    </g>
  </g>
`;
const steel = '#D1DEEB', gold = '#FFD475', rose = '#FFAD86';
const ink = '#262626', black = '#24303E', ivory = '#FFF6DE', blue = '#255C97';
const repeat = (n, fn) => Array.from({length:n},(_,i)=>fn(i)).join('');
const rect = (x,y,w,h,r,c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
const circle = (x,y,r,c,w=2.3) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke-width="${w}"/>`;

function strap(color) {
    return rect(44,7,40,114,5,color) + (color===steel
        ? rect(55,7,18,114,2,'#90A4BA') + repeat(4,i=>`<path d="M44 ${[15,24,104,113][i]}h40" stroke-width="2"/>`)
        : '<path d="M50 11V24M50 104V117M78 11V24M78 104V117" stroke="white" opacity=".48" stroke-width="2" stroke-dasharray="3 3"/>');
}

function watch({band=steel,metal=steel,dial=black,shape='round',bezel=metal,details='',marks=ivory,hands=marks}) {
    const frame = (r,fill) => {
        if (shape==='octagon') {
            const a=r*.42;
            return `<path fill="${fill}" d="M-${a} -${r}H${a}L${r} -${a}V${a}L${a} ${r}H-${a}L-${r} ${a}V-${a}Z"/>`;
        }
        if (shape==='barrel') return `<path fill="${fill}" d="M-${r*.7} -${r}Q-${r*1.1} 0 -${r*.7} ${r}Q0 ${r*1.18} ${r*.7} ${r}Q${r*1.1} 0 ${r*.7} -${r}Q0 -${r*1.18} -${r*.7} -${r}Z"/>`;
        if (shape==='square' || shape==='tank') {
            const w=shape==='tank'?r*.73:r*.94;
            return rect(-w,-r,w*2,r*2,shape==='tank'?4:10,fill);
        }
        return circle(0,0,r,fill);
    };
    const slim=shape==='tank'||shape==='barrel';
    const face=shape==='octagon'?circle(0,0,30,dial):frame(31,dial);
    const ticks=repeat(12,i=>`<g transform="rotate(${i*30})">${details==='diver'
        ? circle(0,-25,i%3?2.2:3,marks,0)
        : `<path d="M0-27V${i%3?-24:-21}" stroke="${marks}" stroke-width="${i%3?2.4:3.8}"/>`}</g>`);
    const screws=repeat(8,i=>`<g transform="rotate(${i*45+22.5})">${circle(0,-37,1.65,ink,0)}</g>`);
    const subdials = [[-15,2],[15,2],[0,15]].map(([x,y])=>
        `<g transform="translate(${x} ${y})" stroke="${marks}">${circle(0,0,6.6,details==='panda'?black:dial,1.5)}<path d="M0 0V-4" stroke="${details==='panda'?ivory:marks}" stroke-width="1.7"/></g>`).join('');
    const functions = {
        moon: circle(0,12,8,'#152E58',1)+circle(-1,12,5,gold,0)+circle(2,10,4.7,'#152E58',0),
        chrono:subdials, panda:subdials,
        diver:'<path d="M-5-37H5L0-32Z" fill="white" stroke="none"/>',
        calendar:subdials+rect(-9,-20,18,6,1,ivory),
        skeleton:'<path d="M-18-23L18 24M18-23L-18 24" stroke="#90A6BD" stroke-width="6"/>'+circle(0,14,10,gold)+circle(0,14,5,ink),
        oak:screws, santos:repeat(4,i=>`<g transform="rotate(${i*90})">${circle(25,28,2,ink,0)}</g>`)
    };
    return `<g transform="rotate(22 64 64)">${strap(band)}
        <g transform="translate(63 63)">
        ${rect(shape==='tank'?26:35,-6,10,13,3,metal)}
        ${['panda','chrono'].includes(details)?rect(32,-26,10,9,2,metal)+rect(32,17,10,9,2,metal):''}
        <g transform="translate(2 3)">${frame(40,'#7A7880')}</g>
        ${frame(40,bezel)}${face}
        <g transform="scale(${slim ? .68 : 1} 1)">${ticks}</g>
        ${functions[details]||''}
        <path d="M-12-8L0 0 12-15" fill="none" stroke="${hands}" stroke-width="4"/>
        <path d="M-2-4L9 18" stroke="#F48054" stroke-width="1.8"/>
        ${circle(0,0,3.5,metal,1.5)}
        </g></g>`;
}

const digital = () => `<g transform="rotate(22 64 64)">${strap('#48596A')}
    ${rect(25,30,81,72,12,black)}${rect(22,26,81,72,12,'#677C93')}
    ${rect(28,32,69,60,9,ink)}${rect(33,43,59,39,4,'#BFE3CB')}
    <path stroke="#FFAA48" d="M48 37H76"/>
    <path d="M39 55h3v16M49 55h9v16h-9ZM64 59v1M64 66v1M70 55h2v16M78 55h9v8h-9v8h9" fill="none" stroke-width="3"/>
</g>`;

export const watches = {
    watch_1: () => watch({dial:'#BCD4E6',marks:black}),
    watch_2: () => automatic,
    watch_3: () => watch({bezel:'#206D56',details:'diver'}),
    watch_4: () => watch({band:'#6F382B',metal:gold,dial:ivory,marks:'#714a34',details:'calendar'}),
    watch_5: () => watch({band:'#E85134',shape:'barrel',details:'skeleton'}),
    watch_6: digital,
    watch_7: () => watch({band:'#778252',metal:'#7D8B80',marks:'#F5D99F'}),
    watch_8: () => watch({band:'#913A50',metal:rose,dial:ivory,marks:'#99472F'}),
    watch_9: () => watch({band:'#26436C',bezel:blue,dial:'#142F58',details:'diver'}),
    watch_10: () => watch({bezel:'#4C5158',details:'chrono'}),
    watch_11: () => watch({shape:'square',bezel:gold,dial:ivory,marks:ink,hands:blue,details:'santos'}),
    watch_12: () => watch({dial:ivory,bezel:'#3C4249',marks:ink,details:'panda'}),
    watch_13: () => watch({shape:'octagon',dial:blue,details:'oak'}),
    watch_14: () => watch({band:'#253965',metal:gold,dial:'#214174',marks:gold,details:'moon'}),
    watch_15: () => watch({band:black,metal:gold,dial:ivory,shape:'tank',marks:ink,hands:blue})
};
