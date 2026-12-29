window.CATS = { civil: '#b45309', elec: '#f59e0b', hvac: '#06b6d4', inst: '#8b5cf6', maint: '#10b981', man: '#64748b', mech: '#3b82f6', proj: '#6366f1', test: '#ec4899', weld: '#ef4444', custom: '#00549a', bclean: '#06b6d4', bassess: '#0369a1', instr: '#8b5cf6', repair: '#ef4444', beng: '#f59e0b', cond: '#10b981', water: '#3b82f6' };
const F = { yaw: .38, pitch: .16 };
window.LOGOS = {
'logo-elec': { cat: 'elec', ...F, map: `
  vec3 q=p;q.z+=.28;add(r,ext(length(q.xy)-.88,q.z,.13,.07),4.);add(r,tor(q-vec3(0,0,.1),.8,.055),3.);
  q=p-vec3(0,0,.16);add(r,ext(bolt2(q.xy/.98)*.98-.02,q.z,.2,.085),1.);` },
'logo-mech': { cat: 'mech', ...F, map: `
  vec3 q=p-vec3(-.3,.2,0);q.xy*=rot(.1);float d=gear2(q.xy,.55,9.,.115,.2);d=max(d,.24-length(q.xy));add(r,ext(d,q.z,.22,.05),1.);add(r,ext(abs(length(q.xy)-.3)-.055,q.z,.27,.03),3.);
  q=p-vec3(.56,-.5,.06);q.xy*=rot(.3);d=gear2(q.xy,.3,7.,.09,.16);d=max(d,.13-length(q.xy));add(r,ext(d,q.z,.2,.045),4.);add(r,ext(abs(length(q.xy)-.17)-.035,q.z,.24,.02),5.);` },
'logo-weld': { cat: 'weld', yaw: .45, pitch: .3, map: `
  vec3 q=p-vec3(.38,-.38,0);vec2 a=q.xy;float d=a.x<0.&&a.y>0.?length(vec2(length(a)-.62,q.z))-.3:1e3;add(r,d,1.);
  add(r,cylY(p-vec3(-.24,-.55,0),.19,.3,.02),1.);add(r,cylX(p-vec3(.55,.24,0),.19,.3,.02),1.);
  add(r,cylY(p-vec3(-.24,-.86,0),.13,.5,.04),5.);add(r,cylX(p-vec3(.8,.24,0),.12,.5,.04),5.);
  q=p-vec3(-.24,-.7,0);q.xz=pol(q.xz,6.);add(r,cylY(q-vec3(.41,0,0),.07,.062,.02),4.);
  q=p-vec3(.66,.24,0);q.yz=pol(q.yz,6.);add(r,cylX(q-vec3(0,.41,0),.07,.062,.02),4.);
  q=p-vec3(-.06,.13,0);q.xy*=rot(-.785);add(r,length(vec2(length(q.yz)-.0,0.))*0.+length(vec2(length(q.yz)-.31,q.x))-.045,9.);` },
'logo-hvac': { cat: 'hvac', ...F, map: `
  vec3 q=p;q.xy*=rot(.26);vec2 s=pol(q.yx,6.);s.y=abs(s.y);float d=seg(s,vec2(0),vec2(.88,0));d=min(d,seg(s,vec2(.42,0),vec2(.62,.22)));d=min(d,seg(s,vec2(.66,0),vec2(.8,.16)));
  add(r,ext(d-.085,q.z,.15,.075),1.);s=pol(q.xy,6.);add(r,ext(max(dot(abs(q.xy),vec2(.866,.5)),abs(q.y))-.24,q.z,.22,.06),3.);` },
'logo-inst': { cat: 'inst', ...F, map: `
  float l=length(p.xy);add(r,ext(l-.9,p.z,.2,.08),1.);r.x=max(r.x,-ext(l-.73,p.z-.22,.12,.02));add(r,ext(l-.74,p.z-.06,.07,.01),3.);
  vec3 q=p-vec3(0,0,.13);float a=atan(q.x,-q.y);vec2 k=vec2(cos(a),0);float st=.5236;float t=mod(a+st*.5+3.14159*0.,st)-st*.5;vec2 s=l*vec2(cos(t),sin(t));if(abs(a)>.7)add(r,box(vec3(s-vec2(.6,0),q.z),vec3(.065,.022,.03),.01),4.);
  if(a<-1.4||a>1e2)add(r,1e3,1.);
  add(r,cap(p,vec3(-.1,-.09,.2),vec3(.36,.36,.2),.042),8.);add(r,cylZ(p-vec3(0,0,.2),.075,.115,.03),4.);
  add(r,cylY(p-vec3(0,-.93,0),.1,.17,.03),5.);` },
'logo-maint': { cat: 'maint', ...F, map: `
  vec3 q=p;q.z-=.1;q.xy*=rot(-.785);float d=box2(q.xy-vec2(0,-.12),vec2(.13,.72),.1);d=smin(d,length(q.xy-vec2(0,.7))-.33,.12);d=max(d,-box2(q.xy-vec2(0,.95),vec2(.135,.27),.03));d=smin(d,length(q.xy-vec2(0,-.8))-.24,.1);d=max(d,.115-length(q.xy-vec2(0,-.8)));add(r,ext(d,q.z,.11,.045),5.);
  q=p;q.z+=.18;q.xy*=rot(.785);add(r,cylY(q-vec3(0,.42,0),.4,.07,.02),14.);add(r,box(q-vec3(0,.92,0),vec3(.12,.12,.035),.02),14.);
  vec3 w=q-vec3(0,-.55,0);float g=.018*cos(atan(w.x,w.z)*6.);add(r,cylY(w,.42,.2-g,.11)*.8,1.);add(r,cylY(q-vec3(0,-.08,0),.06,.15,.03),4.);` },
'logo-civil': { cat: 'civil', yaw: .5, pitch: .24, map: `
  for(int j=0;j<4;j++){float y=-.8+float(j)*.38;float o=mod(float(j),2.)*.3;for(int i=-2;i<=1;i++){float x=float(i)*.6+.3+o-.15*1.;if(j==3&&i>-1)continue;if(j==2&&i>0)continue;float x0=max(x-.28,-.95),x1=min(x+.28,.95);if(x1-x0<.12)continue;add(r,box(p-vec3((x0+x1)*.5,y,-.1),vec3((x1-x0)*.5,.165,.3),.04),mod(float(i+j),3.)==0.?15.:1.);}}
  add(r,box(p-vec3(0,-.42,-.1),vec3(.9,.55,.25),.02),3.);
  vec3 q=p-vec3(.48,.42,.1);q.xy*=rot(-.6);q.y-=.0;vec2 t=vec2(abs(q.x),q.y+.52);float d=max(dot(t,normalize(vec2(.62,-.0))-vec2(0,0))-.3*(clamp(t.y/.6,0.,1.)),abs(q.y+.2)-.32);add(r,ext(d*.8,q.z,.035,.015),5.);
  add(r,cap(q,vec3(0,.1,0),vec3(0,.3,.08),.045),5.);add(r,cap(q,vec3(0,.36,.08),vec3(0,.72,.08),.1),4.);` },
'logo-man': { cat: 'man', yaw: .4, pitch: .12, map: `
  float d=ell(p-vec3(0,-1.02,0),vec3(.86,.66,.5));add(r,max(d,-p.y-1.),16.);add(r,cylY(p-vec3(0,-.36,0),.16,.19,.03),11.);
  add(r,ell(p-vec3(0,.06,0),vec3(.4,.46,.41)),11.);
  vec3 q=p-vec3(0,.2,0);float h=max(ell(q,vec3(.52,.56,.54)),-q.y);add(r,smax(h,-q.y,.04),7.);add(r,box(q-vec3(0,.02,.0),vec3(.0),.0)+0.,7.);
  float b=ext(length(q.xz*vec2(1.,.9)-vec2(0,.08))-.6,q.y-.02,.045,.04);add(r,b,7.);add(r,ell(q-vec3(0,.2,0),vec3(.1,.43,.58)),7.);
  float v=abs(abs(p.x)-.34)-.075;add(r,max(ell(p-vec3(0,-1.02,0),vec3(.885,.685,.525)),v),7.);
  add(r,length(p-vec3(-.15,.06,.385))-.042,4.);add(r,length(p-vec3(.15,.06,.385))-.042,4.);` },
'logo-proj': { cat: 'proj', yaw: .55, pitch: .36, zoom: 1.17, at: [0, -.04, 0], map: `
  vec3 q=p-vec3(.05,-.62,.05);add(r,box(q,vec3(.86,.38,.52),.03),3.);
  for(int i=0;i<3;i++){vec3 w=p-vec3(-.53+float(i)*.573,-.24,.05);float d=max(max(w.x-.285,-w.x-.285),max(-w.y,(w.y-.2-w.x*.62)*.85));add(r,ext(d+.01,w.z,.52,.03),1.);}
  for(int i=0;i<3;i++)add(r,box(p-vec3(-.48+float(i)*.36,-.55,.57),vec3(.12,.11,.03),.02),12.);add(r,box(p-vec3(.62,-.7,.57),vec3(.17,.28,.03),.02),4.);
  add(r,coneY(p-vec3(-.6,.32,-.25),.62,.17,.12,.03),1.);add(r,cylY(p-vec3(-.6,.76,-.25),.07,.145,.02),3.);add(r,coneY(p-vec3(-.15,.2,-.25),.5,.16,.115,.03),1.);add(r,cylY(p-vec3(-.15,.52,-.25),.07,.14,.02),3.);` },
'logo-test': { cat: 'test', ...F, map: `
  vec3 q=p-vec3(-.17,.2,0);add(r,ext(abs(length(q.xy)-.6)-.1,q.z,.15,.07),1.);add(r,ext(length(q.xy)-.55,q.z,.035,.01),12.);
  float d=min(seg(q.xy,vec2(-.24,-.0),vec2(-.06,-.19)),seg(q.xy,vec2(-.06,-.19),vec2(.27,.2)));add(r,ext(d-.075,q.z-.06,.07,.04),3.);
  q=p;add(r,cap(q,vec3(.3,-.28,0),vec3(.42,-.4,0),.09),5.);add(r,cap(q,vec3(.5,-.48,0),vec3(.82,-.8,0),.155),4.);` },
'logo-custom': { cat: 'custom', ...F, map: `
  vec2 s=p.xy-vec2(0,.12);float d=box2(s,vec2(.92,.66),.32);vec2 t=p.xy-vec2(-.42,-.62);d=smin(d,max(max(-t.x-.12,t.y-.2),dot(t,normalize(vec2(1.,-1.)))-.17),.06);add(r,ext(d,p.z,.2,.09),1.);
  for(int i=-1;i<2;i++)add(r,ell(p-vec3(float(i)*.4,.12,.2),vec3(.13,.13,.09)),i==1?7.:3.);` },
'svc-elec-cable': { cat: 'elec', yaw: .62, pitch: .42, at: [0, -.45, 0], map: `
  for(int i=0;i<3;i++){vec3 q=p-(i==0?vec3(-.42,-.68,0):i==1?vec3(.42,-.68,.0):vec3(0,-.02,0));float z=i==2?-.12:i==0?.12:0.;q.z-=z;
   add(r,cylZ(q-vec3(0,0,-.75),1.1,.39,.05),i==0?1.:i==1?4.:8.);add(r,cylZ(q-vec3(0,0,.4),.2,.29,.03),3.);
   vec2 l=q.xy;vec2 g=pol(l,6.)-vec2(.165,0);add(r,ext(min(length(g),length(l))-.08,q.z-.62,.2,.025),6.);}` },
'svc-elec-earth': { cat: 'elec', yaw: .5, pitch: .3, map: `
  add(r,box(p-vec3(0,-.78,0),vec3(.82,.2,.6),.09),13.);add(r,box(p-vec3(0,-.56,0),vec3(.84,.06,.62),.05),10.);
  add(r,cylY(p-vec3(-.45,.05,0),.68,.075,.03),6.);add(r,cylY(p-vec3(-.45,-.42,0),.09,.16,.03),5.);add(r,length(p-vec3(-.45,.78,0))-.13,6.);
  vec3 q=p-vec3(.3,.18,.1);add(r,ext(bolt2(q.xy/.62)*.62-.02,q.z,.13,.055),1.);
  add(r,cap(p,vec3(-.45,-.2,.0),vec3(-.45,-.2,.0),.12),5.);` },
'svc-elec-light': { cat: 'elec', yaw: .5, pitch: -.04, zoom: 1.0, at: [0, .14, 0], map: `
  add(r,cylY(p-vec3(0,1.25,0),.55,.045,.01),4.);add(r,cylY(p-vec3(0,.66,0),.17,.2,.05),4.);
  vec3 q=p-vec3(0,.12,0);float R=mix(.86,.24,smoothstep(-.42,.42,q.y));float d=(length(q.xz)-R)*.62;d=smax(d,abs(q.y)-.4,.04);d=max(d,-max((length(q.xz)-R+.07)*.62,q.y-.3));add(r,d,1.);
  add(r,tor((p-vec3(0,-.29,0)).xzy,.86,.055),3.);add(r,ell(p-vec3(0,-.27,0),vec3(.5,.3,.5)),9.);` },
'svc-elec-motor': { cat: 'elec', yaw: .72, pitch: .3, map: `
  vec3 q=p-vec3(0,-.05,-.1);float l=length(q.xy);float d=ext(l-.5,q.z,.58,.05);vec2 s=pol(q.xy,20.);d=min(d,box(vec3(s-vec2(.54,0),q.z),vec3(.1,.028,.5),.02));add(r,d,1.);
  add(r,cylZ(q-vec3(0,0,.62),.1,.63,.06),4.);add(r,cylZ(q-vec3(0,0,-.62),.12,.62,.06),4.);add(r,cylZ(q-vec3(0,0,.76),.1,.27,.04),5.);add(r,cylZ(q-vec3(0,0,1.),.28,.1,.03),5.);
  add(r,box(q-vec3(.0,.7,.05),vec3(.27,.15,.3),.05),3.);
  add(r,box(q-vec3(0,-.82,0),vec3(.68,.09,.46),.04),4.);add(r,box(q-vec3(0,-.62,0),vec3(.4,.2,.4),.04),4.);` },
'svc-elec-panel': { cat: 'elec', yaw: .5, pitch: .2, map: `
  add(r,box(p-vec3(0,0,-.12),vec3(.72,.98,.34),.07),1.);add(r,box(p-vec3(0,0,.2),vec3(.6,.86,.04),.05),3.);
  for(int i=0;i<2;i++){vec3 q=p-vec3(-.27+float(i)*.54,.5,.25);add(r,cylZ(q,.05,.2,.03),4.);add(r,cylZ(q,.06,.145,.01),3.);add(r,cap(q,vec3(0,-.04,.07),vec3(.07,.07,.07),.018),8.);}
  for(int i=0;i<3;i++){vec3 q=p-vec3(-.36+float(i)*.36,-.12,.25);add(r,box(q,vec3(.13,.23,.045),.03),4.);add(r,box(q-vec3(0,i==1?-.07:.07,.05),vec3(.06,.09,.06),.03),i==1?8.:7.);}
  for(int i=0;i<3;i++)add(r,ell(p-vec3(-.36+float(i)*.36,-.6,.25),vec3(.075,.075,.06)),i==0?8.:i==1?7.:10.);` },
'svc-elec-trafo': { cat: 'elec', yaw: .5, pitch: .3, map: `
  add(r,box(p-vec3(0,-.4,0),vec3(.62,.44,.36),.05),1.);add(r,box(p-vec3(0,.08,0),vec3(.68,.06,.42),.03),4.);add(r,box(p-vec3(0,-.91,0),vec3(.7,.08,.42),.03),4.);
  vec3 q=p-vec3(0,-.4,.46);float k=clamp(floor(q.x/.17+.5),-3.,3.);q.x-=k*.17;add(r,box(q,vec3(.042,.36,.13),.03),1.);
  for(int i=0;i<3;i++){vec3 w=p-vec3(-.42+float(i)*.42,.42,0);float y=w.y;float R=.085+.06*pow(.5+.5*cos(y*26.),2.)-.03*(y+.3);add(r,ext((length(w.xz)-R)*.6,y,.3,.02),3.);add(r,cylY(w-vec3(0,.36,0),.09,.055,.02),6.);add(r,length(w-vec3(0,.47,0))-.075,6.);}` },

'svc-civil-floor': { cat: 'civil', yaw: .6, pitch: .55, at: [0, -.55, 0], zoom: 0.97, map: `
  vec3 q=p-vec3(0,-.82,0);vec2 k=clamp(floor(q.xz/.6+.5),-1.,1.);vec3 w=q;w.xz-=k*.6;bool pt=k.x>.5&&k.y>-.5;if(!(k.x>.5&&k.y>.5))add(r,box(w,vec3(.285,.16,.285),.04),mod(k.x+k.y,2.)==0.?1.:15.);
  add(r,box(q-vec3(0,-.08,0),vec3(.88,.09,.88),.03),14.);add(r,box(q-vec3(.6,.03,.6),vec3(.27,.07,.27),.03),3.);
  q=p-vec3(.28,-.42,.3);q.xz*=rot(-.5);add(r,box(q-vec3(0,-.16,0),vec3(.5,.035,.2),.02),5.);add(r,cap(q,vec3(-.2,-.12,0),vec3(-.2,.12,0),.04),5.);add(r,cap(q,vec3(.2,-.12,0),vec3(.2,.12,0),.04),5.);add(r,cap(q,vec3(-.32,.16,0),vec3(.32,.16,0),.1),4.);` },
'svc-civil-found': { cat: 'civil', yaw: .6, pitch: .4, zoom: 1.2, at: [0, -.2, 0], map: `
  add(r,box(p-vec3(0,-.83,0),vec3(.92,.17,.92),.05),1.);add(r,box(p-vec3(0,-.52,0),vec3(.68,.16,.68),.05),15.);add(r,box(p-vec3(0,-.12,0),vec3(.44,.28,.44),.05),3.);
  vec3 q=p-vec3(0,.36,0);vec2 k=clamp(floor(q.xz/.27+.5),-1.,1.);vec3 w=q;w.xz-=k*.27;if(abs(k.x)+abs(k.y)>.5){add(r,cylY(w,.34,.048,.015),4.);}
  add(r,box(q-vec3(0,.1,.27),vec3(.36,.028,.028),.02),5.);add(r,box(q-vec3(0,.1,-.27),vec3(.36,.028,.028),.02),5.);add(r,box(q-vec3(.27,.1,0),vec3(.028,.028,.36),.02),5.);add(r,box(q-vec3(-.27,.1,0),vec3(.028,.028,.36),.02),5.);` },
'svc-civil-insul': { cat: 'civil', yaw: .55, pitch: .35, at: [0, -.35, 0], map: `
  vec3 q=p-vec3(0,-.3,0);add(r,cylX(q,2.2,.27,.03),5.);add(r,cylX(q-vec3(-.75,0,0),1.2,.56,.08),1.);add(r,cylX(q-vec3(.42,0,0),.2,.43,.05),7.);
  for(int i=0;i<3;i++)add(r,cylX(q-vec3(-.86+float(i)*.5,0,0),.055,.6,.03),3.);add(r,cylX(q-vec3(.92,0,0),.07,.42,.03),4.);
  for(int i=0;i<2;i++)add(r,box(p-vec3(-.62+float(i)*.5,-.92,0),vec3(.09,.09,.42),.03),4.);` },
'svc-civil-paint': { cat: 'civil', yaw: .45, pitch: .34, at: [.05, -.15, 0], map: `
  vec3 q=p-vec3(-.25,-.5,0);float R=.52+.05*q.y;float d=ext((length(q.xz)-R),q.y,.5,.04);d=max(d,-ext(length(q.xz)-R+.06,q.y-.4,.4,.01));add(r,d,3.);add(r,cylY(q-vec3(0,.2,0),.14,.47,.02),1.);add(r,tor((q-vec3(0,.49,0)).xzy,.545,.035),5.);
  float a=atan(q.x,q.z);float l=.16+.2*(.5+.5*cos(a*4.+.6));add(r,max(abs(length(q.xz)-.56)-.035,abs(q.y-.48+l*.5)-l*.5)*.6-.012,1.);
  q=p-vec3(.52,-.02,.45);q.xy*=rot(-.38);add(r,box(q-vec3(0,-.5,0),vec3(.24,.24,.075),.05),1.);add(r,box(q-vec3(0,-.2,0),vec3(.26,.12,.09),.02),5.);add(r,box(q-vec3(0,.02,0),vec3(.2,.14,.075),.06),4.);add(r,cap(q,vec3(0,.1,0),vec3(0,.72,0),.09),4.);` },
'svc-hvac-chiller': { cat: 'hvac', yaw: .5, pitch: .26, at: [0, -.1, 0], zoom: 1.06, map: `
  add(r,box(p-vec3(0,-.1,-.1),vec3(.98,.72,.4),.09),3.);add(r,box(p-vec3(-.55,-.89,-.1),vec3(.14,.1,.36),.03),4.);add(r,box(p-vec3(.55,-.89,-.1),vec3(.14,.1,.36),.03),4.);
  vec3 q=p-vec3(-.26,-.1,.3);float l=length(q.xy);add(r,cylZ(q,.045,.6,.02),4.);add(r,tor(q-vec3(0,0,.05),.58,.055),1.);
  vec2 s=pol(q.xy,5.);float a=atan(q.y,q.x);vec3 w=q-vec3(0,0,.07);w.xy*=rot(l*.9);s=pol(w.xy,5.);add(r,ext(length((s-vec2(.29,0))*vec2(1.,1.7))-.25,w.z,.03,.02)*.6,1.);add(r,cylZ(q-vec3(0,0,.08),.07,.13,.04),3.);
  for(int i=0;i<5;i++)add(r,box(p-vec3(.67,.28-float(i)*.17,.31),vec3(.2,.045,.035),.025),1.);` },
'svc-hvac-cold': { cat: 'hvac', yaw: .42, pitch: .26, zoom: 1.16, at: [.14, -.05, 0], map: `
  float d=box(p-vec3(-.1,-.05,-.2),vec3(.78,.93,.5),.08);d=max(d,-box(p-vec3(-.1,-.05,.25),vec3(.62,.77,.75),.05));add(r,d,1.);add(r,box(p-vec3(-.1,-.05,-.6),vec3(.7,.85,.06),.02),3.);
  for(int i=0;i<2;i++){add(r,box(p-vec3(-.1,-.32+float(i)*.0-.05,-.2),vec3(.62,.035,.36),.015),5.);}
  add(r,box(p-vec3(-.34,-.18,-.2),vec3(.17,.17,.2),.04),7.);add(r,box(p-vec3(.1,-.22,-.2),vec3(.2,.13,.2),.04),16.);add(r,box(p-vec3(-.18,-.65,-.15),vec3(.26,.17,.25),.04),6.);
  add(r,ext(snow((p.xy-vec2(-.1,.4))/.3)*.3-.03,p.z+.46,.05,.02),1.);
  vec3 q=p-vec3(.72,-.05,.3);q.xz*=rot(-1.05);q.x-=.62;add(r,box(q,vec3(.62,.93,.07),.05),3.);add(r,box(q-vec3(0,0,.05),vec3(.46,.76,.05),.04),15.);add(r,cap(q,vec3(.48,-.14,.16),vec3(.48,.14,.16),.045),4.);` },
'svc-hvac-duct': { cat: 'hvac', yaw: .55, pitch: .28, zoom: 1.08, map: `
  vec3 q=p;float f=box(q-vec3(0,0,.1),vec3(.88,.88,.16),.08);float l=length(q.xy);f=max(f,-(l-.72));add(r,f,1.);add(r,ext(abs(l-.74)-.04,q.z-.24,.06,.03),3.);
  float t=ext(abs(l-.77)-.05,q.z+.5,.5,.02);add(r,t,5.);add(r,ext(abs(l-.82)-.05,q.z+.95,.05,.02),4.);
  vec3 w=q-vec3(0,0,.1);w.xy*=rot(l*.9+.3);vec2 s=pol(w.xy,6.);w.z+=s.y*.45;add(r,ext(length((s-vec2(.42,0))*vec2(1.,1.55))-.29,w.z,.028,.02)*.55,3.);add(r,cylZ(q-vec3(0,0,.14),.13,.17,.06),4.);
  add(r,cylZ(q-vec3(0,0,-.35),.03,.7,.01),2.);` },
'svc-inst-cal': { cat: 'inst', ...F, zoom: 1.0, map: `
  vec3 g=p-vec3(-.12,.16,0);float l=length(g.xy);add(r,ext(l-.76,g.z,.19,.08),1.);r.x=max(r.x,-ext(l-.61,g.z-.21,.12,.02));add(r,ext(l-.62,g.z-.05,.07,.01),3.);
  float a=atan(g.x,-g.y),st=.5236;float t=mod(a+st*.5,st)-st*.5;vec2 s=l*vec2(cos(t),sin(t));if(abs(a)>.7)add(r,box(vec3(s-vec2(.49,0),g.z-.12),vec3(.055,.02,.03),.01),4.);
  add(r,cap(g,vec3(.08,-.07,.19),vec3(-.28,.28,.19),.036),8.);add(r,cylZ(g-vec3(0,0,.19),.07,.1,.03),4.);add(r,cylY(p-vec3(-.12,-.72,0),.13,.13,.02),5.);add(r,cylY(p-vec3(-.12,-.9,0),.1,.22,.03),4.);
  vec3 q=p-vec3(.56,-.5,.3);vec2 e=pol(q.xy,12.);add(r,ext(length(q.xy)-.4-.025*cos(atan(q.y,q.x)*12.),q.z,.1,.05)*.85,10.);add(r,ext(chk(q.xy/.78)*.78-.055,q.z-.1,.05,.03),3.);` },
'svc-inst-panel': { cat: 'inst', yaw: .5, pitch: .3, at: [0, -.05, 0], zoom: 1.06, map: `
  add(r,box(p-vec3(0,-.62,-.05),vec3(.8,.4,.42),.06),1.);vec3 q=p-vec3(0,-.1,.16);q.yz*=rot(.95);add(r,box(q,vec3(.9,.46,.1),.05),3.);
  for(int i=0;i<4;i++){vec3 w=q-vec3(-.6+float(i)*.26,-.2,.13);add(r,cylZ(w,.06,.09,.03),i==0?8.:i==1?7.:i==2?10.:16.);}for(int i=0;i<3;i++){vec3 w=q-vec3(-.6+float(i)*.26,.16,.12);add(r,box(w,vec3(.09,.12,.025),.02),4.);add(r,box(w-vec3(0,i==1?-.04:.04,.05),vec3(.05,.05,.04),.02),1.);}
  add(r,cylZ(q-vec3(.55,-.0,.13),.07,.2,.04),4.);add(r,box(q-vec3(.55,.0,.22),vec3(.04,.17,.05),.03),8.);
  q=p-vec3(0,.52,-.3);q.yz*=rot(.12);add(r,box(q,vec3(.86,.46,.08),.06),4.);add(r,box(q-vec3(0,0,.07),vec3(.76,.36,.02),.015),12.);
  for(int i=0;i<5;i++){float h=.08+.05*mod(float(i)*2.3,4.);add(r,box(q-vec3(-.54+float(i)*.17,-.27+h,.1),vec3(.055,h,.02),.015),i==3?7.:1.);}add(r,cylZ(q-vec3(.52,.03,.1),.02,.17,.01),3.);` },
'svc-inst-plc': { cat: 'inst', yaw: .5, pitch: .28, zoom: 1.08, map: `
  add(r,box(p-vec3(0,0,-.36),vec3(1.05,.2,.05),.02),5.);
  for(int i=0;i<4;i++){float x=-.72+float(i)*.48;vec3 q=p-vec3(x,0,-.02);add(r,box(q,vec3(.225,.78,.34),.05),i==0?1.:3.);add(r,box(q-vec3(0,.3,.34),vec3(.15,.3,.03),.02),4.);add(r,box(q-vec3(0,-.42,.34),vec3(.15,.24,.03),.02),i==0?4.:14.);
   for(int j=0;j<3;j++){add(r,cylZ(q-vec3(-.06,.46-float(j)*.16,.37),.025,.042,.015),mod(float(i+j),3.)<1.?10.:mod(float(i*2+j),4.)<1.?8.:7.);}
   for(int j=0;j<3;j++)add(r,box(q-vec3(0,-.27-float(j)*.14,.375),vec3(.09,.035,.02),.012),i==0?1.:5.);}
  add(r,box(p-vec3(0,-.88,0),vec3(1.,.09,.36),.04),4.);` },
'svc-inst-valve': { cat: 'inst', yaw: .45, pitch: .24, map: `
  float d=ell(p-vec3(0,-.52,0),vec3(.42,.36,.36));d=smin(d,cylX(p-vec3(0,-.52,0),.72,.22,.02),.1);add(r,d,1.);add(r,cylX(p-vec3(-.8,-.52,0),.1,.42,.04),5.);add(r,cylX(p-vec3(.8,-.52,0),.1,.42,.04),5.);
  vec3 q=p-vec3(0,-.52,0);q.yz=pol(q.yz,6.);q.x=abs(q.x);add(r,cylX(q-vec3(.72,.32,0),.06,.055,.02),4.);
  add(r,cylY(p-vec3(0,-.14,0),.07,.27,.03),4.);add(r,cylY(p-vec3(0,.1,0),.3,.05,.01),5.);vec3 w=p;w.x=abs(w.x);add(r,cap(w,vec3(.2,-.12,0),vec3(.2,.34,0),.05),4.);
  q=p-vec3(0,.52,0);d=ell(q-vec3(0,.02,0),vec3(.6,.4,.6));d=smax(d,-q.y-.12,.05);add(r,d,1.);add(r,cylY(q-vec3(0,-.05,0),.055,.68,.03),3.);add(r,cylY(q-vec3(0,.43,0),.08,.1,.03),5.);` },
'svc-maint-amc': { cat: 'maint', ...F, map: `
  vec3 q=p-vec3(-.18,.08,-.1);add(r,box(q,vec3(.68,.9,.09),.07),3.);add(r,box(q-vec3(-.14,.58,.1),vec3(.38,.07,.03),.025),4.);for(int i=0;i<3;i++)add(r,box(q-vec3(i==2?-.25:-.06,.28-float(i)*.24,.1),vec3(i==2?.27:.46,.05,.025),.02),15.);
  q=p-vec3(.42,-.38,.2);add(r,ext(shield(q.xy/.8)*.8,q.z,.13,.06),1.);add(r,ext(chk((q.xy-vec2(0,.02))/1.)-.075,q.z-.13,.06,.035),3.);` },
'svc-maint-breakdown': { cat: 'maint', yaw: .42, pitch: .26, at: [0, -.12, 0], map: `
  add(r,cylY(p-vec3(-.12,-.86,-.1),.14,.72,.05),4.);add(r,cylY(p-vec3(-.12,-.66,-.1),.08,.6,.03),5.);
  vec3 q=p-vec3(-.12,-.6,-.1);float d=length(vec3(q.x,q.y-min(max(q.y,0.),.45),q.z))-.5;d=smax(d,-q.y,.03);add(r,d,8.);add(r,box(q-vec3(-.17,.42,.46),vec3(.05,.2,.03),.03),3.);
  for(int i=0;i<5;i++){float a=-1.15+float(i)*.575;vec2 e=vec2(sin(a),cos(a));add(r,cap(q,vec3(e*.72+vec2(0,.45),0.),vec3(e*.92+vec2(0,.45),0.),.06),7.);}
  q=p-vec3(.52,-.42,.55);q.xy*=rot(-.55);add(r,ext(wrench(q.xy/.6)*.6,q.z,.09,.035),1.);` },
'svc-maint-pm': { cat: 'maint', ...F, map: `
  add(r,box(p-vec3(0,-.04,0),vec3(.86,.82,.14),.12),3.);float d=box(p-vec3(0,-.04,0),vec3(.875,.835,.155),.12);add(r,max(d,.44-p.y),1.);
  for(int i=0;i<2;i++)add(r,cap(p,vec3(-.42+float(i)*.84,.62,.12),vec3(-.42+float(i)*.84,.95,.12),.075),4.);
  for(int j=0;j<3;j++)for(int i=0;i<4;i++){if(j>0&&i>1)continue;add(r,box(p-vec3(-.57+float(i)*.38,.2-float(j)*.34,.14),vec3(.115,.105,.03),.03),(i+j)==1?1.:15.);}
  vec3 q=p-vec3(.42,-.42,.24);add(r,ext(gear2(q.xy,.36,9.,.075,.12),q.z,.1,.04),10.);add(r,ext(chk(q.xy/.75)*.75-.055,q.z-.1,.05,.03),3.);` },
'svc-maint-shutdown': { cat: 'maint', yaw: .42, pitch: .34, at: [0, -.05, 0], map: `
  vec3 q=p-vec3(0,-.05,0);add(r,box(q,vec3(.92,.92,.2),.26),4.);float l=length(q.xy);add(r,cylZ(q-vec3(0,0,.2),.1,.74,.05),3.);add(r,cylZ(q-vec3(0,0,.32),.1,.62,.07),1.);
  float a=abs(atan(q.x,q.y));float d=abs(length(q.xy)-.32)-.06;d=a<.55?min(length(vec2(abs(q.x),q.y)-.32*vec2(sin(.55),cos(.55)))-.06,1e3):d;add(r,ext(d,q.z-.42,.05,.03),3.);add(r,cap(q,vec3(0,.12,.42),vec3(0,.4,.42),.06),3.);` },
'svc-man-hse': { cat: 'man', yaw: .4, pitch: .2, map: `
  vec3 q=p-vec3(0,-.3,-.05);add(r,ext(shield(q.xy)*1.,q.z,.16,.07),16.);add(r,ext(shield(q.xy/.8)*.8,q.z-.12,.07,.03),3.);add(r,ext(chk((q.xy-vec2(0,-.08))/1.1)*1.1-.085,q.z-.2,.06,.04),10.);
  q=p-vec3(0,.36,0);q.yz*=rot(.12);add(r,smax(ell(q,vec3(.56,.56,.6)),-q.y,.04),7.);add(r,ext(length(q.xz*vec2(1.,.88)-vec2(0,.1))-.66,q.y-.02,.05,.045),7.);add(r,ell(q-vec3(0,.2,0),vec3(.11,.43,.64)),7.);` },
'svc-man-skilled': { cat: 'man', yaw: .4, pitch: .12, map: `
  addw(r,worker(p-vec3(-.12,0,0),7.,16.,7.));vec3 q=p-vec3(.72,-.42,.45);q.xy*=rot(.12);add(r,ext(wrench(q.xy/.54)*.54,q.z,.1,.035),5.);add(r,ell(q-vec3(0,-.2,.02),vec3(.17,.14,.16)),11.);` },
'svc-man-super': { cat: 'man', yaw: .4, pitch: .12, map: `
  addw(r,worker(p-vec3(-.12,0,0),3.,14.,8.));vec3 q=p-vec3(.46,-.55,.52);q.xy*=rot(.12);add(r,box(q,vec3(.36,.45,.05),.05),7.);add(r,box(q-vec3(0,-.03,.05),vec3(.29,.35,.025),.02),3.);add(r,box(q-vec3(0,.42,.06),vec3(.14,.06,.045),.03),5.);
  for(int i=0;i<3;i++){add(r,box(q-vec3(.06,.18-float(i)*.19,.08),vec3(.15,.03,.012),.01),4.);add(r,box(q-vec3(-.19,.18-float(i)*.19,.08),vec3(.04,.04,.015),.01),10.);}` },
'svc-mech-bearing': { cat: 'mech', yaw: .6, pitch: .22, map: `
  float l=length(p.xy);add(r,ext(abs(l-.83)-.12,p.z,.3,.05),1.);add(r,ext(abs(l-.43)-.11,p.z,.3,.05),5.);add(r,ext(abs(l-.63)-.12,p.z,.13,.02),4.);
  vec2 s=pol(p.xy,9.);add(r,length(vec3(s-vec2(.63,0),p.z-.1))-.17,3.);` },
'svc-mech-boiler': { cat: 'mech', yaw: .5, pitch: .26, at: [0, -.05, 0], map: `
  vec3 q=p-vec3(0,-.25,0);float d=length(vec3(q.x-clamp(q.x,-.5,.5),q.yz))-.5;add(r,d,1.);for(int i=0;i<2;i++)add(r,cylX(q-vec3(-.42+float(i)*.84,0,0),.05,.525,.025),3.);
  for(int i=0;i<2;i++)add(r,box(p-vec3(-.45+float(i)*.9,-.82,0),vec3(.13,.18,.38),.04),4.);
  add(r,cylY(p-vec3(-.4,.42,0),.4,.13,.02),4.);add(r,cylY(p-vec3(-.4,.8,0),.06,.18,.03),8.);add(r,cylY(p-vec3(.36,.32,0),.14,.09,.02),5.);
  q=p-vec3(.36,.6,.0);add(r,cylZ(q,.1,.25,.04),4.);add(r,cylZ(q-vec3(0,0,.08),.04,.19,.01),3.);add(r,cap(q,vec3(-.02,-.02,.13),vec3(.09,.1,.13),.025),8.);
  q=p-vec3(0,-.25,.5);add(r,cylZ(q,.07,.24,.03),4.);add(r,cylZ(q-vec3(0,0,.05),.05,.15,.02),9.);` },
'svc-mech-conveyor': { cat: 'mech', yaw: .5, pitch: .36, at: [0, -.2, 0], map: `
  vec3 q=p-vec3(0,-.45,0);float d=length(vec2(q.x-clamp(q.x,-.85,.85),q.y));add(r,ext(d-.2,q.z,.42,.03),4.);
  for(int i=0;i<5;i++)add(r,cylZ(q-vec3(-.85+float(i)*.425,0,0),.45,.13,.02),5.);for(int i=0;i<2;i++){float s=float(i)*2.-1.;add(r,box(q-vec3(0,-.02,s*.46),vec3(.82,.06,.03),.02),1.);add(r,box(p-vec3(s*.6,-.82,0),vec3(.07,.2,.4),.03),1.);}
  add(r,box(p-vec3(-.45,.02,0),vec3(.28,.27,.28),.04),6.);add(r,box(p-vec3(-.45,.02,0),vec3(.285,.275,.07),.03),3.);add(r,box(p-vec3(.38,-.05,0),vec3(.24,.2,.24),.04),7.);add(r,box(p-vec3(.38,-.05,0),vec3(.245,.205,.06),.03),3.);` },
'svc-mech-install': { cat: 'mech', yaw: .5, pitch: .24, zoom: 1.06, map: `
  add(r,cylY(p-vec3(0,1.3,0),.45,.035,.01),4.);add(r,box(p-vec3(0,.78,0),vec3(.2,.13,.12),.05),7.);
  vec2 h=p.xy-vec2(0,.44);float a=atan(h.x,h.y);float d=abs(length(h)-.14)-.055;if(a<0.&&a>-1.7)d=length(h-vec2(-.14,0.))-.06;add(r,ext(d,p.z,.06,.04),5.);add(r,cylY(p-vec3(0,.62,0),.08,.055,.01),5.);
  vec3 s=vec3(abs(p.x),p.yz);add(r,cap(s,vec3(0,.3,0),vec3(.62,.02,0),.035),4.);
  add(r,box(p-vec3(0,-.3,0),vec3(.76,.34,.42),.07),1.);vec3 q=p-vec3(-.3,-.3,.42);float g=max(gear2(q.xy,.17,8.,.045,.08),.075-length(q.xy));add(r,ext(g,q.z,.05,.02),3.);
  add(r,box(p-vec3(.34,-.2,.42),vec3(.24,.13,.03),.02),4.);for(int i=0;i<3;i++)add(r,cylZ(p-vec3(.18+float(i)*.16,-.45,.43),.03,.05,.02),i==0?8.:i==1?7.:10.);
  add(r,box(p-vec3(0,-.93,0),vec3(.92,.07,.55),.03),5.);for(int i=0;i<2;i++)add(r,cylY(p-vec3(-.6+float(i)*1.2,-.8,.3),.1,.05,.01),4.);` },
'svc-mech-rotating': { cat: 'mech', yaw: .55, pitch: .26, at: [0, -.08, 0], map: `
  vec3 q=p-vec3(-.38,-.22,.0);add(r,cylZ(q,.26,.54,.08),1.);add(r,cylZ(q-vec3(0,0,.3),.12,.27,.03),1.);add(r,cylZ(q-vec3(0,0,.44),.07,.38,.03),5.);add(r,cylZ(q-vec3(0,0,.5),.03,.2,.01),4.);
  add(r,cylY(q-vec3(-.3,.62,0),.38,.2,.02),1.);add(r,cylY(q-vec3(-.3,1.02,0),.07,.34,.03),5.);
  q.xy=pol(q.xy,6.);add(r,cylZ(q-vec3(.45,0,.27),.04,.05,.02),4.);
  q=p-vec3(.52,-.22,0);float l=length(q.yz);float d=cylX(q-vec3(.08,0,0),.42,.34,.05);vec2 s=pol(q.yz,14.);d=min(d,box(vec3(s-vec2(.36,0),q.x-.08),vec3(.07,.026,.34),.015));add(r,d,3.);add(r,cylX(q-vec3(.5,0,0),.07,.42,.04),4.);add(r,cylX(q-vec3(-.36,0,0),.08,.24,.03),7.);
  add(r,box(p-vec3(.05,-.9,0),vec3(1.02,.09,.42),.04),4.);add(r,box(p-vec3(-.38,-.76,0),vec3(.3,.12,.2),.03),4.);add(r,box(p-vec3(.58,-.7,0),vec3(.28,.16,.24),.03),4.);` },
'svc-proj-comm': { cat: 'proj', yaw: .5, pitch: .5, at: [0, -.4, 0], map: `
  add(r,box(p-vec3(0,-.76,0),vec3(.92,.24,.92),.16),1.);add(r,cylY(p-vec3(0,-.5,0),.07,.74,.03),3.);add(r,cylY(p-vec3(0,-.3,0),.2,.6,.08),10.);
  vec2 q=vec2(p.x*.878-p.z*.479,p.x*.479+p.z*.878)+vec2(.05,0.);float d=max(abs(q.y)*.866+q.x*.5-.18,-q.x-.2);add(r,ext(d-.045,p.y+.1,.045,.03),3.);
  for(int i=0;i<3;i++)add(r,cylZ(p-vec3(-.4+float(i)*.4,-.78,.92),.04,.08,.02),i==0?8.:i==1?7.:10.);` },
'svc-proj-line': { cat: 'proj', yaw: .45, pitch: .28, at: [0, -.05, 0], map: `
  vec3 q=p-vec3(.0,-.72,.32);float d=length(vec2(q.x-clamp(q.x,-.85,.85),q.y));add(r,ext(d-.15,q.z,.27,.03),4.);for(int i=0;i<5;i++)add(r,cylZ(q-vec3(-.85+float(i)*.425,0,0),.3,.095,.02),5.);add(r,box(p-vec3(0,-.93,.32),vec3(.7,.07,.2),.02),3.);
  add(r,box(p-vec3(.52,-.36,.32),vec3(.2,.2,.2),.04),7.);add(r,box(p-vec3(-.55,-.41,.32),vec3(.16,.15,.16),.04),6.);
  add(r,cylY(p-vec3(-.5,-.75,-.38),.25,.34,.05),4.);add(r,cylY(p-vec3(-.5,-.42,-.38),.12,.25,.04),1.);
  vec3 a=vec3(-.5,-.25,-.38),b=vec3(-.35,.62,-.3),c=vec3(.5,.52,.25);add(r,cap(p,a,b,.14),1.);add(r,cylZ(p-a,.2,.2,.05),3.);add(r,cylZ(p-b,.2,.21,.05),3.);add(r,cap(p,b,c,.115),1.);add(r,length(p-c)-.17,3.);
  add(r,cylY(p-c-vec3(0,-.25,0),.12,.08,.02),4.);q=p-c-vec3(0,-.4,0);add(r,box(q,vec3(.2,.045,.08),.02),4.);q.x=abs(q.x);add(r,box(q-vec3(.17,-.12,0),vec3(.035,.13,.07),.02),4.);` },
'svc-proj-relocate': { cat: 'proj', yaw: .55, pitch: .24, at: [0, -.2, 0], zoom: 1.1, map: `
  add(r,box(p-vec3(-.08,-.62,0),vec3(1.05,.07,.4),.03),4.);
  float d=box(p-vec3(.68,-.2,0),vec3(.32,.42,.42),.1);add(r,d,1.);add(r,box(p-vec3(.86,-.05,0),vec3(.16,.17,.36),.04),12.);add(r,box(p-vec3(.7,-.05,.41),vec3(.17,.16,.03),.03),12.);add(r,box(p-vec3(1.,-.48,.25),vec3(.03,.06,.09),.02),9.);
  add(r,box(p-vec3(-.42,-.48,0),vec3(.72,.09,.44),.03),3.);
  add(r,box(p-vec3(-.42,-.02,0),vec3(.52,.36,.34),.05),7.);vec3 q=p-vec3(-.42,-.02,.35);float g=max(gear2(q.xy,.17,8.,.045,.08),.07-length(q.xy));add(r,ext(g,q.z,.05,.02),4.);for(int i=0;i<2;i++)add(r,box(p-vec3(-.76+float(i)*.68,-.02,0),vec3(.04,.38,.36),.02),4.);
  for(int i=0;i<3;i++){float x=i==0?-.86:i==1?-.38:.66;vec3 w=p-vec3(x,-.76,0);w.z=abs(w.z)-.38;add(r,cylZ(w,.1,.24,.05),4.);add(r,cylZ(w,.12,.12,.02),5.);}` },
'svc-proj-revamp': { cat: 'proj', ...F, map: `
  float g=max(gear2(p.xy,.36,8.,.085,.14),.16-length(p.xy));add(r,ext(g,p.z,.18,.05),3.);add(r,ext(abs(length(p.xy)-.2)-.05,p.z,.22,.03),7.);
  for(int i=0;i<2;i++){vec3 q=p;if(i==1)q.xy=-q.xy;float a=atan(q.y,q.x);float d=abs(length(q.xy)-.82)-.095;vec2 e0=.82*vec2(cos(.35),sin(.35));float a1=2.35;d=(a>.35&&a<a1)?d:min(length(q.xy-e0)-.095,length(q.xy-.82*vec2(cos(a1),sin(a1)))-.095);
   vec2 t=q.xy-.82*vec2(cos(a1),sin(a1));t*=rot(a1);float h=max(abs(t.x)*.80+t.y*.6-.17,-t.y-.03);d=min(d,h-.05);add(r,ext(d,q.z,.13,.055),i==0?1.:10.);}` },
'svc-test-energy': { cat: 'test', yaw: .45, pitch: .26, at: [0, -.05, 0], map: `
  add(r,box(p-vec3(0,-.92,0),vec3(1.,.08,.4),.04),4.);for(int i=0;i<4;i++){float h=.22+float(i)*.17;add(r,box(p-vec3(-.7+float(i)*.45,-.84+h,0),vec3(.17,h,.2),.05),i==3?10.:i==1?15.:1.);}
  vec3 q=p-vec3(-.38,.38,.15);add(r,ext(bolt2(q.xy/.56)*.56-.03,q.z,.12,.05),7.);` },
'svc-test-ndt': { cat: 'test', yaw: .42, pitch: .4, at: [0, -.12, 0], zoom: 1.1, map: `
  add(r,box(p-vec3(-.55,-.82,0),vec3(.5,.14,.75),.03),5.);add(r,box(p-vec3(.55,-.82,0),vec3(.5,.14,.75),.03),5.);float z=mod(p.z+.075,.15)-.075;add(r,max(ell(vec3(p.x,p.y+.69,z),vec3(.13,.09,.1)),abs(p.z)-.74)*.8,6.);
  vec3 q=p-vec3(.0,.12,.3);add(r,ext(abs(length(q.xy)-.55)-.09,q.z,.13,.06),1.);add(r,ext(length(q.xy)-.5,q.z,.03,.01),12.);add(r,cap(q,vec3(.45,.45,0),vec3(.85,.85,0),.12),4.);
  vec2 w=q.xy;float y=w.y-.16*sin(w.x*13.)*exp(-w.x*w.x*9.);add(r,ext(max(abs(y)-.035,abs(w.x)-.4)*.45,q.z-.05,.04,.01),8.);` },
'svc-test-oil': { cat: 'test', yaw: .4, pitch: .22, at: [0, -.05, 0], map: `
  vec3 q=p-vec3(-.22,-.4,0);float R=mix(.62,.17,smoothstep(-.5,.42,q.y));float d=ext((length(q.xz)-R)*.72,q.y+.04,.54,.09);add(r,max(d,q.y+.02),7.);add(r,max(d,-q.y-.01),12.);
  add(r,cylY(q-vec3(0,.66,0),.24,.17,.02),12.);add(r,cylY(q-vec3(0,.92,0),.06,.24,.04),3.);
  q=p-vec3(.52,.12,.35);float k=clamp((q.y+.1)/.62,0.,1.);d=q.y<-.1?length(q-vec3(0,-.1,0))-.34:(length(q.xz)-.34*(1.-k)*(1.+.25*k))*.72;d=max(d,q.y-.52);add(r,d-.02,1.);add(r,ell(q-vec3(-.12,-.1,.28),vec3(.05,.1,.05)),3.);` },
'svc-test-thermo': { cat: 'test', yaw: .42, pitch: .2, map: `
  vec3 q=p-vec3(0,.22,0);add(r,box(q,vec3(.9,.66,.2),.14),4.);add(r,box(q-vec3(0,0,.17),vec3(.76,.52,.05),.05),16.);
  vec2 s=q.xy-vec2(-.1,-.03);float l=length(s*vec2(.85,1.))+.05*sin(atan(s.y,s.x)*3.+.5);add(r,ext((l-.46)*.8,q.z-.22,.03,.01),1.);add(r,ext((l-.34)*.8,q.z-.24,.03,.01),8.);add(r,ext((l-.22)*.8,q.z-.26,.03,.01),7.);add(r,ext((l-.1)*.8,q.z-.28,.03,.01),9.);
  add(r,box(p-vec3(0,-.72,-.02),vec3(.24,.36,.17),.1),1.);add(r,box(p-vec3(0,-.52,.17),vec3(.09,.08,.05),.03),7.);vec2 c=abs(q.xy)-vec2(.62,.4);float b=min(box2(c+vec2(.06,0),vec2(.08,.02),.01),box2(c+vec2(0,.06),vec2(.02,.08),.01));add(r,ext(b,q.z-.23,.03,.01),3.);` },
'svc-test-vib': { cat: 'test', ...F, map: `
  add(r,box(p-vec3(0,.12,0),vec3(.95,.72,.16),.14),1.);add(r,box(p-vec3(0,.12,.13),vec3(.8,.57,.05),.06),4.);
  vec2 w=p.xy-vec2(0,.12);float y=w.y-.36*sin(w.x*12.)*exp(-w.x*w.x*5.);add(r,ext(max(abs(y)*.26-.012,abs(w.x)-.68),p.z-.2,.035,.012)*.8,9.);
  add(r,box(p-vec3(0,-.72,-.02),vec3(.14,.14,.1),.03),4.);add(r,box(p-vec3(0,-.92,0),vec3(.5,.07,.3),.05),3.);` },
'svc-weld-pipe': { cat: 'weld', yaw: .45, pitch: .26, at: [0, -.05, 0], map: `
  vec3 q=p-vec3(0,-.35,0);float d=smin(cylX(q,.8,.29,.02),cylY(q-vec3(0,.4,0),.42,.26,.02),.1);add(r,d,1.);vec3 w=vec3(abs(q.x),q.yz);add(r,cylX(w-vec3(.86,0,0),.1,.48,.04),5.);w.yz=pol(w.yz,6.);add(r,cylX(w-vec3(.76,.39,0),.06,.06,.02),4.);
  add(r,cylY(p-vec3(0,.42,0),.09,.4,.04),5.);add(r,cylY(p-vec3(0,.6,0),.2,.06,.01),4.);q=p-vec3(0,.84,0);add(r,tor(q.xzy,.46,.07),7.);vec2 s=pol(q.xz,4.);add(r,cap(vec3(s.x,q.y,s.y),vec3(0),vec3(.44,0,0),.045),7.);add(r,cylY(q,.07,.12,.03),4.);` },
'svc-weld-steel': { cat: 'weld', yaw: .55, pitch: .3, at: [0, -.05, 0], zoom: 1.18, map: `
  vec3 q=p;q.x=abs(q.x)-.66;for(int i=0;i<2;i++){vec3 w=q-vec3(0,-.1,-.4+float(i)*.8);float d=min(box(vec3(abs(w.x)-.1,w.yz),vec3(.028,.84,.13),.015),box(w,vec3(.1,.84,.028),.01));add(r,d,1.);add(r,box(w-vec3(0,-.86,0),vec3(.2,.04,.2),.02),4.);}
  for(int i=0;i<2;i++){vec3 w=p-vec3(0,.78,-.4+float(i)*.8);float d=min(box(vec3(w.x,abs(w.y)-.12,w.z),vec3(.98,.03,.13),.015),box(w,vec3(.98,.12,.028),.01));add(r,d,1.);
   add(r,cap(p,vec3(-.62,.02,-.4+float(i)*.8),vec3(.62,.02,-.4+float(i)*.8),.05),5.);add(r,cap(p,vec3(-.6,-.0,-.4+float(i)*.8),vec3(0,.62,-.4+float(i)*.8),.045),5.);add(r,cap(p,vec3(.6,.0,-.4+float(i)*.8),vec3(0,.62,-.4+float(i)*.8),.045),5.);}
  for(int i=0;i<3;i++)add(r,box(p-vec3(-.75+float(i)*.75,.95,0),vec3(.07,.045,.55),.02),7.);` },
'svc-weld-tank': { cat: 'weld', yaw: .4, pitch: .28, at: [0, -.03, 0], map: `
  vec3 q=p-vec3(0,-.12,0);float l=length(q.xz);add(r,ext(l-.72,q.y,.74,.05),3.);float d=ell(q-vec3(0,.72,0),vec3(.74,.26,.74));add(r,smax(d,-q.y+.7,.03),1.);add(r,cylY(q-vec3(0,.99,0),.06,.15,.03),4.);for(int i=0;i<2;i++)add(r,ext(l-.745,q.y+.38-float(i)*.76,.04,.02),1.);
  add(r,cylY(p-vec3(0,-.93,0),.07,.84,.03),4.);
  vec3 w=q;w.xz*=rot(.5);add(r,max(l-.775,box2(vec2(w.x,w.y)-vec2(.0,-.02),vec2(.24,.22),.06))*.9,w.z>0.?5.:3.);if(w.z>0.){vec2 b=abs(w.xy-vec2(0.,-.02))-vec2(.16,.14);add(r,length(vec3(b,l-.78))-.032,4.);}
  w=q;w.xz*=rot(-.35);w.z-=.84;w.x=abs(w.x);add(r,box(w-vec3(.13,.05,0),vec3(.025,.78,.025),.012),4.);w.y=mod(w.y+.09,.18)-.09;add(r,max(cap(w,vec3(0),vec3(.13,0,0),.022),abs(q.y)-.75),4.);` },
'svc-weld-weld': { cat: 'weld', yaw: .5, pitch: .36, at: [0, -.12, 0], zoom: 1.08, map: `
  add(r,box(p-vec3(-.5,-.84,0),vec3(.48,.14,.72),.03),5.);add(r,box(p-vec3(.5,-.84,0),vec3(.48,.14,.72),.03),14.);float z=mod(p.z+.075,.15)-.075;float d=max(ell(vec3(p.x,p.y+.7,z),vec3(.12,.09,.1)),p.z-.2)*.8;d=max(d,-p.z-.7);add(r,d,p.z>.03?9.:6.);
  vec3 a=vec3(0,-.5,.22),b=vec3(.18,-.12,.26),c=vec3(.72,.62,.3);add(r,cap(p,a,b,.07),6.);add(r,cap(p,mix(a,b,.45),b,.12),5.);add(r,cap(p,b,mix(b,c,.25),.15),4.);add(r,cap(p,mix(b,c,.3),c,.19),1.);add(r,cap(p,mix(b,c,.55)+vec3(-.17,.1,.0),mix(b,c,.78)+vec3(-.17,.1,.0),.05),4.);add(r,cap(p,c,c+vec3(.3,.42,-.1),.08),4.);
  vec3 q=p-vec3(0,-.62,.22);add(r,length(q)-.17,9.);for(int i=0;i<5;i++){float t=2.05+float(i)*.62;vec3 e=normalize(vec3(cos(t)*1.05,.45+.25*mod(float(i),2.),.75*sin(t)*sign(2.5-float(i))+.35));add(r,cap(q,e*.3,e*(.5+.12*mod(float(i),2.)),.04),7.);}add(r,cap(q,vec3(.3,.02,.2),vec3(.52,.05,.36),.04),7.);` },
// ---- boiler, instrument, repair, condensate and water services ----
'logo-bclean': { cat: 'bclean', yaw: .5, pitch: .24, at: [0, -.02, 0], map: `
  boilAt(r,p,-.08,-.1,.95,1.);vec3 q=p-vec3(.5,.62,.3);add(r,ext(star4(q.xy,.4)-.02,q.z,.08,.04)*.8,7.);q=p-vec3(.92,.16,.3);add(r,ext(star4(q.xy,.2)-.02,q.z,.06,.03)*.8,3.);
  add(r,length(p-vec3(.52,-.72,.62))-.28,12.);add(r,length(p-vec3(.86,-.52,.5))-.17,3.);add(r,length(p-vec3(.16,-.84,.8))-.16,3.);add(r,length(p-vec3(-.62,-.86,.66))-.14,12.);` },
'svc-bclean-chem': { cat: 'bclean', yaw: .45, pitch: .24, at: [0, -.03, 0], map: `
  boilAt(r,p,-.2,-.35,.9,1.);
  vec3 q=p-vec3(.48,-.46,.5);float R=mix(.5,.14,smoothstep(-.42,.34,q.y));float d=ext((length(q.xz)-R)*.72,q.y+.06,.46,.08);add(r,max(d,q.y+.06),10.);add(r,max(d,-q.y-.05),12.);add(r,cylY(q-vec3(0,.52,0),.2,.14,.02),12.);add(r,cylY(q-vec3(0,.74,0),.05,.2,.03),3.);
  add(r,length(p-vec3(.36,.52,.5))-.1,10.);add(r,length(p-vec3(.62,.68,.5))-.14,10.);add(r,length(p-vec3(.42,.88,.5))-.08,10.);` },
'svc-bclean-mech': { cat: 'bclean', yaw: .62, pitch: .24, map: `
  vec3 q=p-vec3(-.1,.02,-.42);float l=length(q.xy);vec2 g=pol(q.xy,6.)-vec2(.55,0);float d=ext(l-.92,q.z,.2,.06);float h=min(length(g),l)-.17;add(r,max(d,-max(h,-q.z-.05)),1.);add(r,ext(l-.9,q.z+.1,.04,.01),4.);add(r,ext(abs(l-.86)-.03,q.z-.2,.03,.02),3.);
  add(r,ext(abs(min(length(g),l)-.19)-.03,q.z-.2,.05,.02),5.);
  q=p-vec3(-.1,.02,0);add(r,cylZ(q-vec3(0,0,.55),1.1,.045,.02),5.);float w=.012*cos(q.z*62.);add(r,cylZ(q-vec3(0,0,.42),.3,.25+w,.04)*.7,7.);add(r,cylZ(q-vec3(0,0,1.28),.28,.1,.05),8.);` },
'logo-bassess': { cat: 'bassess', ...F, map: `
  add(r,box(p-vec3(-.1,-.04,0),vec3(.68,.86,.09),.08),1.);add(r,box(p-vec3(-.1,-.1,.08),vec3(.56,.7,.04),.02),3.);add(r,box(p-vec3(-.1,.8,.08),vec3(.26,.11,.09),.05),5.);
  for(int i=0;i<3;i++){float y=.36-float(i)*.38;add(r,box(p-vec3(.08,y,.13),vec3(.28,.045,.025),.02),14.);vec3 q=p-vec3(-.45,y,.12);add(r,ext(length(q.xy)-.12,q.z,.03,.015),i<2?10.:7.);}
  vec3 q=p-vec3(.42,-.42,.36);add(r,ext(abs(length(q.xy)-.36)-.07,q.z,.09,.05),8.);add(r,ext(length(q.xy)-.32,q.z,.03,.01),12.);add(r,cap(q,vec3(.3,-.3,0),vec3(.5,-.5,0),.09),4.);` },
'svc-bassess-health': { cat: 'bassess', yaw: .45, pitch: .24, at: [0, -.02, 0], map: `
  boilAt(r,p,-.12,-.25,.95,1.);vec3 q=p-vec3(.42,-.42,.55);vec2 h=q.xy/.62;h.x=abs(h.x);h.y+=.55;float d=(h.y+h.x>1.)?sqrt(dot(h-vec2(.25,.75),h-vec2(.25,.75)))-.3535:sqrt(min(dot(h-vec2(0,1.),h-vec2(0,1.)),dot(h-.5*max(h.x+h.y,0.),h-.5*max(h.x+h.y,0.))))*sign(h.x-h.y);
  add(r,ext(d*.62-.1,q.z,.15,.09)*.9,8.);vec2 u=q.xy;float e=min(min(seg(u,vec2(-.34,.02),vec2(-.14,.02)),seg(u,vec2(-.14,.02),vec2(-.05,.2))),min(seg(u,vec2(-.05,.2),vec2(.07,-.16)),min(seg(u,vec2(.07,-.16),vec2(.14,.02)),seg(u,vec2(.14,.02),vec2(.34,.02)))));add(r,ext(e-.032,q.z-.16,.04,.02),3.);` },
'svc-bassess-thick': { cat: 'bassess', yaw: .5, pitch: .3, at: [0, -.05, 0], map: `
  vec3 q=p-vec3(-.1,-.55,-.1);float l=length(q.yz);add(r,max(ext(l-.45,q.x,.85,.02),.3-l),5.);add(r,max(ext(abs(l-.46)-.02,abs(q.x)-.6,.05,.01),0.*l),1.);
  add(r,cylY(p-vec3(-.42,.02,-.1),.14,.13,.03),4.);add(r,cylY(p-vec3(-.42,.2,-.1),.06,.09,.02),7.);add(r,cap(p,vec3(-.42,.26,-.1),vec3(-.3,.7,.0),.035),4.);add(r,cap(p,vec3(-.3,.7,0.),vec3(.2,.82,.1),.035),4.);
  q=p-vec3(.48,.2,.36);add(r,box(q,vec3(.36,.6,.14),.09),1.);add(r,box(q-vec3(0,.2,.12),vec3(.27,.26,.04),.03),4.);for(int i=0;i<3;i++)add(r,box(q-vec3(-.15+float(i)*.15,.12+float(i)*.06,.165),vec3(.045,.1+float(i)*.06,.02),.01),i==2?10.:12.);
  for(int i=0;i<3;i++)add(r,cylZ(q-vec3(-.17+float(i)*.17,-.3,.14),.04,.065,.02),i==0?10.:i==1?7.:8.);` },
'svc-bassess-cert': { cat: 'bassess', ...F, map: `
  add(r,box(p-vec3(-.06,.08,0),vec3(.92,.72,.06),.05),1.);add(r,box(p-vec3(-.06,.08,.05),vec3(.82,.62,.03),.02),3.);add(r,box(p-vec3(-.06,.48,.1),vec3(.42,.06,.025),.02),1.);
  for(int i=0;i<3;i++)add(r,box(p-vec3(-.3+float(i)*.0,.24-float(i)*.2,.09),vec3(.42-float(i)*.06,.032,.02),.015),14.);
  vec3 q=p-vec3(.5,-.32,.22);vec3 w=q;w.x=abs(w.x);w-=vec3(.15,-.45,-.04);w.xy*=rot(-.25);add(r,max(box(w,vec3(.1,.3,.03),.02),-(w.y+.3-abs(w.x)*.9)),8.);badge(r,q/1.1,7.);add(r,ext(length(q.xy)-.26,q.z-.08,.05,.02),3.);add(r,ext(chk(q.xy/.6)*.6-.045,q.z-.14,.04,.02),10.);` },
'logo-instr': { cat: 'instr', yaw: .42, pitch: .2, at: [0, -.03, 0], map: `
  dialAt(r,p-vec3(-.28,.22,0),1.02);add(r,cylY(p-vec3(-.28,-.55,0),.2,.1,.02),5.);add(r,cylX(p-vec3(0,-.78,0),1.,.17,.04),4.);add(r,cylX(p-vec3(-.28,-.78,0),.17,.21,.03),5.);add(r,cylX(p-vec3(.66,-.78,0),.17,.21,.03),5.);
  vec3 q=p-vec3(.66,0,.0);add(r,max(cap(q,vec3(0,-.42,0),vec3(0,.72,0),.15),.1-length(q.xz)),12.);add(r,length(q-vec3(0,-.42,0))-.2,8.);add(r,cap(q,vec3(0,-.42,0),vec3(0,.28,0),.09),8.);add(r,cylY(q-vec3(0,.86,0),.06,.13,.03),4.);for(int i=0;i<4;i++)add(r,box(q-vec3(.12,-.05+float(i)*.18,.1),vec3(.07,.018,.025),.01),4.);` },
'svc-instr-repair': { cat: 'instr', ...F, map: `
  dialAt(r,p-vec3(-.2,.16,-.1),1.22);add(r,cylY(p-vec3(-.2,-.72,-.1),.13,.12,.02),5.);add(r,cylY(p-vec3(-.2,-.9,-.1),.1,.22,.03),4.);
  vec3 q=p-vec3(.36,-.28,.42);q.xy*=rot(.7);q/=.82;add(r,ext(wrench(q.xy),q.z,.11,.045)*.82,5.);` },
'svc-instr-install': { cat: 'instr', yaw: .42, pitch: .22, at: [0, .02, 0], map: `
  add(r,cylX(p-vec3(0,-.72,0),.95,.24,.03),4.);vec3 w=p;w.x=abs(w.x);add(r,cylX(w-vec3(.86,-.72,0),.09,.36,.04),5.);add(r,cylY(p-vec3(-.1,-.42,0),.14,.16,.02),5.);add(r,cylY(p-vec3(-.1,-.2,0),.07,.1,.01),6.);
  dialAt(r,p-vec3(-.1,.42,0),.98);
  vec3 q=p-vec3(.62,.0,.36);q.y=-q.y;add(r,ext(up2((q.xy+vec2(0,-.05))/.95)*.8-.04,q.z,.11,.06),10.);` },
'logo-repair': { cat: 'repair', ...F, map: `
  vec3 q=p-vec3(-.28,-.26,-.05);q.xy*=rot(.2);vec2 s=pol(q.xy,6.);float d=max(s.x-.55,.27-length(q.xy));add(r,ext(d,q.z,.24,.07),1.);add(r,ext(abs(length(q.xy)-.3)-.035,q.z,.27,.02),3.);
  q=p-vec3(.2,.2,.3);q.xy*=rot(-.75);q/=1.0;add(r,ext(wrench(q.xy),q.z,.12,.05),5.);` },
'svc-repair-valve': { cat: 'repair', yaw: .42, pitch: .24, at: [0, -.03, 0], map: `
  vec3 o=p-vec3(-.12,0,-.15);vec3 q=o-vec3(0,-.48,0);float d=smin(ell(q,vec3(.42,.36,.36)),cylX(q,.68,.22,.02),.1);d=smin(d,cylY(q-vec3(0,.3,0),.3,.2,.02),.08);add(r,d,1.);vec3 w=vec3(abs(q.x),q.yz);add(r,cylX(w-vec3(.74,0,0),.1,.42,.04),5.);w.yz=pol(w.yz,6.);add(r,cylX(w-vec3(.64,.32,0),.06,.055,.02),4.);
  add(r,cylY(o-vec3(0,.16,0),.07,.3,.03),5.);add(r,cylY(o-vec3(0,.36,0),.24,.06,.01),4.);q=o-vec3(0,.62,0);add(r,tor(q.xzy,.44,.07),7.);vec2 s=pol(q.xz,4.);add(r,cap(vec3(s.x,q.y,s.y),vec3(0),vec3(.42,0,0),.045),7.);add(r,cylY(q,.07,.11,.03),4.);
  q=p-vec3(.46,-.18,.5);q.xy*=rot(.6);q/=.72;add(r,ext(wrench(q.xy),q.z,.12,.05)*.72,5.);` },
'svc-repair-pipe': { cat: 'repair', yaw: .4, pitch: .24, at: [0, -.02, 0], map: `
  float d=1e3;vec2 a=p.xy-vec2(.1,-.06);d=smin(cap(p,vec3(-.95,.34,0),vec3(.12,.34,0),.27),cap(p,vec3(.5,-.04,0),vec3(.5,-.8,0),.27),.05);vec2 b=p.xy-vec2(.12,-.04);if(b.x>0.&&b.y>0.)d=min(d,length(vec2(length(b)-.38,p.z))-.27);add(r,max(d,-p.x-.9),1.);
  add(r,cylX(p-vec3(-.88,.34,0),.09,.4,.04),5.);add(r,cylY(p-vec3(.5,-.88,0),.09,.42,.04),5.);
  add(r,cylX(p-vec3(-.3,.34,0),.24,.32,.04),4.);for(int i=0;i<2;i++)add(r,cylX(p-vec3(-.42+float(i)*.24,.34,0),.04,.345,.02),7.);add(r,box(p-vec3(-.3,.34,.34),vec3(.2,.07,.07),.03),5.);add(r,cylZ(p-vec3(-.4,.34,.42),.04,.05,.01),4.);add(r,cylZ(p-vec3(-.2,.34,.42),.04,.05,.01),4.);
  add(r,drop3(p-vec3(-.3,-.32,.1),.13),16.);add(r,drop3(p-vec3(-.3,-.8,.1),.17),16.);` },
'svc-repair-ei': { cat: 'repair', ...F, map: `
  vec3 q=p-vec3(-.24,.02,0);add(r,box(q,vec3(.52,.86,.17),.12),1.);add(r,box(q-vec3(0,.44,.15),vec3(.4,.26,.05),.03),4.);add(r,box(q-vec3(0,.44,.19),vec3(.33,.19,.03),.02),12.);add(r,ext(bolt2((q.xy-vec2(.0,.44))/.15)*.15,q.z-.22,.025,.01),4.);
  add(r,cylZ(q-vec3(0,-.18,.17),.06,.25,.03),4.);add(r,cylZ(q-vec3(0,-.18,.23),.04,.14,.02),3.);add(r,cap(q,vec3(0,-.18,.28),vec3(.08,-.08,.28),.025),8.);for(int i=0;i<2;i++)add(r,cylZ(q-vec3(-.2+float(i)*.4,-.64,.17),.05,.085,.02),i==0?4.:7.);
  q=p-vec3(.52,-.3,.3);add(r,ext(bolt2(q.xy/.66)*.66-.03,q.z,.13,.06),7.);` },
'logo-beng': { cat: 'beng', yaw: .48, pitch: .24, at: [0, -.02, 0], map: `
  boilAt(r,p,-.12,-.25,.95,1.);vec3 q=p-vec3(.5,-.48,.55);float d=max(gear2(q.xy,.34,8.,.08,.14),.14-length(q.xy));add(r,ext(d,q.z,.14,.045),4.);add(r,ext(abs(length(q.xy)-.18)-.045,q.z,.18,.025),3.);` },
'svc-beng-auto': { cat: 'beng', ...F, map: `
  add(r,box(p-vec3(-.06,.14,0),vec3(.94,.68,.12),.09),4.);add(r,box(p-vec3(-.06,.14,.1),vec3(.83,.57,.04),.03),3.);add(r,box(p-vec3(-.06,-.66,0),vec3(.13,.2,.08),.03),5.);add(r,box(p-vec3(-.06,-.92,0),vec3(.46,.06,.26),.04),4.);
  vec3 q=p-vec3(-.36,.2,.16);add(r,length(vec3(q.x-clamp(q.x,-.16,.16),q.y,q.z*1.6))-.2,1.);add(r,box(q-vec3(-.12,.26,0),vec3(.045,.12,.04),.02),4.);add(r,box(q-vec3(0,-.25,0),vec3(.24,.035,.05),.02),4.);
  vec2 k=p.xy;add(r,ext(min(seg(k,vec2(0.,.2),vec2(.24,.2)),seg(k,vec2(.24,.2),vec2(.24,.42)))-.028,p.z-.15,.03,.015),10.);add(r,ext(length(k-vec2(.24,.46))-.08,p.z-.15,.05,.02),10.);for(int i=0;i<3;i++)add(r,box(p-vec3(.2+float(i)*.16,-.2+float(i)*.05,.15),vec3(.05,.1+float(i)*.05,.03),.015),i==2?8.:i==1?1.:16.);
  q=p-vec3(.62,-.5,.36);float d=max(gear2(q.xy,.3,8.,.075,.13),.12-length(q.xy));add(r,ext(d,q.z,.12,.04),1.);add(r,ext(abs(length(q.xy)-.16)-.04,q.z,.16,.02),3.);` },
'svc-beng-reverse': { cat: 'beng', yaw: .45, pitch: .42, zoom: 1.22, at: [0, -.2, 0], map: `
  add(r,box(p-vec3(0,-.94,.1),vec3(1.,.035,.78),.02),16.);add(r,cylZ(p-vec3(-1.,-.88,.1),.78,.1,.03),16.);for(int i=0;i<4;i++)add(r,box(p-vec3(-.6+float(i)*.4,-.9,.1),vec3(.012,.012,.72),.005),12.);for(int i=0;i<4;i++)add(r,box(p-vec3(.0,-.9,-.5+float(i)*.4),vec3(.92,.012,.012),.005),12.);
  boilAt(r,p-vec3(0,.1,0),-.02,-.12,.82,1.);
  vec3 q=p-vec3(.46,-.84,.68);q.xz*=rot(.25);add(r,box(q,vec3(.42,.035,.09),.015),7.);for(int i=0;i<6;i++)add(r,box(q-vec3(-.34+float(i)*.135,.035,-.05),vec3(.01,.01,.035),.003),4.);
  q=p-vec3(-.5,-.82,.74);q.xz*=rot(-.5);add(r,cylX(q,.26,.05,.015),8.);add(r,coneY(q.yxz*vec3(1,-1,1)-vec3(0,.34,0)*1.,.07,.05,.012,.005),3.);` },
'svc-beng-capacity': { cat: 'beng', yaw: .45, pitch: .24, at: [0, -.0, 0], map: `
  boilAt(r,p,-.2,-.3,.95,1.);vec3 q=p-vec3(.52,-.38,.5);add(r,ext(up2((q.xy-vec2(0,.02))/.8)*.68-.035,q.z,.12,.06),10.);` },
'logo-cond': { cat: 'cond', ...F, map: `
  add(r,drop3(p-vec3(0,-.14,0),.36),16.);add(r,ell(p-vec3(-.15,-.16,.3),vec3(.05,.1,.05)),3.);
  for(int i=0;i<2;i++){vec3 q=p;if(i==1)q.xy=-q.xy;float a=atan(q.y,q.x);float d=abs(length(q.xy)-.82)-.095;vec2 e0=.82*vec2(cos(.35),sin(.35));float a1=2.35;d=(a>.35&&a<a1)?d:min(length(q.xy-e0)-.095,length(q.xy-.82*vec2(cos(a1),sin(a1)))-.095);
   vec2 t=q.xy-.82*vec2(cos(a1),sin(a1));t*=rot(a1);float h=max(abs(t.x)*.80+t.y*.6-.17,-t.y-.03);d=min(d,h-.05);add(r,ext(d,q.z,.13,.055),1.);}` },
'svc-cond-install': { cat: 'cond', yaw: .45, pitch: .26, zoom: 1.12, at: [0, -.04, 0], map: `
  add(r,box(p-vec3(0,-.93,0),vec3(1.05,.07,.6),.03),4.);vec3 q=p-vec3(-.42,-.08,-.05);add(r,cylY(q,.62,.44,.18),1.);for(int i=0;i<2;i++)add(r,ext(length(q.xz)-.455,q.y+.34-float(i)*.68,.035,.02),3.);for(int i=0;i<3;i++){float t=-.5+float(i)*1.6;add(r,cylY(q-vec3(.3*cos(t),-.72,.3*sin(t)),.12,.06,.02),4.);}
  add(r,cylZ(q-vec3(0,.0,.46),.05,.17,.03),4.);add(r,drop2((q.xy-vec2(0,-.03)),.075)<0.&&q.z>0.?max(drop2(q.xy-vec2(0,-.03),.075),abs(q.z-.52)-.02):1e3,16.);
  float d=min(cap(p,vec3(-.42,.5,-.05),vec3(-.42,.82,-.05),.085),cap(p,vec3(-.42,.82,-.05),vec3(.6,.82,-.05),.085));d=min(d,cap(p,vec3(.6,.82,-.05),vec3(.6,-.4,-.05),.085));d=min(d,cap(p,vec3(-.2,-.58,-.05),vec3(.6,-.58,-.05),.085));add(r,d,5.);add(r,cylY(p-vec3(.6,.3,-.05),.12,.14,.03),7.);
  q=p-vec3(.6,-.58,.05);add(r,cylZ(q,.22,.28,.06),16.);add(r,cylZ(q-vec3(0,0,.22),.06,.15,.03),3.);add(r,cylZ(q-vec3(0,0,.29),.04,.06,.02),4.);add(r,box(q-vec3(0,-.27,0),vec3(.24,.06,.2),.02),4.);` },
'svc-cond-upgrade': { cat: 'cond', yaw: .45, pitch: .26, at: [0, -.03, 0], map: `
  vec3 q=p-vec3(-.26,-.12,-.15);add(r,cylY(q,.62,.5,.18),1.);for(int i=0;i<2;i++)add(r,ext(length(q.xz)-.515,q.y+.34-float(i)*.68,.035,.02),3.);add(r,cylY(p-vec3(-.26,-.9,-.15),.1,.56,.03),4.);add(r,cylY(q-vec3(0,.66,0),.06,.16,.03),4.);
  float d=min(cap(q,vec3(0,.66,0),vec3(0,.92,0),.08),cap(q,vec3(0,.92,0),vec3(.62,.92,0),.08));d=min(d,cap(q,vec3(.62,.92,0),vec3(.62,-.6,0),.08));add(r,d,5.);add(r,cylY(q-vec3(.62,.5,0),.1,.13,.03),7.);
  vec3 w=q-vec3(-.1,0,.42);add(r,drop3(w-vec3(-.02,-.06,.06),.13),16.);
  q=p-vec3(.54,-.4,.5);add(r,ext(up2((q.xy-vec2(0,.02))/.8)*.68-.035,q.z,.12,.06),7.);` },
'logo-water': { cat: 'water', yaw: .42, pitch: .2, map: `
  add(r,drop3(p-vec3(-.08,-.28,0),.62),1.);add(r,ell(p-vec3(-.36,-.24,.5),vec3(.07,.16,.07)),3.);add(r,length(p-vec3(-.28,-.5,.5))-.055,3.);
  vec3 q=p-vec3(.5,-.52,.5);badge(r,q/1.05,10.);add(r,ext(chk(q.xy/.68)*.68-.05,q.z-.1,.05,.03),3.);` },
'svc-water-chem': { cat: 'water', yaw: .42, pitch: .22, at: [0, -.03, 0], map: `
  add(r,box(p-vec3(-.1,-.9,-.05),vec3(.95,.09,.32),.04),4.);add(r,box(p-vec3(-.1,.12,-.05),vec3(.95,.06,.26),.03),5.);vec3 w=p-vec3(-.1,-.4,-.05);w.x=abs(w.x);add(r,box(w-vec3(.88,0,0),vec3(.05,.52,.12),.02),4.);
  for(int i=0;i<3;i++){vec3 q=p-vec3(-.68+float(i)*.56,-.05,-.05);float d=cap(q,vec3(0,-.58,0),vec3(0,.62,0),.18);float y=-.12+.14*float(i);add(r,max(max(d,q.y-.62),-(q.y-y)),12.);add(r,max(d-.004,q.y-y),i==0?1.:i==1?10.:7.);add(r,cylY(q-vec3(0,.64,0),.045,.22,.03),3.);}
  vec3 q=p-vec3(.52,-.5,.5);add(r,drop3(q,.3),1.);add(r,ell(q-vec3(-.12,-.02,.25),vec3(.04,.09,.05)),3.);` },
// ---- admin to-do list (see-through background) ----
'todo-quote': { cat: 'mech', clear: true, ...F, map: `
  vec3 q=p-vec3(-.14,.04,0);float d=box2(q.xy,vec2(.62,.86),.08);d=max(d,-(q.y+.74-.07*abs(mod(q.x*5.,2.)-1.)*1.6));add(r,ext(d,q.z,.09,.03)*.8,3.);add(r,ext(d-.055,q.z+.1,.05,.03)*.8,1.);add(r,box(q-vec3(0,.6,.08),vec3(.46,.13,.05),.04),1.);
  for(int i=0;i<3;i++){add(r,box(q-vec3(-.14,.26-float(i)*.24,.1),vec3(.3,.045,.03),.02),14.);add(r,box(q-vec3(.38,.26-float(i)*.24,.1),vec3(.1,.045,.03),.02),15.);}
  q=p-vec3(.48,-.46,.34);add(r,cylZ(q,.1,.4,.05),7.);add(r,ext(abs(length(q.xy)-.29)-.025,q.z-.1,.04,.015),6.);add(r,ext(chk(q.xy/.62)*.62-.05,q.z-.1,.05,.025),3.);` },
'todo-assign': { cat: 'weld', clear: true, yaw: .4, pitch: .16, map: `
  addw(r,worker(p-vec3(-.12,.1,0),7.,1.,7.));vec3 q=p-vec3(.56,-.5,.5);add(r,cylZ(q,.1,.38,.05),10.);add(r,ext(min(box2(q.xy,vec2(.22,.06),.02),box2(q.xy,vec2(.06,.22),.02)),q.z-.1,.05,.025),3.);` },
'todo-signup': { cat: 'proj', clear: true, yaw: .5, pitch: .24, at: [0, -.02, 0], map: `
  add(r,box(p-vec3(-.2,-.06,0),vec3(.5,.9,.4),.05),1.);add(r,box(p-vec3(-.2,.88,0),vec3(.56,.07,.46),.03),4.);add(r,box(p-vec3(.5,-.5,-.02),vec3(.3,.46,.34),.04),15.);
  for(int i=0;i<3;i++)for(int j=0;j<3;j++)add(r,box(p-vec3(-.5+float(i)*.3,.56-float(j)*.32,.4),vec3(.09,.1,.03),.015),(i+j)==2?9.:12.);
  for(int j=0;j<3;j++)add(r,box(p-vec3(.31,.56-float(j)*.32,.0),vec3(.03,.1,.16),.015),j==1?9.:12.);add(r,box(p-vec3(-.2,-.72,.41),vec3(.15,.24,.04),.02),4.);
  vec3 q=p-vec3(.56,-.44,.56);add(r,cylZ(q,.1,.38,.05),10.);add(r,ext(min(box2(q.xy,vec2(.22,.06),.02),box2(q.xy,vec2(.06,.22),.02)),q.z-.1,.05,.025),3.);` },
'todo-follow': { cat: 'elec', clear: true, yaw: .45, pitch: .2, map: `
  for(int i=0;i<2;i++){float s=i==0?1.:-1.;add(r,cylY(p-vec3(0,.84*s,0),.1,.62,.04),1.);add(r,cylY(p-vec3(0,.72*s,0),.05,.5,.02),4.);}
  for(int i=0;i<3;i++){float t=.5+float(i)*2.094;add(r,cylY(p-vec3(.53*cos(t),0,.53*sin(t)),.76,.045,.02),5.);}
  float l=length(p.xz),y=abs(p.y),R=mix(.075,.44,smoothstep(0.,.52,y));float d=max((l-R)*.7,y-.7);add(r,d,12.);add(r,max(d-.006,max(p.y+.3-.12*(1.-l/.44),-p.y-.7)),7.);add(r,max(d-.006,abs(p.y-.22)-.13),7.);` },
'todo-pay': { cat: 'maint', clear: true, yaw: .5, pitch: .3, at: [0, -.08, 0], map: `
  vec3 q=p-vec3(-.02,.2,-.34);q.xy*=rot(-.12);add(r,box(q,vec3(.92,.5,.06),.05),1.);add(r,box(q-vec3(0,0,.05),vec3(.8,.39,.03),.02),15.);add(r,cylZ(q-vec3(0,0,.08),.04,.24,.02),1.);
  for(int i=0;i<5;i++){vec3 c=p-vec3(-.36+.03*sin(float(i)*2.),-.9+float(i)*.17,.36);add(r,cylY(c,.08,.36,.03),7.);add(r,ext(abs(length(c.xz)-.36)-.012,abs(c.y)-.0,.03,.01),6.);}
  for(int i=0;i<3;i++){vec3 c=p-vec3(.4+.03*cos(float(i)*2.),-.9+float(i)*.17,.42);add(r,cylY(c,.08,.36,.03),7.);add(r,ext(abs(length(c.xz)-.36)-.012,abs(c.y)-.0,.03,.01),6.);}` },
'todo-done': { cat: 'maint', clear: true, ...F, map: `
  vec3 q=p-vec3(0,.02,0);add(r,ext(length(q.xy)-.78-.045*cos(atan(q.y,q.x)*12.),q.z,.17,.08)*.8,1.);add(r,ext(length(q.xy)-.58,q.z-.14,.06,.03),15.);add(r,ext(chk((q.xy-vec2(0,-.0))/1.35)*1.35-.1,q.z-.22,.09,.05),3.);
  q=p-vec3(.8,.72,.1);add(r,ext(star4(q.xy,.26)-.02,q.z,.07,.03)*.8,7.);q=p-vec3(-.86,.6,.1);add(r,ext(star4(q.xy,.17)-.02,q.z,.05,.03)*.8,7.);` },
};
