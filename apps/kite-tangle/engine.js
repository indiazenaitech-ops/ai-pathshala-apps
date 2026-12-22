/* Kite Tangle: board maker. Every board is built backwards (each new kite already has a clear way out), so it can always be solved. The same seed gives the same board on every device. */
(function () {
'use strict';
const DIRS=[[0,-1],[1,0],[0,1],[-1,0]];
// Boards must be identical on every device: only + - * / and sqrt here, since Math.hypot and ** can differ in the last digit.
const far=(a,b)=>Math.sqrt(a*a+b*b);
function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function inShape(s,x,y,w,h){
  const u=(x+.5)/w*2-1,v=(y+.5)/h*2-1;
  if(s==='diamond')return Math.abs(u)+Math.abs(v)<=1.12;
  if(s==='round')return u*u+v*v<=1.06;
  if(s==='heart'){const a=u*1.18,b=-v*1.2+.12;const c=a*a+b*b-1;return c*c*c-a*a*b*b*b<=.02}
  return true}
function config(n){
  const step=Math.floor((n-1)/3),w=Math.min(5+step,11),big=n%5===0;
  return{w:big?Math.max(w,9):w,h:big?Math.max(w,9)+2:Math.min(w+2,14),shape:big?['diamond','round','heart'][(n/5-1)%3]:'full',max:Math.min(4+Math.floor(n/4),9),seed:n*7919+13}}
const daily=day=>({w:10,h:13,shape:['full','heart','diamond','round'][day%4],max:8,seed:day});
function tryGen(R,c){
  const{w,h,shape,max}=c,occ=new Int16Array(w*h).fill(-1),P=[];
  const at=(x,y)=>x<0||y<0||x>=w||y>=h?-9:occ[y*w+x];
  const cells=[];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(inShape(shape,x,y,w,h))cells.push([x,y,far((x+.5-w/2)/w,(y+.5-h/2)/h)+R()*.22]);else occ[y*w+x]=-2;
  cells.sort((a,b)=>a[2]-b[2]);
  for(let pass=0;pass<3;pass++)for(const[x,y]of cells){
    if(at(x,y)!==-1)continue;
    const ds=[0,1,2,3];for(let i=3;i;i--){const j=Math.floor(R()*(i+1)),t=ds[i];ds[i]=ds[j];ds[j]=t}
    for(const d of ds){
      const[dx,dy]=DIRS[d],ray=new Set();let X=x+dx,Y=y+dy,clear=true;
      while(X>=0&&Y>=0&&X<w&&Y<h){if(at(X,Y)>=0){clear=false;break}ray.add(Y*w+X);X+=dx;Y+=dy}
      if(!clear||at(x-dx,y-dy)!==-1)continue;
      const body=[[x,y],[x-dx,y-dy]],mine=new Set([y*w+x,(y-dy)*w+x-dx]),want=pass?2+Math.floor(R()*3):3+Math.floor(R()*(max-2));
      const free=(a,b)=>at(a,b)===-1&&!mine.has(b*w+a)&&!ray.has(b*w+a);
      while(body.length<want){
        const[a,b]=body[body.length-1];let best=null,bs=9e9;
        for(const[ex,ey]of DIRS){const p=a+ex,q=b+ey;if(!free(p,q))continue;let k=0;for(const[fx,fy]of DIRS)if(free(p+fx,q+fy))k++;const s=k+R()*1.6;if(s<bs){bs=s;best=[p,q]}}
        if(!best)break;body.push(best);mine.add(best[1]*w+best[0])}
      const id=P.length;for(const[a,b]of body)occ[b*w+a]=id;
      P.push({d,cells:body.reverse(),col:Math.floor(R()*6)});break}
  }
  return{w,h,occ,P,fill:P.reduce((s,p)=>s+p.cells.length,0)/cells.length}}
function blocker(b,i){
  const p=b.P[i],[hx,hy]=p.cells[p.cells.length-1],[dx,dy]=DIRS[p.d];let x=hx+dx,y=hy+dy,k=1;
  while(x>=0&&y>=0&&x<b.w&&y<b.h){const o=b.occ[y*b.w+x];if(o>=0)return{id:o,dist:k};x+=dx;y+=dy;k++}
  return null}
function generate(c){
  const R=rng(c.seed);let best=null,bs=-9;
  for(let i=0;i<14;i++){const b=tryGen(R,c);if(b.P.length<3)continue;let f=0;b.P.forEach((_,j)=>{if(!blocker(b,j))f++});const s=b.fill*2.2-f/b.P.length*1.4;if(s>bs){bs=s;best=b}}
  return best}
window.KiteEngine = { DIRS, config, daily, generate, blocker };
})();
