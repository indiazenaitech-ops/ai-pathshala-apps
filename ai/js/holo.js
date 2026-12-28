/* The glass cards: a dark, half see-through panel with a live drawing behind the glass: of what the category is for (a neural net, an atom, a rising
 * chart ...), drawn by this small program on the graphics chip, or a tool's own drawing (`art`, painted by shared/art.js). No pictures, no video.
 * In the light look the same drawings are ink on white glass (`lite`).
 * scene.js puts the words on top (`map`). `kind` = place of the category in KINDS. With "reduce motion" the time stands still and the drawings are still pictures. */
export const HOLO = {   /* light colours: they have to glow on dark glass */
  'learn-ai': '#ff9a4d', everyday: '#ffd23f', business: '#35d6e8', marketing: '#ff8fbc', 'teacher-tools': '#ff7a58', 'study-skills': '#8ccbf2', math: '#7f9dff', science: '#4fe08a',
  coding: '#b3a8ff', languages: '#ff6da2', data: '#3df0b4', 'digital-safety': '#f1e6cc', games: '#c98aff', team: '#cdf04a', video: '#ff6a5e'
};
const KINDS = Object.keys(HOLO);
/* the same colours as ink on white glass, for the light look: as dark as white letters on them need (contrast 5.2) */
const dim = (c, k) => [1, 3, 5].map(i => Math.round(parseInt(c.slice(i, i + 2), 16) * k)), lum = r => r.map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((n, v, i) => n + v * [.2126, .7152, .0722][i], 0);
export const INK = Object.fromEntries(Object.entries(HOLO).map(([n, c]) => { let k = 1; while (1.05 / (lum(dim(c, k)) + .05) < 5.2) k -= .01; return [n, '#' + dim(c, k).map(v => v.toString(16).padStart(2, '0')).join('')]; }));

const VERT = `varying vec2 vP; varying vec3 vV; varying float vZ;
void main(){ vP=position.xy; vV=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz-position; vec4 m=modelViewMatrix*vec4(position,1.); vZ=-m.z; gl_Position=projectionMatrix*m; }`;

const FRAG = `precision highp float;
uniform sampler2D map, atlas, art; uniform float t, seed, on, hot, words, foot, low, more, own, lite; uniform int kind; uniform vec3 col, back, ink; uniform vec4 area; uniform vec2 fogR;
varying vec2 vP; varying vec3 vV; varying float vZ;
float AA;
/* not smoothstep() and pow(): with its limits the other way round, or for a negative number, their result is open, and an iPhone's graphics chip then draws a blank white card */
float ss(float a,float b,float x){ x=clamp((x-a)/(b-a),0.,1.); return x*x*(3.-2.*x); }
float sq(float x){ return x*x; }
float h1(float n){ return fract(sin(n*91.345+17.13)*47453.55); }
mat2 rot(float a){ float c=cos(a), s=sin(a); return mat2(c,-s,s,c); }
float ln(float d,float w){ d-=w; return ss(AA,-AA,d)+.34*exp(-max(d,0.)*36.); }      /* a glowing stroke */
float fill(float d){ return ss(AA,-AA,d); }
float seg(vec2 p,vec2 a,vec2 b,out float h){ vec2 e=b-a; h=clamp(dot(p-a,e)/dot(e,e),0.,1.); return length(p-a-e*h); }
float sg(vec2 p,vec2 a,vec2 b){ float h; return seg(p,a,b,h); }
float box(vec2 p,vec2 b,float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
/* each drawing gives x = strokes in the card's colour, y = the bright, moving part. q: about -.33 .. .33 each way */
vec2 net(vec2 q){ vec2 m=vec2(0.); float h;
  for(int i=0;i<3;i++) for(int j=0;j<4;j++){ vec2 a=vec2(-.25,(float(i)-1.)*.17), b=vec2(0.,(float(j)-1.5)*.14); float d=seg(q,a,b,h), s=h1(float(i*4+j)); m.x+=ss(AA*1.4,0.,d)*.34; m.y+=exp(-d*110.)*exp(-sq((h-fract(t*.45+s))*9.)); }
  for(int j=0;j<4;j++) for(int k=0;k<2;k++){ vec2 a=vec2(0.,(float(j)-1.5)*.14), b=vec2(.25,(float(k)-.5)*.2); float d=seg(q,a,b,h), s=h1(float(j*2+k)+40.); m.x+=ss(AA*1.4,0.,d)*.34; m.y+=exp(-d*110.)*exp(-sq((h-fract(t*.45+s+.4))*9.)); }
  for(int i=0;i<9;i++){ vec2 a=i<3?vec2(-.25,(float(i)-1.)*.17):i<7?vec2(0.,(float(i)-4.5)*.14):vec2(.25,(float(i)-7.5)*.2); float d=length(q-a), b=.5+.5*sin(t*2.+float(i)*1.9); m.x+=ln(abs(d-.026),.0035); m.y+=fill(d-.013)*b; }
  return m; }
float gear(vec2 q,float r,float n,float a){ q=rot(a)*q; float an=atan(q.y,q.x), d=length(q)-r-.016*ss(-.35,.35,cos(an*n)); return d; }
vec2 day(vec2 q){ vec2 m=vec2(0.); vec2 c=q-vec2(-.03,.03); float r=length(c), an=atan(c.x,c.y);
  m.x+=ln(abs(r-.2),.005); float k=fract(an/6.28318*12.+.5)-.5; m.x+=ss(.09,.05,abs(k)*r/.17)*ss(.008,0.,abs(r-.172)-.012);
  vec2 a=vec2(sin(t*.7),cos(t*.7)), b=vec2(sin(t*.0583+.9),cos(t*.0583+.9)); m.y+=ln(sg(c,vec2(0.),a*.145),.004); m.x+=ln(sg(c,vec2(0.),b*.1),.007); m.y+=fill(r-.014);
  vec2 g=q-vec2(.215,-.185); m.x+=ln(abs(gear(g,.085,10.,t*.5)),.004)+ln(abs(length(g)-.03),.004); return m; }
vec2 chart(vec2 q){ vec2 m=vec2(0.); vec2 last=vec2(-.27,-.16);
  for(int i=0;i<5;i++){ float x=-.24+float(i)*.12, h=.08+.065*float(i)+.03*sin(t*1.3+float(i)*1.7), y=-.24; vec2 c=q-vec2(x,y+h*.5); float d=box(c,vec2(.038,h*.5),.008); m.x+=ln(abs(d),.0028)+fill(d)*(.16+.24*ss(-.5,.5,c.y/h));
    vec2 n=vec2(x,y+h+.075); float g; float s=seg(q,last,n,g); m.y+=ln(s,.003)*.8; m.y+=fill(length(q-n)-.011); last=n; }
  vec2 e=last+vec2(.05,.05); m.y+=ln(sg(q,last,e),.003)+ln(sg(q,e,e-vec2(.04,.008)),.003)+ln(sg(q,e,e-vec2(.008,.04)),.003); m.x+=ln(sg(q,vec2(-.31,-.245),vec2(.31,-.245)),.002); return m; }
vec2 mega(vec2 q){ vec2 m=vec2(0.); vec2 c=rot(.32)*(q-vec2(-.17,-.09)); float d=max(abs(c.y)-.045-.34*max(c.x+.03,0.),abs(c.x-.03)-.075); m.x+=ln(abs(d),.004)+fill(d)*.3; m.x+=ln(abs(box(c-vec2(-.075,0.),vec2(.028,.04),.012)),.004); m.x+=ln(sg(c,vec2(-.045,-.05),vec2(-.025,-.12)),.007);
  vec2 s=c-vec2(.06,0.); float r=length(s), an=abs(atan(s.y,s.x)); for(int i=0;i<4;i++){ float f=fract(t*.32+float(i)*.25); m.y+=ln(abs(r-.09-f*.34),.0035)*ss(.62,.5,an)*(1.-f)*1.1; }
  for(int i=0;i<6;i++){ float f=fract(t*.2+h1(float(i))), a=(h1(float(i)+9.)-.5)*1.; vec2 z=s-vec2(cos(a),sin(a))*(.12+f*.36); float w=.012*(1.-f)+.004; m.y+=fill(min(max(abs(z.x)-w,abs(z.y)-w*.3),max(abs(z.y)-w,abs(z.x)-w*.3)))*(1.-f); } return m; }
vec2 board(vec2 q){ vec2 m=vec2(0.); float d=box(q-vec2(0.,.02),vec2(.29,.19),.014); m.x+=ln(abs(d),.004)+fill(d)*.07; m.x+=ln(sg(q,vec2(-.1,-.17),vec2(-.16,-.29)),.004)+ln(sg(q,vec2(.1,-.17),vec2(.16,-.29)),.004);
  float f=mod(t*.42,4.2); for(int i=0;i<3;i++){ float y=.12-float(i)*.1, w=i==2?.3:.44, u=clamp(f-float(i),0.,1.), x=q.x+.22, wr=.017*sin(x*78.+float(i))*(.6+.4*sin(x*23.+float(i)*2.)); float e=abs(q.y-y-wr)/1.25; m.y+=ln(e,.0028)*ss(-.02,.02,x)*ss(w*u+.012,w*u-.012,x)*.85;
    if(u>0.&&u<1.){ vec2 pen=vec2(-.22+w*u,y+.017*sin(w*u*78.+float(i))*(.6+.4*sin(w*u*23.+float(i)*2.))); m.y+=ln(sg(q,pen+vec2(.006,.01),pen+vec2(.045,.075)),.008)+.6*exp(-length(q-pen)*60.); } } return m; }
vec2 book(vec2 q){ vec2 m=vec2(0.); q-=vec2(0.,-.02); float ax=abs(q.x), arc=.035*sin(clamp(ax/.27,0.,1.)*3.1416); float inx=step(ax,.27);
  m.x+=(ln(abs(q.y+.15-arc),.0035)+ln(abs(q.y-.13-arc),.0035))*inx; m.x+=ln(sg(vec2(ax,q.y),vec2(.27,-.15),vec2(.27,.13)),.0035)+ln(sg(q,vec2(0.,-.15),vec2(0.,.13)),.003);
  for(int i=0;i<5;i++) m.x+=ss(.004,.001,abs(q.y-.085+float(i)*.045-arc))*step(.04,ax)*step(ax,.22-.05*h1(float(i)+step(0.,q.x)*7.))*.55;
  for(int i=0;i<2;i++){ float f=fract(t*.24+float(i)*.5), a=f*3.1416, x=cos(a)*.27, li=sin(a)*.1; float u=clamp(q.x/(abs(x)<.004?.004:x),0.,1.); float on1=step(0.,q.x*x)*step(abs(q.x),abs(x)); float y=li*u+arc*.4; m.y+=(ln(abs(q.y+.15-y),.003)+ln(abs(q.y-.13-y),.003))*on1*.8; m.y+=ln(sg(q,vec2(x,-.15+li),vec2(x,.13+li)),.003)*.9; }
  for(int i=0;i<5;i++){ float f=fract(t*.16+h1(float(i)+3.)); vec2 z=q-vec2((h1(float(i))-.5)*.4,.14+f*.16); m.y+=exp(-length(z)*120.)*(1.-f)*sin(f*3.14)*2.; } return m; }
vec2 wave(vec2 q){ vec2 m=vec2(0.); vec2 c=q-vec2(-.2,.0); float a=t*1.1; vec2 e=vec2(cos(a),sin(a))*.105; m.x+=ln(abs(length(c)-.105),.0035); m.x+=ln(sg(q,vec2(-.34,0.),vec2(.34,0.)),.0016)+ln(sg(q,vec2(-.06,-.17),vec2(-.06,.17)),.0016); m.y+=ln(sg(c,vec2(0.),e),.003)+fill(length(c-e)-.012);
  float x=q.x+.06, y=.105*sin(a-x*17.), sl=.105*17.*cos(a-x*17.); m.y+=ln(abs(q.y-y)/sqrt(1.+sl*sl),.0034)*step(0.,x)*ss(.42,.3,x); float g; float d=seg(q,vec2(-.2,0.)+e,vec2(-.06,e.y),g); m.x+=ss(AA*1.5,0.,d)*step(.5,fract(g*8.));
  vec2 z=rot(t*.35)*(q-vec2(.2,-.21)); float tr=max(max(dot(z,vec2(.866,.5)),dot(z,vec2(-.866,.5))),-z.y)-.035; m.x+=ln(abs(tr),.003); z=rot(-t*.3)*(q-vec2(.03,-.22)); m.x+=ln(abs(box(z,vec2(.042),.004)),.003); return m; }
vec2 atom(vec2 q){ vec2 m=vec2(0.); for(int i=0;i<3;i++){ vec2 z=rot(float(i)*1.0472+t*.08)*q; vec2 r=vec2(.27,.095); float k=length(z/r), g=length(z/(r*r)); m.x+=ln(abs(k*(k-1.)/max(g,.01)),.003); for(int j=0;j<2;j++){ float a=t*(1.3+.2*float(i))+float(i)*2.+float(j)*3.1416; vec2 e=vec2(cos(a),sin(a))*r; float d=length(z-e); m.y+=fill(d-.013)+.5*exp(-d*48.); } }
  for(int i=0;i<5;i++){ float a=float(i)*1.2566+t*.5; float d=length(q-vec2(cos(a),sin(a))*.024)-.017; m.x+=ln(abs(d),.0022)*.8; m.y+=fill(d)*.45; } m.y+=.35*exp(-length(q)*(16.+3.*sin(t*2.))); return m; }
vec2 code(vec2 q){ vec2 m=vec2(0.); float d=box(q,vec2(.3,.235),.02); m.x+=ln(abs(d),.0035)+fill(d)*.06; m.x+=ln(sg(q,vec2(-.3,.185),vec2(.3,.185)),.0016); for(int i=0;i<3;i++) m.x+=fill(length(q-vec2(-.27+float(i)*.032,.21))-.008);
  float sc=t*.55, row=floor((q.y)/.046+0.)-0., id; float y=q.y/.046-sc*0.; float n=floor(sc), f=fract(sc); float r=floor((q.y+.215)/.046); float yy=fract((q.y+.215)/.046)-.5; id=n-r; if(r>=0.&&r<8.){ float ind=floor(h1(id)*3.)*.035, x=q.x+.265-ind, len=.12+.26*h1(id+5.), u=r<.5?f*1.25:1.; float cut=.03+.1*h1(id+8.); float bar=box(vec2(x-len*.5*min(u,1.),yy*.046),vec2(len*.5*min(u,1.),.0085),.006); float gap=ss(.005,.008,abs(x-cut)); float s=fill(bar)*gap; if(x<cut) m.y+=s*.75; else m.x+=s*.62; if(r<.5) m.y+=fill(box(vec2(x-len*min(u,1.)-.02,yy*.046),vec2(.006,.015),.001))*step(.4,fract(t*1.6)); }
  return m; }
vec2 talk(vec2 q){ vec2 m=vec2(0.); vec2 a=q-vec2(-.08,.07), b=q-vec2(.1,-.13); float d1=box(a,vec2(.2,.115),.05), d2=box(b,vec2(.19,.095),.05); float t1=max(max(-a.y-.17,a.y+.1),abs(a.x+.1+(a.y+.11)*.5)-.03-(a.y+.17)*.35), t2=max(max(-b.y-.145,b.y+.08),abs(b.x-.09-(b.y+.09)*.5)-.026-(b.y+.145)*.35); d1=min(d1,t1); d2=min(d2,t2);
  m.x+=ln(abs(d1),.0038)+fill(d1)*.08+ln(abs(d2),.0038)*step(0.,d1)+fill(d2)*.08;
  for(int i=0;i<3;i++){ float u=t*.5+float(i)*.33, n=floor(u), f=fract(u); vec2 z=(a-vec2((float(i)-1.)*.115,.004))/.105+.5; if(z.x>0.&&z.x<1.&&z.y>0.&&z.y<1.){ float g=floor(h1(n*3.+float(i)*17.)*13.); if(g>8.) g+=2.; vec2 uv=(vec2(mod(g,4.),floor(g/4.))+vec2(z.x,1.-z.y))/4.; m.y+=ss(.35,.6,textureLod(atlas,uv,0.).r)*ss(0.,.18,f)*ss(1.,.82,f); } }
  float x=b.x; if(abs(x)<.15){ float k=floor(x/.022), c=(fract(x/.022)-.5)*.022, h=.012+.045*abs(sin(t*3.1+k*1.7)*sin(t*1.9+k*.6)); m.y+=fill(box(vec2(c,b.y),vec2(.0055,h),.005))*.8; } return m; }
float trend(float x){ return .55*x+.05*sin(x*13.+1.)+.02*sin(x*31.); }
vec2 dots(vec2 q){ vec2 m=vec2(0.); m.x+=ln(sg(q,vec2(-.29,-.22),vec2(-.29,.22)),.0025)+ln(sg(q,vec2(-.29,-.22),vec2(.3,-.22)),.0025); vec2 g=abs(fract((q+vec2(.29,.22))/.088)-.5); m.x+=ss(.5-AA*9.,.5,max(g.x,g.y))*.2*step(-.29,q.x)*step(-.22,q.y)*step(q.x,.3)*step(q.y,.22);
  float sx=-.29+.59*fract(t*.16); float y=trend(q.x); m.y+=ln(abs(q.y-y)*.8,.003)*step(-.28,q.x)*step(q.x,sx); m.y+=.5*exp(-max(sx-q.x,0.)*22.)*step(q.x,sx)*step(abs(q.y),.22)*.35; m.x+=ss(AA*2.,0.,abs(q.x-sx))*step(abs(q.y),.22);
  for(int i=0;i<16;i++){ float x=-.26+.54*h1(float(i)+.5), yy=trend(x)+(h1(float(i)+30.)-.5)*.15; float d=length(q-vec2(x,yy)), l=step(x,sx); m.x+=ln(abs(d-.0095),.002)*.8; m.y+=fill(d-.008)*l*.9; } return m; }
vec2 shield(vec2 q){ vec2 m=vec2(0.); vec2 c=q-vec2(0.,.015); float ax=abs(c.x); float d=c.y<0.?length(vec2(ax,c.y)-vec2(-.1,0.))-.25:max(ax-.15,c.y-.15+.2*(ax*ax*3.)); m.x+=ln(abs(d),.0048)+fill(d)*.1; float s=.17*sin(t*.9); m.y+=fill(d)*(ss(AA*2.,0.,abs(c.y+.03-s))+.32*exp(-abs(c.y+.03-s)*34.));
  float r=length(q-vec2(0.,-.02)), a=atan(q.y+.02,q.x); m.x+=fill(abs(r-.29)-.0026)*step(.35,fract(a/6.28318*16.+t*.12))*.8; m.y+=ln(abs(r-.315),.002)*ss(.75,1.,cos(a-t*.8)); m.y+=ln(min(sg(c,vec2(-.06,-.01),vec2(-.015,-.06)),sg(c,vec2(-.015,-.06),vec2(.075,.055))),.008)*.9; return m; }
float tri(float x){ return abs(fract(x)*2.-1.); }
vec2 pong(vec2 q){ vec2 m=vec2(0.); float d=box(q,vec2(.3,.215),.016); m.x+=ln(abs(d),.0035)+fill(d)*.06; m.x+=ss(.004,.001,abs(q.x))*step(.5,fract(q.y*18.))*step(abs(q.y),.21)*.7; float T=t*.33; for(int i=0;i<7;i++){ float u=T-float(i)*.018; vec2 b=vec2(mix(-.238,.238,tri(u)),mix(-.185,.185,tri(u*1.62+.2))); float e=length(q-b); m.y+=(i==0?fill(e-.015)+.4*exp(-e*45.):fill(e-.011)*.3*(1.-float(i)/7.)); }
  float by=mix(-.185,.185,tri(T*1.62+.2)); by=clamp(by,-.15,.15); float l=ss(.3,-.2,mix(-.238,.238,tri(T))); m.x+=fill(box(q-vec2(-.262,mix(by*.3,by,l)),vec2(.008,.055),.006))+fill(box(q-vec2(.262,mix(by,by*.3,l)),vec2(.008,.055),.006)); for(int i=0;i<3;i++){ m.x+=fill(box(q-vec2(-.1+float(i)*.028,.175),vec2(.009),.002))*.7; m.x+=ln(abs(box(q-vec2(.045+float(i)*.028,.175),vec2(.009),.002)),.0016)*.6; } return m; }
vec2 person(vec2 q,float s){ q/=s; float hd=abs(length(q-vec2(0.,.3))-.24), bd=length(q-vec2(0.,-.62))-.5; bd=abs(max(bd,-q.y-.55)); return vec2(ln(min(hd,bd)*s,.0035),0.); }
vec2 crew(vec2 q){ vec2 m=vec2(0.); float h; q-=vec2(0.,.005); m+=person(q,.075); m.x+=ln(abs(length(q)-.098),.0022); for(int i=0;i<5;i++){ float a=1.5708+float(i)*1.2566+sin(t*.25)*.16; vec2 c=vec2(cos(a),sin(a)*.9)*.235, n=normalize(c); m+=person(q-c,.05); m.x+=ln(abs(length(q-c)-.067),.002)*.8; float d=seg(q,n*.1,c-n*.068,h); m.x+=ss(AA*1.6,0.,d)*.6; float f=fract(t*.5+float(i)*.37); f=i%2==0?f:1.-f; m.y+=exp(-d*120.)*exp(-sq((h-f)*5.))*1.2; } return m; }
vec2 film(vec2 q){ vec2 m=vec2(0.); float d=box(q-vec2(0.,.015),vec2(.29,.17),.03); m.x+=ln(abs(d),.004)+fill(d)*.08; float s=fract(q.x*11.+t*.35)-.5; m.x+=fill(box(vec2(s/11.,abs(q.y-.015)-.215),vec2(.022,.012),.004))*step(abs(q.x),.3)*.65; vec2 c=q-vec2(.008,.03); float tr=max(dot(vec2(c.x,abs(c.y)),vec2(.5,.866))-.04,-c.x-.05); float p=1.+.05*sin(t*2.4); m.y+=fill(tr/p)*.85; m.x+=ln(abs(length(c+vec2(.006,0.))-.112*p),.0035);
  float x=mix(-.24,.24,fract(t*.09)); m.x+=ln(sg(q,vec2(-.24,-.118),vec2(.24,-.118)),.0022)*.6; m.y+=ln(sg(q,vec2(-.24,-.118),vec2(x,-.118)),.0034)+fill(length(q-vec2(x,-.118))-.011); return m; }
vec2 drawing(vec2 q){ vec2 m; if(kind==0) m=net(q); else if(kind==1) m=day(q); else if(kind==2) m=chart(q); else if(kind==3) m=mega(q); else if(kind==4) m=board(q); else if(kind==5) m=book(q); else if(kind==6) m=wave(q); else if(kind==7) m=atom(q); else if(kind==8) m=code(q); else if(kind==9) m=talk(q); else if(kind==10) m=dots(q); else if(kind==11) m=shield(q); else if(kind==12) m=pong(q); else if(kind==13) m=crew(q); else m=film(q); return m; }
void main(){
  bool behind=!gl_FrontFacing; vec2 p=vP, par=clamp(vV.xy/max(abs(vV.z),.35),-1.,1.); AA=max(length(fwidth(p))*.62,.0006);
  float e=-box(p,vec2(.37,.5),.062);
  /* the drawing floats behind the glass: it moves against the frame when the card turns */
  vec2 at=mix(area.xy,area.zw,more), d=(p-vec2(0.,at.x)-par*.075)/at.y; vec2 m=vec2(0.); vec4 pic=vec4(0.);      /* at: the middle and the half size of the drawing */
  if(own<.999){ float A0=AA, k=at.y/.33; AA/=k; m=min(drawing(d*.33),vec2(1.5))*(1.-own); AA=A0; }
  if(own>0.){ vec2 e2=abs(d); pic=texture2D(art,d*.5+.5)*ss(1.,.95,max(e2.x,e2.y))*own; }
  float under=mix(.14,1.,ss(foot+.015,foot-.1*min(1.,at.y*3.),p.y))*mix(1.,ss(low-.03,low+.035,p.y)*.88+.12,more); m*=under; pic*=under;
  vec2 g=fract((p-par*.16)*19.)-.5; float grid=ss(.1,.02,length(g))*.16;
  float s=fract(t*.075+seed)*1.5-.75, dy=p.y+s, sweep=exp(-max(dy,0.)*13.)*step(0.,dy)*.13+exp(-abs(dy)*170.)*.35;
  float rim=ln(abs(e-.006),.0022)*.75+exp(-max(e,0.)*24.)*.24;
  vec2 k=abs(p); float corner=step(.37-.115,k.x)*step(.5-.115,k.y)*fill(abs(e-.026)-.0024); float tick=step(k.x,.345)*step(.337,k.x)*step(k.y,.17)*step(.78,fract(p.y*26.));
  float up=mix(-.56,.62,on), wait=ss(up,up-.03,p.y), line=exp(-abs(p.y-up)*60.)*step(on,.995), f=clamp((vZ-fogR.x)/(fogR.y-fogR.x),0.,1.);
  if(lite>.5){
    float a=.99; vec3 c=mix(vec3(1.),mix(vec3(1.),col,.2),ss(.62,-.62,p.y)); vec2 k2=clamp((m-.24)*1.35,0.,1.);
    c=mix(c,col,clamp(sweep*.5+grid*.9,0.,.5)); c=mix(c,ink,clamp(k2.x*.8+rim*.62+corner*.8+tick*.45+hot*rim*.3,0.,1.)); c=mix(c,ink*.68,k2.y*.92); c=c*(1.-pic.a)+pic.rgb;
    if(behind) c=mix(c,back,.5); else if(words>.5){ vec4 w=texture2D(map,vec2(p.x/.74+.5,p.y+.5)); if(p.y<low) w.a*=more; c=mix(c,w.rgb,w.a); }
    c=mix(c,ink,line); a=max(a*wait,line); gl_FragColor=vec4(mix(c,back,f)*a,a); return;
  }
  vec3 base=mix(vec3(.018,.03,.045),col*.30,ss(.62,-.62,p.y)*.62); float a=mix(.84,.60,ss(.26,-.05,p.y)); a=mix(a,.93,more*ss(low+.06,low-.05,p.y));
  vec3 c=base*a+col*(m.x*.62+grid+sweep*(1.+.5*hot)+rim*(1.+hot)+corner*.95+tick*.5)+mix(col,vec3(1.),.62)*m.y*.92+pic.rgb;
  if(behind) c*=.42; else if(words>.5){ vec4 w=texture2D(map,vec2(p.x/.74+.5,p.y+.5)); if(p.y<low) w.a*=more; c=c*(1.-w.a)+w.rgb*w.a; a+=(1.-a)*w.a; }
  /* switching on: a line of light runs up the card and leaves it drawn */
  c=mix(col*rim*.35,c,wait)+col*line; a*=wait;
  gl_FragColor=vec4(mix(c,back*a,f),a);
}`;

export function createHolo(THREE, { atlas, bg, near, far, calm }) {
  const T = { value: calm ? 7.3 : 0 }, none = new THREE.DataTexture(new Uint8Array(4), 1, 1); none.needsUpdate = true;
  const back = new THREE.Color().setHex(bg, THREE.LinearSRGBColorSpace), fogR = new THREE.Vector2(near, far), rims = {}, hidden = new THREE.MeshBasicMaterial({ visible: false });
  const L = { value: 0 }, tone = (c, set = HOLO) => new THREE.Color().setHex(parseInt(set[c].slice(1), 16), THREE.LinearSRGBColorSpace);      /* the program works in screen colours, like the canvas the words come from */
  const rim = c => { const m = rims[c][1]; m.color.set(L.value ? INK[c] : HOLO[c]); m.blending = L.value ? THREE.NormalBlending : THREE.AdditiveBlending; m.opacity = L.value ? .22 : .3; m.needsUpdate = true; };
  return {
    light(on, bg) { L.value = on ? 1 : 0; back.setHex(bg, THREE.LinearSRGBColorSpace); Object.keys(rims).forEach(rim); },
    tick(dt) { if (!calm) T.value = (T.value + dt) % 3600; },
    material(cat) {
      return new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, premultipliedAlpha: true, side: THREE.DoubleSide,
        uniforms: { t: T, map: { value: none }, atlas: { value: atlas }, seed: { value: Math.random() }, on: { value: calm ? 1 : 0 }, hot: { value: 0 }, words: { value: 0 }, foot: { value: .3 }, low: { value: -1 }, more: { value: 0 }, area: { value: new THREE.Vector4(-.045, .343, -.045, .343) }, art: { value: none }, own: { value: 0 }, kind: { value: Math.max(0, KINDS.indexOf(cat)) }, col: { value: tone(cat) }, ink: { value: tone(cat, INK) }, lite: L, back: { value: back }, fogR: { value: fogR } } });
    },
    edge(cat) { if (!rims[cat]) { rims[cat] = [hidden, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide })]; rim(cat); } return rims[cat]; },
    /* the words of a card and where they leave room: foot = end of the title, low = top of what is only shown on the card in the middle, area = place of the drawing without and with it */
    print(mat, tex, at) { const u = mat.uniforms; if (at) { u.foot.value = at.foot; u.low.value = at.low; u.area.value.fromArray(at.area); } u.map.value = tex || none; u.words.value = tex ? 1 : 0; },
    picture(mat, tex) { mat.uniforms.art.value = tex || none; if (!tex) mat.uniforms.own.value = 0; }
  };
}
