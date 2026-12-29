window.LIB = `
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
void add(inout vec2 r,float d,float m){if(d<r.x)r=vec2(d,m);}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float smax(float a,float b,float k){return -smin(-a,-b,k);}
float box2(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float box(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float ext(float d,float z,float h,float r){vec2 w=vec2(d+r,abs(z)-h+r);return min(max(w.x,w.y),0.)+length(max(w,0.))-r;}
float cylY(vec3 p,float h,float R,float r){return ext(length(p.xz)-R,p.y,h,r);}
float cylZ(vec3 p,float h,float R,float r){return ext(length(p.xy)-R,p.z,h,r);}
float cylX(vec3 p,float h,float R,float r){return ext(length(p.yz)-R,p.x,h,r);}
float cap(vec3 p,vec3 a,vec3 b,float r){vec3 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h)-r;}
float seg(vec2 p,vec2 a,vec2 b){vec2 pa=p-a,ba=b-a;return length(pa-ba*clamp(dot(pa,ba)/dot(ba,ba),0.,1.));}
float ell(vec3 p,vec3 r){float k0=length(p/r),k1=length(p/(r*r));return k0*(k0-1.)/k1;}
float tor(vec3 p,float R,float r){return length(vec2(length(p.xy)-R,p.z))-r;}
float coneY(vec3 p,float h,float r1,float r2,float r){float t=clamp((p.y+h)/(2.*h),0.,1.);float R=mix(r1,r2,t);return ext((length(p.xz)-R)*.8,p.y,h,r);}
vec2 pol(vec2 p,float n){float a=6.2831853/n,t=atan(p.y,p.x);t=mod(t+a*.5,a)-a*.5;return length(p)*vec2(cos(t),sin(t));}
float gear2(vec2 p,float R,float n,float tw,float th){float d=length(p)-R;vec2 q=pol(p,n);float w=tw*(1.-.35*clamp((q.x-R)/th,0.,1.));return smin(d,box2(q-vec2(R+th*.35,0.),vec2(th*.65,w),.03),.05);}
float bolt2(vec2 p){vec2 v[6];v[0]=vec2(.22,1.);v[1]=vec2(-.52,-.1);v[2]=vec2(-.06,-.1);v[3]=vec2(-.22,-1.);v[4]=vec2(.52,.2);v[5]=vec2(.06,.2);
 float d=dot(p-v[0],p-v[0]),s=1.;for(int i=0,j=5;i<6;j=i,i++){vec2 e=v[j]-v[i],w=p-v[i];vec2 b=w-e*clamp(dot(w,e)/dot(e,e),0.,1.);d=min(d,dot(b,b));bvec3 c=bvec3(p.y>=v[i].y,p.y<v[j].y,e.x*w.y>e.y*w.x);if(all(c)||all(not(c)))s=-s;}return s*sqrt(d);}
`;
window.LIB += `
float chk(vec2 p){return min(seg(p,vec2(-.27,0.),vec2(-.07,-.21)),seg(p,vec2(-.07,-.21),vec2(.3,.22)));}
float shield(vec2 p){return max(p.y-.62-.12*(1.-abs(p.x)/.7),length(vec2(abs(p.x)+.35,min(p.y-.3,0.)))-1.05);}
float wrench(vec2 p){float d=box2(p-vec2(0,-.12),vec2(.13,.72),.1);d=smin(d,length(p-vec2(0,.7))-.33,.12);d=max(d,-box2(p-vec2(0,.95),vec2(.135,.27),.03));d=smin(d,length(p-vec2(0,-.8))-.24,.1);return max(d,.115-length(p-vec2(0,-.8)));}
float snow(vec2 p){vec2 s=pol(p.yx,6.);s.y=abs(s.y);float d=seg(s,vec2(0),vec2(.88,0));d=min(d,seg(s,vec2(.42,0),vec2(.62,.22)));return min(d,seg(s,vec2(.66,0),vec2(.8,.16)));}
vec2 worker(vec3 p,float hm,float bm,float vm){vec2 r=vec2(1e3,0);
 float d=ell(p-vec3(0,-1.02,0),vec3(.86,.66,.5));add(r,max(d,-p.y-1.),bm);add(r,cylY(p-vec3(0,-.36,0),.16,.19,.03),11.);add(r,ell(p-vec3(0,.06,0),vec3(.4,.46,.41)),11.);
 vec3 q=p-vec3(0,.2,0);float h=ell(q,vec3(.52,.56,.54));add(r,smax(h,-q.y,.04),hm);add(r,ext(length(q.xz*vec2(1.,.9)-vec2(0,.08))-.6,q.y-.02,.045,.04),hm);add(r,ell(q-vec3(0,.2,0),vec3(.1,.43,.58)),hm);
 add(r,max(ell(p-vec3(0,-1.02,0),vec3(.885,.685,.525)),abs(abs(p.x)-.34)-.075),vm);add(r,length(p-vec3(-.15,.06,.385))-.042,4.);add(r,length(p-vec3(.15,.06,.385))-.042,4.);return r;}
void addw(inout vec2 r,vec2 b){if(b.x<r.x)r=b;}
`;
// parts shared by the boiler, instrument and condensate pictures
window.LIB += `
float star4(vec2 p,float R){vec2 q=abs(p);return max(max(q.x,q.y)-R,R-length(q-vec2(R)));}
float drop2(vec2 p,float R){float h=R*1.75,q=R*.08,b=(R-q)/h,a=sqrt(1.-b*b);p.x=abs(p.x);float k=dot(p,vec2(-b,a));return k<0.?length(p)-R:k>a*h?length(p-vec2(0,h))-q:dot(p,vec2(a,b))-R;}
float drop3(vec3 p,float R){return drop2(vec2(length(p.xz),p.y),R);}
float up2(vec2 p){return min(max(abs(p.x)*.8+p.y*.6-.42,.0-p.y),box2(p-vec2(0,-.2),vec2(.19,.34),.02));}
vec2 boil(vec3 p,float m){vec2 r=vec2(1e3,0);vec3 q=p-vec3(0,-.25,0);add(r,length(vec3(q.x-clamp(q.x,-.5,.5),q.yz))-.5,m);
 for(int i=0;i<2;i++){float x=-1.+float(i)*2.;add(r,cylX(q-vec3(.42*x,0,0),.05,.525,.025),m==3.?1.:3.);add(r,box(p-vec3(.45*x,-.82,0),vec3(.13,.18,.38),.04),4.);}
 add(r,cylY(p-vec3(-.4,.42,0),.4,.13,.02),4.);add(r,cylY(p-vec3(-.4,.8,0),.06,.18,.03),8.);add(r,cylY(p-vec3(.36,.34,0),.12,.09,.02),5.);add(r,cylY(p-vec3(.36,.47,0),.05,.16,.02),4.);
 q=p-vec3(0,-.25,.5);add(r,cylZ(q,.07,.24,.03),4.);add(r,cylZ(q-vec3(0,0,.05),.05,.15,.02),9.);return r;}
void boilAt(inout vec2 r,vec3 p,float x,float z,float s,float m){vec2 b=boil((p-vec3(x,-1.,z))/s+vec3(0,-1.,0),m);b.x*=s;addw(r,b);}
vec2 dial(vec3 g){vec2 r=vec2(1e3,0);float l=length(g.xy);add(r,ext(l-.6,g.z,.17,.07),1.);r.x=max(r.x,-ext(l-.47,g.z-.19,.11,.02));add(r,ext(l-.48,g.z-.04,.07,.01),3.);
 float a=atan(g.x,-g.y),st=.7854;float t=mod(a+st*.5,st)-st*.5;vec2 s=l*vec2(cos(t),sin(t));if(abs(a)>.6)add(r,box(vec3(s-vec2(.38,0),g.z-.11),vec3(.05,.02,.03),.01),4.);
 add(r,cap(g,vec3(-.05,-.05,.17),vec3(.21,.23,.17),.034),8.);add(r,cylZ(g-vec3(0,0,.17),.06,.085,.03),4.);return r;}
void dialAt(inout vec2 r,vec3 p,float s){vec2 b=dial(p/s);b.x*=s;addw(r,b);}
void badge(inout vec2 r,vec3 q,float m){add(r,ext(length(q.xy)-.34-.02*cos(atan(q.y,q.x)*12.),q.z,.09,.045)*.85,m);}
`;
window.FRAG = (map, o) => `#version 300 es
precision highp float; out vec4 O; uniform vec2 R; uniform vec2 J;
const vec3 C=vec3(${o.c}); const vec3 BG=vec3(${o.bg}); const vec3 SC=vec3(${o.sc});
${LIB}
vec2 map(vec3 p){vec2 r=vec2(1e3,0.);${map} return r;}
vec2 scene(vec3 p){vec2 r=map(p);add(r,p.y+1.,99.);return r;}
void mat(float m,out vec3 c,out float ro,out float me,out float em){ro=.32;me=0.;em=0.;
 if(m<1.5)c=C;                                   // 1 category colour
 else if(m<2.5)c=C*.5+vec3(.0,.01,.03);          // 2 category colour, deep
 else if(m<3.5){c=vec3(.93,.94,.96);}            // 3 white
 else if(m<4.5){c=vec3(.055,.085,.16);ro=.35;}   // 4 navy
 else if(m<5.5){c=vec3(.60,.64,.70);ro=.24;me=.75;} // 5 steel
 else if(m<6.5){c=vec3(.90,.43,.20);ro=.24;me=.7;}  // 6 copper
 else if(m<7.5){c=vec3(.98,.62,.04);}            // 7 yellow
 else if(m<8.5){c=vec3(.84,.06,.08);}            // 8 red
 else if(m<9.5){c=vec3(1.,.80,.36);em=1.15;}     // 9 glow
 else if(m<10.5){c=vec3(.05,.55,.30);}           // 10 green
 else if(m<11.5){c=vec3(.86,.43,.23);ro=.55;}    // 11 skin
 else if(m<12.5){c=vec3(.55,.76,.92);ro=.08;}    // 12 glass
 else if(m<13.5){c=vec3(.36,.20,.11);ro=.7;}     // 13 earth
 else if(m<14.5){c=vec3(.26,.30,.37);ro=.4;}     // 14 grey
 else if(m<15.5){c=mix(C,vec3(1.),.55);}         // 15 category colour, light
 else {c=vec3(.07,.30,.72);}                     // 16 blue
}
vec3 nor(vec3 p){vec2 e=vec2(.0012,-.0012);return normalize(e.xyy*scene(p+e.xyy).x+e.yyx*scene(p+e.yyx).x+e.yxy*scene(p+e.yxy).x+e.xxx*scene(p+e.xxx).x);}
float sh(vec3 o,vec3 d,float k){float r=1.,t=.02;for(int i=0;i<48;i++){float h=map(o+d*t).x;r=min(r,.5+.5*h*k/t);if(r<0.)break;t+=clamp(h*.8,.015,.16);if(t>4.5)break;}r=max(r,0.);return r*r*(3.-2.*r);}
float ao(vec3 p,vec3 n){float o=0.,s=1.;for(int i=1;i<=6;i++){float h=.045*float(i);o+=(h-scene(p+n*h).x)*s;s*=.78;}return clamp(1.-1.5*o,0.,1.);}
vec3 env(vec3 d,float ro){float u=smoothstep(-.3,1.,d.y);vec3 c=mix(BG*.55,vec3(1.),u);
 float a=mix(.05,.4,ro);vec2 q=vec2(dot(d,normalize(vec3(-.8,.0,.6))),d.y);float s=smoothstep(.25+a,.25-a,abs(q.x-.35))*smoothstep(.35-a,.35+a,d.y)*smoothstep(.98,.85,d.y);
 return c*.75+s*1.9;}
float isBg;
vec3 shade(vec3 ro3,vec3 rd){isBg=0.;float t=0.;vec2 h=vec2(0.);bool hit=false;for(int i=0;i<150;i++){h=scene(ro3+rd*t);if(h.x<.0006){hit=true;break;}t+=h.x*.85;if(t>14.)break;}
 vec3 p=ro3+rd*t;vec3 L=normalize(vec3(-.55,1.05,.75));
 if(!hit||h.y>98.){isBg=1.;vec3 g=vec3(1.);if(!hit)return g;float s=sh(p+vec3(0,.004,0),L,5.);float a=ao(p,vec3(0,1,0));float f=smoothstep(3.4,1.2,length(p.xz));
   return mix(vec3(1.),mix(mix(vec3(.60),SC,.42),vec3(1.),s)*mix(mix(vec3(.6),SC,.4),vec3(1.),a),f);}
 vec3 n=nor(p),c;float r,me,em;mat(h.y,c,r,me,em);
 float s=sh(p+n*.006,L,9.),a=ao(p,n),nl=max(dot(n,L),0.);vec3 H=normalize(L-rd);float nv=max(dot(n,-rd),.001),nh=max(dot(n,H),0.);
 float al=r*r,D=al*al/(3.14159*pow(nh*nh*(al*al-1.)+1.,2.));vec3 F0=mix(vec3(.045),c,me);vec3 F=F0+(1.-F0)*pow(1.-nv,5.);
 vec3 dif=c*(1.-me*.8);vec3 col=dif*nl*s*1.95*vec3(1.,.97,.92);
 col+=dif*mix(BG*.42,vec3(.95,.98,1.05),.5+.5*n.y)*.62*a;
 col+=dif*max(dot(n,normalize(vec3(.9,.15,.35))),0.)*.28*a;
 col+=F0*D*nl*s*.55*3.; vec3 E=env(reflect(rd,n),r);col+=E*F*(me>.1?1.:.75)*mix(.45,1.,a)*(1.-r*.45);
 col=mix(col,c*(1.05+.35*nv),clamp(em,0.,1.));return col;}
void main(){vec2 u=(gl_FragCoord.xy+J-.5*R)/R.y*2.;float ya=${o.yaw},pi=${o.pitch};vec3 f=-vec3(sin(ya)*cos(pi),sin(pi),cos(ya)*cos(pi));
 vec3 r=normalize(cross(f,vec3(0,1,0))),up=cross(r,f);float z=${o.zoom};vec3 ta=vec3(${o.at});
 vec3 ro=ta-f*7.+(r*u.x+up*u.y)*z*.72;vec3 rd=normalize(f+(r*u.x+up*u.y)*z*.075);
 vec3 c=shade(ro,rd);if(isBg>.5){vec2 k=gl_FragCoord.xy/R;${o.clear ? 'float dk=clamp(1.-dot(c,vec3(.333)),0.,1.)*.75;vec2 ed=min(k,1.-k);dk*=smoothstep(0.,.16,min(ed.x,ed.y));O=vec4(SC*.22*dk,dk);return;' : ''}vec3 b=mix(SC,vec3(1.),mix(.70,.86,smoothstep(0.,1.,k.y*.75+(1.-k.x)*.25)));O=vec4(b*c,1.);return;}c=min(c,vec3(8.));vec3 x=c*.92;c=(x*(1.15*x+.04))/(x*(1.02*x+.42)+.09)*1.0;c=mix(x,c,.35);
 O=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1.);}`;
const hex = h => [1, 3, 5].map(i => Math.pow(parseInt(h.slice(i, i + 2), 16) / 255, 2.2));
window.renderLogo = async (name, S = 512, AA = 3) => {
  const L = LOGOS[name], cat = CATS[L.cat], col = hex(cat), W = 1 - (L.tint ?? .2);
  const v = a => a.map(x => (+x).toFixed(4)).join(',');
  const o = { clear: L.clear, sc: v([1, 3, 5].map(i => parseInt(cat.slice(i, i + 2), 16) / 255)), c: v(col), bg: v(col.map(x => x * (1 - W) + W * .96)), yaw: (L.yaw ?? .5).toFixed(3), pitch: (L.pitch ?? .32).toFixed(3), zoom: (L.zoom ?? 1.0).toFixed(3), at: v(L.at ?? [0, 0, 0]) };
  const cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('webgl2', { preserveDrawingBuffer: true });
  const sh = (t, s) => { const x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) throw Error(name + ': ' + g.getShaderInfoLog(x).slice(0, 400)); return x; };
  const P = g.createProgram(); g.attachShader(P, sh(g.VERTEX_SHADER, '#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}')); g.attachShader(P, sh(g.FRAGMENT_SHADER, FRAG(L.map, o))); g.linkProgram(P);
  if (!g.getProgramParameter(P, g.LINK_STATUS)) throw Error(name + ' link ' + g.getProgramInfoLog(P)); g.useProgram(P);
  g.uniform2f(g.getUniformLocation(P, 'R'), S, S); g.enable(g.SCISSOR_TEST);
  const acc = new Float32Array(S * S * 4), buf = new Uint8Array(S * S * 4), T = S / 4;
  for (let i = 0; i < AA * AA; i++) { g.uniform2f(g.getUniformLocation(P, 'J'), (i % AA + .5) / AA - .5, ((i / AA | 0) + .5) / AA - .5);
    for (let y = 0; y < S; y += T) for (let x = 0; x < S; x += T) { g.scissor(x, y, T, T); g.drawArrays(g.TRIANGLES, 0, 3); }
    g.readPixels(0, 0, S, S, g.RGBA, g.UNSIGNED_BYTE, buf); for (let k = 0; k < buf.length; k++) acc[k] += buf[k]; }
  const c2 = document.createElement('canvas'); c2.width = c2.height = S; const x2 = c2.getContext('2d'), im = x2.createImageData(S, S);
  for (let y = 0; y < S; y++) for (let k = 0; k < S * 4; k++) im.data[y * S * 4 + k] = acc[(S - 1 - y) * S * 4 + k] / (AA * AA) + .5;
  if (L.clear) for (let k = 0; k < im.data.length; k += 4) { const a = im.data[k + 3] / 255; if (a) for (let j = 0; j < 3; j++) im.data[k + j] = Math.min(255, im.data[k + j] / a); } // edges were averaged with see-through
  x2.putImageData(im, 0, 0); g.getExtension('WEBGL_lose_context')?.loseContext(); return c2;
};
