import { JEWELRY_FOR_SALE } from '../core/jewelryCatalog.js';
import { rings } from './jewelryRings.js';
import { watches } from './jewelryWatches.js';

const gold = '#FFCB54', silver = '#D0E0F3', rose = '#F69C83';
const ruby = ['#F43C59','#961A41','#FFABB5'];
const emerald = ['#25C997','#106756','#A0FFDA'];
const sapphire = ['#347CFF','#193C92','#A3DDFF'];
const diamond = ['#CCEEFF','#79A7D3','#FFFFFF'];
const yellow = ['#FFC639','#B66A23','#FFF4AD'];
const repeat = (n, fn) => Array.from({length:n},(_,i)=>fn(i)).join('');
const group = (transform, content) => `<g transform="${transform}">${content}</g>`;
const at = (x,y,content) => group(`translate(${x} ${y})`,content);
const path = (d,c,w=2.4) => `<path d="${d}" fill="${c}" stroke-width="${w}"/>`;
const line = (d,c,w) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
const wire = (d,c,w) => line(d,'#262626',w+4)+line(d,c,w);
const oval = (x,y,rx,ry,c,w=2) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}" stroke-width="${w}"/>`;

function pearl(x,y,r,c='#FFF5DE') {
    return oval(x,y,r,r,c) + oval(x-r*.32,y-r*.35,r*.27,r*.22,'white',0) +
        path(`M${x-r*.7} ${y+r*.36}q${r} ${r*.47} ${r*1.48} ${-r*.72}q${-r*.2} ${r*1.9} ${-r*1.48} ${r*.72}Z`,'#9FAFCA',0);
}

function stone(x,y,r,[main,shade,glint],drop=false) {
    const d = drop ? 'M0-15Q12-3 10 3Q9 11 0 11Q-9 11-10 3Q-12-3 0-15Z' : 'M-5-10H5L10-5V5L5 10H-5L-10 5V-5Z';
    return group(`translate(${x} ${y}) scale(${r/10})`,
        path(d,main,Math.min(2.7,22/r)) +
        path('M-9 2L0 5 9 1 5 8 0 10-5 8Z',shade,0) +
        path(drop ? 'M0-12L-5-2 0-5 5-2Z' : 'M-9-4L-4-9H4L8-5 1-6Z',glint,0) +
        path('M-5-3L-3-5H3L5-2 3 4H-3Z',main,1) +
        path('M-4-7L-3-4 0-3-3-2-4 1-5-2-8-3-5-4Z','white',0));
}

const loop = (x,y,c) => oval(x,y,6,8,c)+oval(x,y,2.4,4,'#4B5362',1);
const link = c => oval(0,0,9,6,c) + oval(0,0,4,2,'#544332',1.2);
const collar = 'M64 16C-14 16 19 95 64 95S142 16 64 16Z';

function necklace(metal,pendant) {
    return wire('M64 15C1 15 6 43 64 82C122 43 127 15 64 15Z',metal,4) +
        line('M25 26Q37 17 70 16','white',1.4) + loop(64,81,metal) + pendant;
}

// Position stones on the chain with larger settings toward the viewer.
function chain(rx,ry,cy,n,draw) {
    return repeat(n,i=>{
        const angle=i*2*Math.PI/n;
        const depth=Math.cos(angle);
        const x=64+rx*Math.sin(angle),y=cy-ry*depth;
        const rotation=Math.atan2(ry*Math.sin(angle),rx*depth)*180/Math.PI;
        return group(`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${rotation.toFixed(1)})`,draw(i,depth));
    });
}

const necklaces = {
    acc_2: () => group('rotate(-14 64 64)',wire(collar,gold,6)+chain(48,39,56,24,()=>link(gold))),
    acc_5: () => wire(collar,gold,6)+chain(47,39,56,24,()=>stone(0,0,6,diamond))+stone(64,97,19,yellow,true),
    necklace_3: () => necklace(silver,path('M64 117C20 91 52 72 64 90C76 72 108 91 64 117Z',silver)+line('M49 96Q46 86 56 88','white',3)),
    necklace_4: () => chain(47,44,62,22,(_,depth)=>pearl(0,0,7.3-1.6*depth))+loop(64,18,gold),
    necklace_5: () => necklace(silver,stone(64,100,17,diamond)),
    necklace_6: () => necklace(gold,stone(64,101,16,emerald,true)),
    necklace_7: () => chain(48,42,62,24,(_,depth)=>stone(0,0,6.9-depth,diamond)),
    necklace_8: () => wire(collar,gold,5)+chain(47,39,56,22,(i,depth)=>stone(0,0,i%2?7-2*depth:5,i%2?ruby:diamond))+stone(64,102,14,ruby,true)
};

const pair = piece => group('rotate(12 64 64)',at(37,60,piece)+at(91,68,piece));
const earrings = {
    acc_1: () => pair(loop(0,-25,gold)+wire('M0-19V7',gold,4)+pearl(0,14,18)),
    earrings_2: () => pair(wire('M0 0L10-22',silver,4)+oval(10,-22,8,4,silver)+pearl(0,6,17,silver)),
    earrings_3: () => pair(wire("M-17 3a17 31 0 1 0 34 0a17 31 0 1 0-34 0Z",gold,8)+loop(0,-32,gold)),
    earrings_4: () => pair(wire('M0 0L9-22',silver,4)+stone(0,5,19,diamond)),
    earrings_5: () => pair(stone(0,-24,10,diamond)+loop(0,-9,silver)+stone(0,20,17,sapphire,true)),
    earrings_6: () => pair(stone(0,-32,8,emerald)+wire('M0-24V32M-16 12V-2L0-15 16-2V12',gold,3) +
        stone(-16,15,7,emerald,true)+stone(16,15,7,emerald,true)+stone(0,30,10,emerald,true)+stone(0,-4,8,diamond))
};

const wrist = 'M16 64a48 30 0 1 0 96 0a48 30 0 1 0-96 0Z';
const tilted = art => group('rotate(-27 64 64)',art);
const bracelets = {
    acc_3: () => tilted(wire(wrist,silver,8)+chain(48,30,64,20,()=>stone(0,0,6,diamond))),
    bracelet_2: () => tilted(wire(wrist,'#995235',13)+chain(48,30,64,28,()=>line('M-4 5L3-5','#5F3025',3))+
        path('M50 83H77V104H50Z',silver)+line('M63 84V102','#526680',2)),
    bracelet_3: () => tilted(wire(wrist,gold,12)+line('M22 54Q40 30 79 36M60 92Q93 94 108 73','#FFF1AE',3)),
    bracelet_4: () => tilted(chain(48,30,64,20,()=>link(gold))),
    bracelet_5: () => tilted(wire('M46 92C-7 77 11 34 64 34S135 77 82 92',rose,17)+
        line('M19 64C22 35 72 30 93 44','#FFDCC3',3)+stone(45,92,10,diamond)+stone(83,92,10,diamond)),
    bracelet_6: () => tilted(wire(wrist,gold,7)+chain(48,30,64,16,(i,d)=>stone(0,0,i%2?6:9-d,i%2?diamond:emerald)))
};

function tiara(metal,gem) {
    const peaks = gem === ruby ? 'M15 83L10 53 32 69 34 35 50 58 64 17 78 58 94 35 96 69 118 53 113 83'
        : 'M15 83Q6 35 32 64Q27 26 49 49Q64 4 79 49Q101 26 96 64Q122 35 113 83';
    return group('rotate(-8 64 64)',oval(64,84,50,17,metal)+oval(64,84,43,11,'#745539')+
        path(peaks+'Q64 108 15 83Z',metal) +
        path('M13 80Q64 103 115 80V90Q64 117 13 90Z',metal) +
        repeat(5,i=>{
            const n=Math.abs(i-2),x=64+21*(i-2),y=57+n*8;
            return (gem?stone(x,y,13-n*3,gem,i===2):pearl(x,y,12-n*2))+
                stone(x,98-n*n*2,4,diamond);
        }));
}

const designs = {
    ...rings, ...watches, ...necklaces, ...earrings, ...bracelets,
    acc_4: () => tiara(silver,sapphire),
    tiara_2: () => tiara(silver,null),
    tiara_3: () => tiara(gold,ruby)
};

const byName = new Map(JEWELRY_FOR_SALE.map(item => [item.name,item.id]));
const fallback = new Map(Object.entries({ring:'ring_5', watch:'watch_1', necklace:'acc_2', earrings:'acc_1', bracelet:'acc_3', tiara:'acc_4'}));
const artwork = new Map();

export function jewelryIcon(item) {
    // Only trusted catalog keys select artwork, including for imported legacy saves.
    const key = item.catalogId ?? item.id;
    const id = typeof key === 'string' && Object.hasOwn(designs,key)
        ? key : byName.get(item.name) ?? fallback.get(item.type) ?? 'ring_5';
    if (!artwork.has(id)) {
        artwork.set(id, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="94%" height="94%"
            aria-hidden="true" data-jewelry="${id}" stroke="#262626" stroke-width="2.4"
            stroke-linecap="round" stroke-linejoin="round">${designs[id]()}</svg>`);
    }
    return artwork.get(id);
}
