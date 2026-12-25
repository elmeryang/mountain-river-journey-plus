import { BufferGeometry, Color, Float32BufferAttribute, Group, Mesh, MeshStandardMaterial } from 'three';
import { mulberry32 } from '../game/rng';
import { CITIES } from '../data/cities';
import { ground } from './terrain';

export function ridges() {
  const random = mulberry32(741);
  const positions: number[] = [], colors: number[] = [], indices: number[] = [];
  function point(x:number,y:number,z:number,c:Color) {
    positions.push(x,y,z);
    colors.push(c.r,c.g,c.b);
  }
  // One indexed mesh for the irregular mountain and pine silhouettes.
  function loft(n:number, rows:number, draw:(a:number,j:number)=>void) {
    const start = positions.length/3;
    for (let j=0;j<rows;j++) {
      const row = start+j*n;
      for (let i=0;i<n;i++) {
        draw(i*2*Math.PI/n,j);
        if (!j) continue;
        const a=row+i, b=row+(i+1)%n;
        indices.push(a-n,a,b-n,b-n,a,b);
      }
    }
  }
  const silk=new Color(0xede1b9), ochre=new Color(0xbd945a);
  const jade=new Color(0x15766e), blue=new Color(0x265673);
  const snowLight=new Color(0xfffde9), snowShade=new Color(0xa8c5c8);
  function mountain(x:number,y:number,h:number,w:number,snowy=false,haze=.025) {
    if (CITIES.some(city => Math.hypot(x-city.x, y-city.y) < w*.7+14)) return;
    const phase=random()*Math.PI*2, lean=w*(random()-.5)*.68;
    const base=ground(x,y);
    const stone=jade.clone().lerp(blue,snowy ? .85 : random()*.68);
    const levels=[-.12,.05,.19,.36,.51,.64,.68,.8,.92,.98,1];
    loft(h>43?48:30,levels.length,(a,j) => {
      const t=levels[j];
      const gully=Math.sin(a*6+phase)+.6*Math.cos(a*9-phase)+.18*Math.sin(16*a+phase+t);
      const depth=.5+.3*gully;
      const s=Math.min(1,t+Math.sin(t*Math.PI)*gully*(snowy ? .09 : .05));
      const r=w*Math.pow(1-s,snowy ? .84 : .57)*
        (.85+.17*gully+.12*Math.sin(3*a+phase)+.2*Math.exp(-8*Math.max(0,s)));
      const angle=a+.27*s*Math.sin(phase);
      const dx=r*Math.cos(angle)+lean*s+.1*w*Math.sin(6*s)*Math.cos(phase);
      const foot=ground(x+dx,y+r*Math.sin(angle)*.45);
      const c=stone.clone().lerp(ochre,.21*depth**2);
      if (snowy && j>=6) c.copy(snowShade).lerp(snowLight,.32+.68*depth);
      const vein = Math.pow(.5+.5*Math.cos(17*a+phase+s*1.3), 5);
      c.multiplyScalar(.45+.7*depth+.24*random()-(snowy ? .1 : .29)*vein);
      c.lerp(silk,Math.min(1,Math.max(haze,.84-2.35*s)));
      point(foot.x,foot.y+(base.y-foot.y)*s+h*s,foot.z,c);
    });
  }
  for (let i=0;i<19;i++) {
    mountain(-166+67*i,-60+Math.sin(i*1.73)*42,46+random()*65,56+random()*44,false,.44);
  }
  for (const [x,y,h,w] of [
    [35,130,45,49],[91,106,67,51],[136,112,38,34],[162,85,56,49],
    [298,72,34,42],[339,50,63,48],[389,54,46,53],[438,69,31,36],
    [418,185,29,36],[461,178,53,36],[486,196,34,26],[518,200,22,29],
    [435,153,48,42],[546,119,32,27],[566,102,64,34],[644,36,35,26],
    [661,144,31,27],[692,138,23,25],[729,123,29,24],[705,116,27,23],
    [736,25,45,38],[766,35,33,25],[801,59,49,35],[836,88,28,26],
    [892,43,43,42],[934,72,56,44],[967,86,31,38],
    [-86,429,64,68],[-35,445,46,48],[1,433,81,38],[32,454,53,42],
    [78,477,44,36],[120,469,73,44],[152,495,49,29],[182,483,26,27],
    [214,517,64,31],[237,523,38,32],[269,542,33,35],[298,549,72,38],
    [333,556,47,25],[359,582,56,34],[381,569,31,22],[408,592,41,27],
  ]) mountain(x,y,h,w);
  for (const [x,y,h,w] of [
    [-85,229,61,70],[-43,238,84,53],[-2,264,54,55],
    [16,258,62,38],[26,330,69,36],[60,372,65,40],[97,356,45,30],
    [102,393,58,34],[134,390,60,32],[149,415,31,26],
    [212,318,35,34],[239,337,52,24],[254,365,36,24],[269,380,21,20],
    [812,109,25,24],[865,84,40,33],[889,98,28,21],
  ]) mountain(x,y,h,w,true);

  const wood=new Color(0x603a25), ink=new Color(0x123c37);
  const needles=new Color(0x287460), tips=new Color(0x92a449);
  function pine(x:number,y:number,h:number) {
    const root=ground(x,y);
    const wind=random()<.5?-1:1;
    const lean=h*wind*(.2+.19*random());
    const trunk=[0,-.22,.6,.5,1].map(n=>n*lean);
    loft(6,5,(a,j)=>{
      const r=h*(.065-j*.011);
      point(root.x+trunk[j]+r*Math.cos(a),root.y+h*(j*.25-.1),root.z+r*Math.sin(a),wood);
    });
    for (let j=1;j<=4;j++) {
      const side=j%2 ? wind : -wind;
      const length=j===4?0:side*h*(.52-.06*j);
      const end=root.x+trunk[j]+length;
      const top=root.y+h*(j*.25+(j===4?-.1:.06));
      if (length) loft(5,2,(a,k)=>{
        const r=h*(.031-k*.016);
        point(end+length*(k-1)+r*Math.cos(a),top+h*.16*(k-1),root.z+r*Math.sin(a),wood);
      });
      const size=h*(.21+random()*.12);
      for (const lobe of [-1,0,1]) {
        loft(9,4,(a,k)=>{
          const r=size*[0,.96,.72,0][k]*(.85+.22*random());
          point(end+size*.6*lobe+r*Math.cos(a),top+size*(.25*k-.14-.19*Math.abs(lobe)),
            root.z+.73*r*Math.sin(a),ink.clone().lerp(lobe?needles:tips,k*.31));
        });
      }
    }
  }
  for (const [x,y,h] of [
    [87,347,27],[138,392,17],[193,376,23],[229,391,18],[267,292,16],
    [343,494,26],[371,375,15],[423,444,20],[497,455,15],[512,379,17],
    [407,202,28],[536,211,21],[568,191,15],[622,176,24],[674,159,16],
    [705,141,21],[741,202,14],[776,117,21],[896,146,23],[905,175,16],
    [588,288,19],[569,360,12],[658,298,14],[688,461,16],[547,528,16],
  ]) {
    if (CITIES.some(city => Math.hypot(x-city.x,y-city.y)<27)) continue;
    pine(x,y,h);
    pine(x+9,y+4,h*.59);
  }
  const geometry=new BufferGeometry();
  geometry.setAttribute('position',new Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new Float32BufferAttribute(colors,3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const mesh=new Mesh(geometry,new MeshStandardMaterial({vertexColors:true,roughness:.98}));
  mesh.castShadow=mesh.receiveShadow=true;
  const layer=new Group();
  layer.add(mesh);
  return layer;
}
