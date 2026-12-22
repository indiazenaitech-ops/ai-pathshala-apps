/* Rangoli Blocks: shapes, line clearing and the dealer, which only deals three blocks that can all be placed in some order. */
(function () {
'use strict';
const SH=['1','11','1/1','111','1/1/1','1111','1/1/1/1','11111','1/1/1/1/1','11/11','111/111','11/11/11','111/111/111','10/11','01/11','11/10','11/01','100/100/111','001/001/111','111/100/100','111/001/001','111/010','010/111','10/11/10','01/11/01','110/011','011/110','10/11/01','01/11/10','10/10/11','01/01/11','11/10/10','11/01/01','100/111','001/111','111/100','111/001','10/01','01/10'].map(s=>{const c=[];s.split('/').forEach((r,y)=>[...r].forEach((v,x)=>v==='1'&&c.push([x,y])));return c});
const WT=SH.map((c,i)=>i===0?.5:i===12?.7:i===7||i===8?.7:c.length===2?.8:1);
const fits=(b,s,x,y)=>s.every(([a,c])=>x+a>=0&&y+c>=0&&x+a<8&&y+c<8&&!b[(y+c)*8+x+a]);
const anyFit=(b,s)=>{for(let y=0;y<8;y++)for(let x=0;x<8;x++)if(fits(b,s,x,y))return true;return false};
const lines=b=>{const L=[];for(let i=0;i<8;i++){let r=1,c=1;for(let j=0;j<8;j++){if(!b[i*8+j])r=0;if(!b[j*8+i])c=0}if(r)L.push([0,i]);if(c)L.push([1,i])}return L};
const cellsOf=L=>[...new Set(L.flatMap(([k,i])=>[0,1,2,3,4,5,6,7].map(j=>k?j*8+i:i*8+j)))];
function put(b,s,x,y,v){const n=b.slice();for(const[a,c]of s)n[(y+c)*8+x+a]=v;return n}
function solvable(b,ps,bud){
  if(!ps.length)return true;
  for(let i=0;i<ps.length;i++){if(ps.indexOf(ps[i])<i)continue;const s=SH[ps[i]],rest=ps.filter((_,j)=>j!==i);
    for(let y=0;y<8;y++)for(let x=0;x<8;x++){if(!fits(b,s,x,y))continue;if(--bud.n<0)return false;const n=put(b,s,x,y,1);for(const k of cellsOf(lines(n)))n[k]=0;if(solvable(n,rest,bud))return true}}
  return false}
function deal(b,R=Math.random){
  const tot=WT.reduce((a,c)=>a+c),pick=()=>{let r=R()*tot;return Math.max(0,WT.findIndex(w=>(r-=w)<0))};
  for(let t=0;t<60;t++){const p=[pick(),pick(),pick()];if(solvable(b,p,{n:1500}))return p}
  return [0,1,2]}
window.RangoliEngine = { SH, fits, anyFit, lines, cellsOf, put, solvable, deal };
})();
