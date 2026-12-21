import{n as e,t}from"./SandboxStage.astro_astro_type_script_index_0_lang.ZYr6rzGp.js";var n={"alien-core":0,"torus-gyroid":1,mandelbulb:2,menger:3,"infinite-pillars":4},r={neon:0,solar:1,ice:2,obsidian:3},i=new Set(Object.keys(n)),a=new Set(Object.keys(r)),o=[{kind:`readout`,id:`telemetry`,columns:3,items:[{id:`backend`,label:{tr:`MOTOR`,en:`BACKEND`},value:`GL2`,tone:`pink`},{id:`sceneTag`,label:{tr:`SAHNE`,en:`SCENE`},value:`CORE`,tone:`cyan`},{id:`stepsTag`,label:{tr:`ADIM`,en:`STEPS`},value:`72`,tone:`yellow`}]},{kind:`preset`,id:`scene`,label:{tr:`SDF SAHNELERİ`,en:`SDF SCENES`},activeId:`alien-core`,columns:2,options:[{id:`alien-core`,label:{tr:`UZAYLI ÇEKİRDEK`,en:`ALIEN CORE`}},{id:`torus-gyroid`,label:{tr:`TORUS GYROİD`,en:`TORUS GYROID`}},{id:`mandelbulb`,label:{tr:`MANDELBULB`,en:`MANDELBULB`}},{id:`menger`,label:{tr:`MENGER SÜNGERİ`,en:`MENGER SPONGE`}},{id:`infinite-pillars`,label:{tr:`SONSUZ SÜTUNLAR`,en:`INFINITE PILLARS`}}]},{kind:`select`,id:`palette`,label:{tr:`RENK PALETİ`,en:`PALETTE`},value:`neon`,options:[{value:`neon`,label:{tr:`Neon Siber (Pembe/Camgöbeği)`,en:`Cyber Neon (Pink/Cyan)`}},{value:`solar`,label:{tr:`Solar Plazma (Altın/Kızıl)`,en:`Solar Plasma (Gold/Crimson)`}},{value:`ice`,label:{tr:`Buzul Kristal (Mavi/Beyaz)`,en:`Glacial Crystal (Ice/White)`}},{value:`obsidian`,label:{tr:`Obsidyen & Zümrüt`,en:`Obsidian & Emerald`}}]},{kind:`slider`,id:`morph`,label:{tr:`CSG MORF`,en:`CSG MORPH`},min:0,max:1,step:.02,value:.5,precision:2},{kind:`slider`,id:`smoothK`,label:{tr:`PÜRÜZSÜZ BİRLEŞİM (k)`,en:`SMOOTH-MIN (k)`},min:.05,max:1.2,step:.05,value:.45,precision:2},{kind:`slider`,id:`maxSteps`,label:{tr:`IŞIN ADIMI`,en:`MARCH STEPS`},min:24,max:112,step:8,value:72},{kind:`slider`,id:`aoStrength`,label:{tr:`ORTAM OKLÜZYONU`,en:`AMBIENT OCCLUSION`},min:0,max:1.5,step:.05,value:.85,precision:2},{kind:`toggle`,id:`shadows`,label:{tr:`YUMUŞAK GÖLGELER`,en:`SOFT SHADOWS`},value:!0,onLabel:{tr:`AÇIK`,en:`ON`},offLabel:{tr:`KAPALI`,en:`OFF`}},{kind:`toggle`,id:`autoOrbit`,label:{tr:`OTOMATİK YÖRÜNGE`,en:`AUTO ORBIT`},value:!0,onLabel:{tr:`AÇIK`,en:`ON`},offLabel:{tr:`MANUEL`,en:`MANUAL`}}],s=`#version 300 es
precision highp float;
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`,c=`
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`,l=`
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uOrbit;
uniform float uDist;
uniform float uScene;
uniform float uPalette;
uniform float uMorph;
uniform float uSmoothK;
uniform float uMaxSteps;
uniform float uAoStrength;
uniform float uShadows;

mat2 rot2(float a) {
  float c = cos(a), s = sin(a);
  return mat2(c, -s, s, c);
}

float smin(float a, float b, float k) {
  float kk = max(k, 0.001);
  float h = clamp(0.5 + 0.5 * (b - a) / kk, 0.0, 1.0);
  return mix(b, a, h) - kk * h * (1.0 - h);
}

float sdSphere(vec3 p, float r) {
  return length(p) - r;
}

float sdTorus(vec3 p, vec2 t) {
  vec2 q = vec2(length(p.xz) - t.x, p.y);
  return length(q) - t.y;
}

float sdBox(vec3 p, vec3 b) {
  vec3 q = abs(p) - b;
  return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0);
}

float sdOctahedron(vec3 p, float s) {
  vec3 ap = abs(p);
  return (ap.x + ap.y + ap.z - s) * 0.57735027;
}

float sdMandelbulb(vec3 p) {
  vec3 z = p;
  float dr = 1.0;
  float r = 0.0;
  float power = 6.0 + uMorph * 4.0;
  for (int i = 0; i < 6; i++) {
    r = length(z);
    if (r > 2.2) break;
    float theta = acos(clamp(z.z / max(r, 1e-4), -1.0, 1.0));
    float phi = length(z.xy) < 1e-6 ? 0.0 : atan(z.y, z.x);
    float safeR = max(r, 1e-6);
    dr = pow(safeR, power - 1.0) * power * dr + 1.0;
    float zr = pow(safeR, power);
    theta *= power;
    phi *= power;
    z = zr * vec3(sin(theta) * cos(phi), sin(phi) * sin(theta), cos(theta)) + p;
  }
  return 0.5 * log(max(r, 1e-4)) * r / max(dr, 1e-4);
}

float sdMenger(vec3 p) {
  float d = sdBox(p, vec3(1.0));
  float s = 1.0;
  for (int m = 0; m < 4; m++) {
    vec3 a = mod(p * s, 2.0) - 1.0;
    s *= 3.0;
    vec3 r = abs(1.0 - 3.0 * abs(a));
    float da = max(r.x, r.y);
    float db = max(r.y, r.z);
    float dc = max(r.z, r.x);
    float c = (min(da, min(db, dc)) - (0.95 + 0.15 * uMorph)) / s;
    d = max(d, c);
  }
  return d;
}

vec2 mapScene(vec3 p) {
  float t = uTime;
  int sc = int(uScene + 0.5);
  float d = 100.0;
  float matId = 1.0;

  if (sc == 0) {
    // Alien Core: smooth-min CSG morphing sphere + pulsing octahedron + orbiting blobs + gyroid ripples
    vec3 q = p;
    q.xz = rot2(t * 0.45) * q.xz;
    q.xy = rot2(t * 0.27) * q.xy;
    float core = mix(sdSphere(q, 0.85), sdOctahedron(q, 1.32), uMorph);
    float gyr = (sin(q.x * 5.0 + t) * cos(q.y * 5.0) + sin(q.y * 5.0) * cos(q.z * 5.0 + t) + sin(q.z * 5.0) * cos(q.x * 5.0)) * 0.055;
    core += gyr;

    vec3 b1 = vec3(cos(t * 1.1) * 1.15, sin(t * 0.9) * 0.65, sin(t * 1.1) * 1.15);
    vec3 b2 = vec3(cos(-t * 0.8 + 2.1) * 1.1, cos(t * 1.3) * 0.7, sin(-t * 0.8 + 2.1) * 1.1);
    float sat = min(sdSphere(p - b1, 0.34), sdSphere(p - b2, 0.3));
    d = smin(core, sat, uSmoothK);
    float ring = sdTorus(vec3(q.x, q.y * 1.1, q.z), vec2(1.35, 0.08 + 0.04 * uMorph));
    float prev = d;
    d = smin(d, ring, uSmoothK * 0.5);
    matId = ring < prev ? 2.0 : 1.0;
  } else if (sc == 1) {
    // Torus-Gyroid: twisted torus intersected with periodic gyroid surface
    vec3 q = p;
    q.xz = rot2(t * 0.35) * q.xz;
    float twist = (0.4 + uMorph * 1.4) * q.y;
    q.xz = rot2(twist) * q.xz;
    float tor = sdTorus(q, vec2(1.05, 0.42));
    float gScale = 5.5 + uMorph * 3.0;
    float gyr = abs(dot(sin(q * gScale), cos(q.yzx * gScale))) / gScale - 0.05;
    d = max(tor, -gyr);
    float inner = sdSphere(p, 0.42 + 0.1 * sin(t * 2.0));
    float d2 = smin(d, inner, uSmoothK);
    matId = inner < d ? 2.0 : 1.0;
    d = d2;
  } else if (sc == 2) {
    // Mandelbulb
    vec3 q = p;
    q.xz = rot2(t * 0.25) * q.xz;
    q.yz = rot2(sin(t * 0.2) * 0.35) * q.yz;
    d = sdMandelbulb(q);
    matId = 1.0 + clamp(length(q) * 0.7, 0.0, 1.0);
  } else if (sc == 3) {
    // Menger Sponge
    vec3 q = p;
    q.xz = rot2(t * 0.28) * q.xz;
    q.xy = rot2(t * 0.17) * q.xy;
    d = sdMenger(q);
    matId = 1.0 + 0.5 * sin(length(q) * 4.0);
  } else {
    // Infinite Pillars cathedral
    vec3 q = p;
    q.z += t * 0.85;
    vec3 cell = q;
    cell.xz = mod(q.xz + 1.5, 3.0) - 1.5;
    float pillar = sdBox(cell, vec3(0.32 + 0.12 * uMorph, 3.5, 0.32 + 0.12 * uMorph)) - 0.04;
    float ribs = sdTorus(vec3(cell.x, mod(cell.y + 0.45, 0.9) - 0.45, cell.z), vec2(0.42, 0.07));
    float arch = smin(pillar, ribs, uSmoothK * 0.4);
    float flr = p.y + 1.25 + 0.12 * sin(q.x * 1.6 + t) * cos(q.z * 1.6);
    d = smin(arch, flr, uSmoothK * 0.6);
    matId = flr < arch ? 2.0 : 1.0;
  }

  // Ground plane for non-infinite scenes
  if (sc != 4) {
    float floorD = p.y + 1.55;
    if (floorD < d) {
      d = floorD;
      matId = 0.0;
    }
  }
  return vec2(d, matId);
}

vec3 calcNormal(vec3 p) {
  vec2 e = vec2(0.0018, -0.0018);
  return normalize(
    e.xyy * mapScene(p + e.xyy).x +
    e.yyx * mapScene(p + e.yyx).x +
    e.yxy * mapScene(p + e.yxy).x +
    e.xxx * mapScene(p + e.xxx).x
  );
}

float calcSoftShadow(vec3 ro, vec3 rd) {
  if (uShadows < 0.5) return 1.0;
  float res = 1.0;
  float t = 0.05;
  for (int i = 0; i < 24; i++) {
    float h = mapScene(ro + rd * t).x;
    res = min(res, 10.0 * h / max(t, 0.001));
    t += clamp(h, 0.03, 0.35);
    if (res < 0.005 || t > 10.0) break;
  }
  return clamp(res, 0.0, 1.0);
}

float calcAO(vec3 pos, vec3 nor) {
  float occ = 0.0;
  float sca = 1.0;
  for (int i = 0; i < 5; i++) {
    float h = 0.02 + 0.14 * float(i);
    float d = mapScene(pos + h * nor).x;
    occ += (h - d) * sca;
    sca *= 0.72;
  }
  return clamp(1.0 - 2.2 * uAoStrength * occ, 0.0, 1.0);
}

vec3 getPalette(float matId, float fresnel) {
  int pal = int(uPalette + 0.5);
  vec3 cA, cB, cRim;
  if (pal == 0) {
    cA = vec3(1.0, 0.16, 0.52);
    cB = vec3(0.0, 0.94, 1.0);
    cRim = vec3(1.0, 0.9, 0.0);
  } else if (pal == 1) {
    cA = vec3(1.0, 0.42, 0.1);
    cB = vec3(1.0, 0.85, 0.18);
    cRim = vec3(1.0, 0.18, 0.32);
  } else if (pal == 2) {
    cA = vec3(0.18, 0.65, 1.0);
    cB = vec3(0.75, 0.95, 1.0);
    cRim = vec3(0.65, 0.85, 1.0);
  } else {
    cA = vec3(0.08, 0.1, 0.12);
    cB = vec3(0.06, 0.85, 0.55);
    cRim = vec3(0.64, 0.95, 0.25);
  }
  if (matId < 0.5) return vec3(0.07, 0.08, 0.11);
  vec3 base = mix(cA, cB, clamp(matId - 1.0, 0.0, 1.0));
  return mix(base, cRim, fresnel * 0.75);
}

vec3 acesToneMap(vec3 x) {
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}

vec4 shadePixel(vec2 fragCoord) {
  vec2 uv = (fragCoord - 0.5 * uRes) / max(uRes.y, 1.0);

  float yaw = uOrbit.x;
  float pitch = uOrbit.y;
  vec3 ro = vec3(
    sin(yaw) * cos(pitch) * uDist,
    sin(pitch) * uDist + 0.25,
    cos(yaw) * cos(pitch) * uDist
  );
  vec3 ta = vec3(0.0, 0.0, 0.0);
  vec3 ww = normalize(ta - ro);
  vec3 uu = normalize(cross(ww, vec3(0.0, 1.0, 0.0)));
  vec3 vv = cross(uu, ww);
  vec3 rd = normalize(uv.x * uu + uv.y * vv + 1.55 * ww);

  vec3 bg = mix(vec3(0.02, 0.03, 0.06), vec3(0.08, 0.04, 0.12), clamp(uv.y + 0.5, 0.0, 1.0));
  vec3 col = bg;

  float t = 0.0;
  float matId = -1.0;
  int maxI = int(uMaxSteps + 0.5);
  for (int i = 0; i < 112; i++) {
    if (i >= maxI) break;
    vec2 h = mapScene(ro + rd * t);
    if (h.x < 0.0015) {
      matId = h.y;
      break;
    }
    t += h.x;
    if (t > 24.0) break;
  }

  if (matId >= 0.0) {
    vec3 pos = ro + rd * t;
    vec3 nor = calcNormal(pos);
    vec3 lig = normalize(vec3(0.65, 0.85, 0.45));
    vec3 hal = normalize(lig - rd);

    float dif = clamp(dot(nor, lig), 0.0, 1.0);
    float sha = calcSoftShadow(pos + nor * 0.015, lig);
    float ao = calcAO(pos, nor);
    float spe = pow(clamp(dot(nor, hal), 0.0, 1.0), 32.0) * dif * sha;
    float fre = pow(clamp(1.0 + dot(nor, rd), 0.0, 1.0), 3.5);

    vec3 albedo = getPalette(matId, fre);
    if (matId < 0.5) {
      // Subtle floor grid checker
      vec2 g = abs(fract(pos.xz * 1.2 - 0.5) - 0.5);
      float gridLine = smoothstep(0.04, 0.0, min(g.x, g.y));
      albedo += vec3(0.0, 0.45, 0.55) * gridLine * 0.35;
    }

    vec3 lin = vec3(0.0);
    lin += 1.45 * dif * sha * vec3(1.0, 0.96, 0.92);
    lin += 0.32 * ao * vec3(0.35, 0.55, 0.85);
    lin += 0.65 * fre * ao * vec3(0.9, 0.95, 1.0);

    col = albedo * lin + spe * vec3(1.0, 0.95, 0.9) * 0.85;
    float fog = 1.0 - exp(-0.018 * t * t);
    col = mix(col, bg, clamp(fog, 0.0, 1.0));
  }

  col = acesToneMap(col);
  col = pow(col, vec3(1.0 / 2.2));
  return vec4(col, 1.0);
}
`,u=`#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;
${l}
void main() {
  outColor = shadePixel(gl_FragCoord.xy);
}
`,d=`
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 vUv;
${l}
void main() {
  gl_FragColor = shadePixel(gl_FragCoord.xy);
}
`,f=[[255,42,133,0,240,255],[255,110,28,255,220,48],[48,170,255,200,245,255],[30,40,48,16,220,140]];function p(e,t,n){let r=Math.max(n,.001),i=Math.max(0,Math.min(1,.5+.5*(t-e)/r));return t*(1-i)+e*i-r*i*(1-i)}function m(e,t,n,r,i,a){let o=Math.abs(e)-r,s=Math.abs(t)-i,c=Math.abs(n)-a;return Math.hypot(Math.max(o,0),Math.max(s,0),Math.max(c,0))+Math.min(Math.max(o,Math.max(s,c)),0)}function h(e,t,n,r,i,a,o,s){let c=100,l=1;if(i===0){let i=Math.cos(r*.45),s=Math.sin(r*.45),u=e*i-n*s,d=e*s+n*i,f=Math.hypot(u,t,d)-.85,m=(Math.abs(u)+Math.abs(t)+Math.abs(d)-1.32)*.57735,h=f*(1-a)+m*a,g=Math.cos(r*1.1)*1.15,_=Math.sin(r*.9)*.65,v=Math.sin(r*1.1)*1.15;c=p(h,Math.hypot(e-g,t-_,n-v)-.34,o);let y=Math.hypot(u,d)-1.35,b=Math.hypot(y,t)-.1;l=b<c?2:1,c=p(c,b,o*.5)}else if(i===1){let i=Math.cos(r*.35),s=Math.sin(r*.35),u=e*i-n*s,d=e*s+n*i,f=Math.hypot(Math.hypot(u,d)-1.05,t)-.42,m=5.5+a*3,h=Math.abs(Math.sin(u*m)*Math.cos(t*m)+Math.sin(t*m)*Math.cos(d*m)+Math.sin(d*m)*Math.cos(u*m))/m-.05,g=Math.max(f,-h),_=Math.hypot(e,t,n)-.44;l=_<g?2:1,c=p(g,_,o)}else if(i===2){let i=Math.cos(r*.25),o=Math.sin(r*.25),s=e*i-n*o,u=e*o+n*i,d=s,f=t,p=u,m=1,h=0,g=6+a*4;for(let e=0;e<4&&(h=Math.hypot(d,f,p),!(h>2.2));e++){let e=Math.acos(Math.max(-1,Math.min(1,p/Math.max(h,1e-4))))*g,n=Math.atan2(f,d)*g;m=Math.max(h,1e-4)**(g-1)*g*m+1;let r=h**+g;d=r*Math.sin(e)*Math.cos(n)+s,f=r*Math.sin(n)*Math.sin(e)+t,p=r*Math.cos(e)+u}c=.5*Math.log(Math.max(h,1e-4))*h/Math.max(m,1e-4),l=1.4}else if(i===3){let i=Math.cos(r*.28),a=Math.sin(r*.28),o=e*i-n*a,s=e*a+n*i;c=m(o,t,s,1,1,1);let u=1;for(let e=0;e<3;e++){let e=(o*u%2+2)%2-1,n=(t*u%2+2)%2-1,r=(s*u%2+2)%2-1;u*=3;let i=Math.abs(1-3*Math.abs(e)),a=Math.abs(1-3*Math.abs(n)),l=Math.abs(1-3*Math.abs(r)),d=(Math.min(Math.max(i,a),Math.min(Math.max(a,l),Math.max(l,i)))-1)/u;c=Math.max(c,d)}l=1.2}else{let i=n+r*.85,s=m(((e+1.5)%3+3)%3-1.5,t,((i+1.5)%3+3)%3-1.5,.34+.1*a,3.5,.34+.1*a)-.04,u=t+1.25;l=u<s?2:1,c=p(s,u,o*.6)}if(i!==4){let e=t+1.55;e<c&&(c=e,l=0)}return s[0]=c,s[1]=l,c}function g(t,n,r){let i=t.createShader(n);if(!i)return null;if(t.shaderSource(i,r),t.compileShader(i),!t.getShaderParameter(i,t.COMPILE_STATUS)){let n=t.getShaderInfoLog(i)||`unknown compile error`;return e(`sdf-raymarcher:shader-compile`,`GLSL compile failed: ${n}`),t.deleteShader(i),null}return i}function _(t){let n=t.gl,r=t.glVersion;if(!n||r!==1&&r!==2||n.isContextLost())return null;let i=r===2?s:c,a=r===2?u:d,o=g(n,n.VERTEX_SHADER,i);if(!o)return null;let l=g(n,n.FRAGMENT_SHADER,a);if(!l)return n.deleteShader(o),null;let f=n.createProgram();if(!f)return n.deleteShader(o),n.deleteShader(l),null;if(n.attachShader(f,o),n.attachShader(f,l),n.linkProgram(f),!n.getProgramParameter(f,n.LINK_STATUS)){let t=n.getProgramInfoLog(f)||`unknown link error`;return e(`sdf-raymarcher:program-link`,`GLSL link failed: ${t}`),n.deleteProgram(f),n.deleteShader(o),n.deleteShader(l),null}let p=n.createBuffer();if(!p)return n.deleteProgram(f),n.deleteShader(o),n.deleteShader(l),null;let m=new Float32Array([-1,-1,3,-1,-1,3]),h=null;if(r===2){let e=n;h=e.createVertexArray(),e.bindVertexArray(h)}n.bindBuffer(n.ARRAY_BUFFER,p),n.bufferData(n.ARRAY_BUFFER,m,n.STATIC_DRAW);let _=n.getAttribLocation(f,`aPos`);return _>=0&&(n.enableVertexAttribArray(_),n.vertexAttribPointer(_,2,n.FLOAT,!1,0,0)),r===2&&n.bindVertexArray(null),n.bindBuffer(n.ARRAY_BUFFER,null),{gl:n,version:r,program:f,vs:o,fs:l,vbo:p,vao:h,posLoc:_,uRes:n.getUniformLocation(f,`uRes`),uTime:n.getUniformLocation(f,`uTime`),uOrbit:n.getUniformLocation(f,`uOrbit`),uDist:n.getUniformLocation(f,`uDist`),uScene:n.getUniformLocation(f,`uScene`),uPalette:n.getUniformLocation(f,`uPalette`),uMorph:n.getUniformLocation(f,`uMorph`),uSmoothK:n.getUniformLocation(f,`uSmoothK`),uMaxSteps:n.getUniformLocation(f,`uMaxSteps`),uAoStrength:n.getUniformLocation(f,`uAoStrength`),uShadows:n.getUniformLocation(f,`uShadows`)}}function v(o){let s=`alien-core`,c=`neon`,l=.5,u=.45,d=72,p=.85,m=!0,g=!0,v=.55,y=.28,b=3.8,x=!1,S=0,C=0,w=0,T=0,E=0,D=_(o),O=!1,k=null,A=null,j=null,M=new Float64Array(2),N=new AbortController;function P(){k||=o.requestFallback2d(),k&&!A&&(A=o.createAuxCanvas(144,90),j=null)}D||P(),o.canvas&&typeof o.canvas.addEventListener==`function`&&o.gl&&(o.canvas.addEventListener(`webglcontextlost`,e=>{e.preventDefault(),O=!0,D=null,F()},{signal:N.signal}),o.canvas.addEventListener(`webglcontextrestored`,()=>{O=!1,D=_(o),D?T>0&&E>0&&D.gl.viewport(0,0,T,E):(e(`sdf-raymarcher:context-restore-failed`,`WebGL context restore failed; switching to 2D CPU fallback`),P()),F()},{signal:N.signal}));function F(){if(o.setReadout(`sceneTag`,{"alien-core":`CORE`,"torus-gyroid":`GYROID`,mandelbulb:`BULB`,menger:`MENGER`,"infinite-pillars":`PILLARS`}[s],`cyan`),o.setReadout(`stepsTag`,String(Math.round(d)),`yellow`),O){o.setReadout(`backend`,`GL-LOST`,`yellow`),o.setStatus(o.locale===`tr`?`WEBGL BAĞLAMI KAYBOLDU`:`WEBGL CONTEXT LOST`,`yellow`);return}let e=D?D.version===2?`GL2`:`GL1`:`2D-CPU`;o.setReadout(`backend`,e,D?`pink`:`yellow`),o.setStatus(D?o.locale===`tr`?`WEBGL${D.version} AKTİF`:`WEBGL${D.version} ACTIVE`:o.locale===`tr`?`2D CPU YEDEK`:`2D CPU FALLBACK`,D?`lime`:`yellow`)}function I(e){if(C<=0||w<=0)return;let t=n[s],i=r[c],a=Math.min(36,Math.max(14,Math.round(d*.45))),o=Math.sin(v)*Math.cos(y)*b,m=Math.sin(y)*b+.25,g=Math.cos(v)*Math.cos(y)*b,_=Math.hypot(-o,-m,-g)||1,x=-o/_,T=-m/_,E=-g/_,D=-E,O=x,k=Math.hypot(D,O)||1,N=D/k,P=O/k,F=-T*P,I=P*x-N*E,L=N*T,R=f[i]??f[0];!j&&A&&typeof A.ctx.createImageData==`function`&&(j=A.ctx.createImageData(144,90));let z=j,B=z?z.data:null,V=C/144,H=w/90,U=C/Math.max(1,w);for(let n=0;n<90;n++){let r=.5-(n+.5)/90;for(let i=0;i<144;i++){let s=((i+.5)/144-.5)*U,c=s*N+r*F+1.55*x,d=r*I+1.55*T,f=s*P+r*L+1.55*E,_=Math.hypot(c,d,f)||1;c/=_,d/=_,f/=_;let v=0,y=-1;for(let e=0;e<a;e++){let e=h(o+c*v,m+d*v,g+f*v,S,t,l,u,M);if(e<.012){y=M[1];break}if(v+=e,v>14)break}let b=8,C=10,w=20;if(y>=0){let e=o+c*v,n=m+d*v,r=g+f*v,i=.01,a=h(e+i,n,r,S,t,l,u,M)-h(e-i,n,r,S,t,l,u,M),s=h(e,n+i,r,S,t,l,u,M)-h(e,n-i,r,S,t,l,u,M),_=h(e,n,r+i,S,t,l,u,M)-h(e,n,r-i,S,t,l,u,M),x=Math.hypot(a,s,_)||1,T=a/x,E=s/x,D=_/x,O=Math.max(.08,T*.57+E*.72+D*.38),k=Math.max(0,1+(T*c+E*d+D*f))**3,A=Math.max(.25,1-.35*p*(1-O)),j=Math.exp(-.025*v*v),N=y<.5?0:Math.min(1,Math.max(0,y-1)),P=y<.5?28:R[0]*(1-N)+R[3]*N,F=y<.5?34:R[1]*(1-N)+R[4]*N,I=y<.5?46:R[2]*(1-N)+R[5]*N;b=Math.min(255,Math.max(0,(P*O*A+k*140)*j+8*(1-j)|0)),C=Math.min(255,Math.max(0,(F*O*A+k*160)*j+10*(1-j)|0)),w=Math.min(255,Math.max(0,(I*O*A+k*190)*j+20*(1-j)|0))}if(B){let e=(n*144+i)*4;B[e]=b,B[e+1]=C,B[e+2]=w,B[e+3]=255}else e.fillStyle=`rgb(${b},${C},${w})`,e.fillRect(i*V,n*H,V+.6,H+.6)}}z&&A&&(A.ctx.putImageData(z,0,0),e.imageSmoothingEnabled=!0,e.drawImage(A.canvas,0,0,C,w))}return F(),{resize(e){C=e.width,w=e.height,T=e.pixelWidth,E=e.pixelHeight,D&&!O&&!D.gl.isContextLost()&&T>0&&E>0&&D.gl.viewport(0,0,T,E)},update(e){let n=t(e,0,.1,1/60);S+=n,g&&!x&&(v+=n*.32)},render(){if(!O){if(D){if(T<=0||E<=0)return;let e=D.gl;if(e.isContextLost())return;e.viewport(0,0,T,E),e.useProgram(D.program),e.uniform2f(D.uRes,T,E),e.uniform1f(D.uTime,S),e.uniform2f(D.uOrbit,v,y),e.uniform1f(D.uDist,b),e.uniform1f(D.uScene,n[s]),e.uniform1f(D.uPalette,r[c]),e.uniform1f(D.uMorph,l),e.uniform1f(D.uSmoothK,u),e.uniform1f(D.uMaxSteps,d),e.uniform1f(D.uAoStrength,p),e.uniform1f(D.uShadows,+!!m),D.version===2&&D.vao?(e.bindVertexArray(D.vao),e.drawArrays(e.TRIANGLES,0,3),e.bindVertexArray(null)):(e.bindBuffer(e.ARRAY_BUFFER,D.vbo),D.posLoc>=0&&(e.enableVertexAttribArray(D.posLoc),e.vertexAttribPointer(D.posLoc,2,e.FLOAT,!1,0,0)),e.drawArrays(e.TRIANGLES,0,3),e.bindBuffer(e.ARRAY_BUFFER,null))}else k&&I(k)}},onControl(e,n){e===`palette`&&typeof n==`string`&&a.has(n)?c=n:e===`morph`?l=t(n,0,1,l):e===`smoothK`?u=t(n,.05,1.2,u):e===`maxSteps`?(d=t(n,24,112,d),F()):e===`aoStrength`?p=t(n,0,1.5,p):e===`shadows`?m=!!n:e===`autoOrbit`&&(g=!!n)},onPreset(e,t){e===`scene`&&i.has(t)&&(s=t,o.setActivePreset(`scene`,s),F())},onReset(){s=`alien-core`,c=`neon`,l=.5,u=.45,d=72,p=.85,m=!0,g=!0,v=.55,y=.28,b=3.8,S=0,o.setActivePreset(`scene`,s),o.setParam(`palette`,c),o.setParam(`morph`,l),o.setParam(`smoothK`,u),o.setParam(`maxSteps`,d),o.setParam(`aoStrength`,p),o.setParam(`shadows`,m),o.setParam(`autoOrbit`,g),F()},onPointerDown(){x=!0},onPointerMove(e){x&&e.down&&(v-=t(e.dx,-200,200,0)*.009,y=t(y+t(e.dy,-200,200,0)*.007,-1.15,1.15,y))},onPointerUp(){x=!1},onPointerLeave(){x=!1},onWheel(e){let n=t(e.deltaY,-300,300,0);b=t(b*Math.exp(n*.0012),1.8,9,b)},dispose(){if(N.abort(),D){let t=D.gl;if(!t.isContextLost())try{t.useProgram(null),t.bindBuffer(t.ARRAY_BUFFER,null),D.version===2&&D.vao&&(t.bindVertexArray(null),t.deleteVertexArray(D.vao)),t.deleteBuffer(D.vbo),t.deleteProgram(D.program),t.deleteShader(D.vs),t.deleteShader(D.fs)}catch(t){e(`sdf-raymarcher:gl-dispose`,`Error disposing WebGL resources`,t)}D=null}O=!1,k=null,A=null,j=null}}}var y={slug:`sdf-raymarcher`,backend:`webgl2`,hudTitle:{tr:`GPU SDF RAYMARCHER`,en:`GPU SDF RAYMARCHER`},tip:{tr:`Sürükle: kamera yörüngesi · Tekerlek: yakınlaştır · 5 CSG & fraktal sahne`,en:`Drag: orbit camera · Wheel: zoom · 5 smooth-min CSG & fractal scenes`},accentColor:`#ff2a85`,controls:o,webglOptions:{antialias:!1,depth:!1,stencil:!1,powerPreference:`high-performance`},maxDpr:2,showTransport:!0,showAudioToggle:!1,cursor:`grab`,create:v};export{y as default};