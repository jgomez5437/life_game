// Project each band's inner wall, outer wall and settings through the same
// camera. The side stones sit on tangents to the band, not on the screen.
const deg = Math.PI / 180;
const cos = a => Math.cos(a * deg);
const sin = a => Math.sin(a * deg);
const cross = ([x,y], [u,v], [a,b]) => (u-x)*(b-y) - (v-y)*(a-x);

function silhouette(points) {
    function half(sorted) {
        const edge = [];
        for (const point of sorted) {
            while (edge.length > 1 && cross(edge.at(-2), edge.at(-1), point) <= 0) edge.pop();
            edge.push(point);
        }
        return edge.slice(0,-1);
    }
    points.sort((a,b) => a[0]-b[0]);
    return [...half(points), ...half(points.reverse())];
}

const gold = ['#C47A26','#F6AF38','#FFE893','#FFBF42','#FFE892','#FFF5CA','#FFCE56','#FFF4B2','#C37B28','#FFCA4E','#FFE794'];
const silver = ['#75879C','#BDCFDD','#E2F1FF','#B3C5D7','#EAF5FA','#FFFFFF','#DCE7EF','#FFFFFF','#758399','#BACFE0','#F4FAFF'];
const titanium = ['#454F5B','#73818B','#95A2A9','#677482','#99A9B4','#C3D0DB','#8996A3','#D3E4EC'];
const rose = ['#9F4843','#DD8263','#FDB292','#F39C7D','#FFD1B6','#FFF1DD','#FFB094','#FFE9DC','#B46557','#FFA682','#FFCCAD'];
const diamond = ['#446381','#8CBADB','#9FD4F3','#C7EFFF','#FFFFFF','#FFFFFF'];
const blue = ['#142D6C','#2866E4','#0D369C','#2A75F8','#418FFF','#88D5FF'];
const pink = ['#882356','#F260A3','#BC2E77','#FF8DCD','#FF88C4','#FFD5EF'];
const red = ['#750E30','#C12545','#A41639','#EF3053','#FF4766','#FF9DA5'];
const green = ['#09513F','#0DA16B','#066852','#00B77F','#35D69B','#ACFFDB'];
const black = ['#161926','#44495D','#1F2030','#464960','#555D70','#A5A8BE'];

function ring(metal, stone, { width=8, size=22, sides=false, halo=false, pave=false, twist=false, cut=1, seal=false } = {}) {
    const project = ([x,y,z]) => {
        const u = x*cos(28)+z*sin(28);
        const v = y*cos(32)+(z*cos(28)-x*sin(28))*sin(32)+(stone ? 9 : 0);
        return [64+u*cos(25)-v*sin(25),64+u*sin(25)+v*cos(25)].map(n => +n.toFixed(2));
    };
    let svg = '';
    function face(points, fill, weight=2.4, stroke='#262626') {
        svg += `<path fill="${fill}" stroke="${weight ? stroke : 'none'}" stroke-width="${weight}" d="M${points.join('L')}Z"/>`;
    }
    function arc(radius, z, start, end) {
        const steps = Math.ceil(Math.abs(end-start)/5);
        return Array.from({length:steps+1}, (_, i) => {
            const a = start + (end-start)*i/steps;
            return project([radius*cos(a),radius*sin(a),z]);
        });
    }
    function strip(r,a,b,z1,z2,color,line=0) {
        face([...arc(r,z1,a,b),...arc(r,z2,b,a)],color,line);
    }
    const tangent = Math.atan2(sin(32)/cos(32),sin(28))/deg+90;
    strip(39,tangent-180,tangent,-width,width,metal[0],2.3);
    strip(39,-6,56,2-width,width-2,metal[1]);
    strip(39,20,36,2-width,width-2,metal[2]);
    strip(48,tangent,tangent+180,-width,width,metal[3],2.4);
    strip(48,145,196,2-width,width-1,metal[4]);
    strip(48,166,182,2-width,width-1,metal[5]);
    const rim = [48,39].map(r=>'M'+arc(r,width,0,360).join('L')+'Z').join('');
    svg += `<path fill-rule="evenodd" fill="${metal[6]}" d="${rim}"/>`;
    face([...arc(46,width,3,100),...arc(44,width,100,3)],metal[7],0);
    if (metal === titanium) strip(48,tangent+2,tangent+178,-3,3,'#303543');
    if (twist) {
        for (let a=0; a<360; a+=14) {
            face([project([39*cos(a),39*sin(a),width]),project([48*cos(a+6),48*sin(a+6),width]),
                project([48*cos(a+10),48*sin(a+10),width])],metal[0],0);
        }
        for (let a=145; a<305; a+=14) strip(48,a,a+5,-width,width,metal[0]);
    }
    function jewel(x,y,r,angle,palette,aspect=1,flat=false) {
        function level(height, radius) {
            return Array.from({length:8}, (_, i) => {
                const u = r*radius*cos(i*45+22.5)*aspect;
                const v = height*r;
                return project([x+u*cos(angle)-v*sin(angle),y+u*sin(angle)+v*cos(angle),r*radius*sin(i*45+22.5)]);
            });
        }
        const base=level(.57,.56), seat=level(.09,1.09), bezel=level(-.1,1.11);
        face(silhouette([...base,...seat]),metal[8]);
        face(silhouette([...bezel,...seat]),metal[9],1.9);
        face(bezel,metal[10],1.4);
        if (flat) {
            face(level(-.12,.83),palette ? palette[2] : metal[6],1.5);
            return;
        }
        const edge=level(-.14,1), top=level(-.51,.56);
        face(silhouette([...edge,...top]),palette[2],1.9);
        for (let i=0; i<8; i++) {
            const j=(i+1)%8;
            if (cross(edge[i],edge[j],top[j]) > 0) {
                face([edge[i],edge[j],top[j],top[i]],palette[1+i%3],palette === diamond ? .8 : 1.3,palette[0]);
            }
        }
        face(top,palette[4],palette===diamond?1:1.6,palette[0]);
        face(top.slice(3),palette[5],0);
    }
    if (pave) {
        for (let a=-42; a<=42; a+=14) jewel(47*sin(a),-47*cos(a),5.5,a,diamond);
    }
    if (sides) {
        jewel(29,-38,10,36,diamond);
        jewel(-29,-38,10,-36,diamond);
    }
    if (stone || seal) {
        jewel(0,seal?-46:-52,size,0,stone,cut,seal);
        if (halo) {
            // A continuous gold rail supports the halo around the sloped stone.
            const rail = Array.from({length:24}, (_,i) =>
                project([size*1.03*cos(i*15),-53,size*1.03*sin(i*15)]));
            svg += `<path d="M${rail.join('L')}Z" stroke="${metal[6]}" stroke-width="4" fill="none"/>`;
            for (let a=0; a<360; a+=30) {
                const [x,y] = project([size*1.03*cos(a),-53,size*1.03*sin(a)]);
                svg += `<circle cx="${x}" cy="${y}" r="3.4" fill="#E4F8FF" stroke-width="1.3"/>`;
            }
        }
        if (!seal) svg += `<path transform="translate(${project([-9,-60,4])})" fill="white" stroke="none" d="M0-6L1.6-1.6 6 0 1.6 1.6 0 6-1.6 1.6-6 0-1.6-1.6Z"/>`;
    }
    return svg;
}

export const rings = {
    ring_1: () => ring(silver, null, {width:6}),
    ring_2: () => ring(titanium, null, {width:12}),
    ring_3: () => ring(gold),
    ring_4: () => ring(gold, null, {width:13, seal:true, size:19}),
    ring_5: () => ring(silver, diamond, {size:19}),
    ring_6: () => ring(silver, null, {width:10, pave:true}),
    ring_7: () => ring(silver, diamond, {cut:1.36}),
    ring_8: () => ring(gold, pink, {sides:true, halo:true}),
    ring_9: () => ring(gold, blue, {sides:true}),
    ring_10: () => ring(rose, red, {size:20, halo:true}),
    ring_11: () => ring(gold, green, {cut:1.22}),
    ring_12: () => ring(silver, black, {size:18}),
    ring_13: () => ring(silver, black, {width:12, seal:true, size:17}),
    ring_14: () => ring(rose, null, {twist:true})
};
