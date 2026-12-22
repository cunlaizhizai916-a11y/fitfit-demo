// トレーナーを1枚の絵から動かす。呼吸・まばたき・うなずき・笑顔・照明。計算式はアプリと同じ
const STRAPS = [['イエロー', '#FFE01B'], ['レッド', '#FF4A38'], ['ブルー', '#3D8BFF'], ['ホワイト', '#F4F4F4']];
const Trainer = (() => {
  const VS = 'attribute vec2 p;varying vec2 uv;void main(){uv=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
  const FS = `precision highp float;varying vec2 uv;uniform sampler2D art;uniform float breath,lid,tilt,nod,smile,light,face;uniform vec3 strap;
float hump(vec2 q,vec2 c,vec2 r){vec2 d=(q-c)/r;return exp(-dot(d,d));}
vec2 eye(vec2 q,float cx,float inner){float u=(q.x-cx)/46.,w=smoothstep(1.35,.9,abs(u)),v=clamp(u,-1.,1.),line=556.+6.*v*inner,arc=1.-v*v,top=line-21.*arc,low=line+6.*arc,a=top-13.,cur=mix(top,low-2.,lid*w),lash=4.;
 if(q.y>a&&q.y<cur+lash)q.y=a+(q.y-a)*(top+lash-a)/(cur+lash-a);return q;}
vec4 at(vec2 q){return q.x<.006||q.x>.994||q.y<0.||q.y>1.?vec4(0.):texture2D(art,q);}
void main(){vec2 k=vec2(1760.,2336.),q=uv*k;
 q.y+=breath*5.*smoothstep(2300.,1000.,q.y);q.x-=(q.x-880.)*breath*.004*hump(q,vec2(880.,1350.),vec2(900.,420.));
 float w=1.-smoothstep(860.,1130.,q.y),s=sin(-tilt*w),c=cos(tilt*w);vec2 n=vec2(880.,1010.),d=q-n;q=n+vec2(c*d.x-s*d.y,s*d.x+c*d.y);q.y-=w*nod;
 if(face>.5){q.y+=smile*.35*(hump(q,vec2(822.,512.),vec2(42.,24.))+hump(q,vec2(926.,512.),vec2(42.,24.)));q.y+=smile*(hump(q,vec2(800.,738.),vec2(34.,28.))+hump(q,vec2(960.,734.),vec2(34.,28.)));q=eye(eye(q,778.,1.),969.,-1.);}
 q/=k;vec4 o=at(q);vec3 r=o.rgb/max(o.a,.001);float g=dot(r,vec3(.30,.59,.11));g=mix(g,smoothstep(.02,.95,g),.75);
 float m=min(r.r,r.g)-r.b,y=smoothstep(.30,.48,m);y=max(y,smoothstep(.05,.12,m)*smoothstep(.80,.90,r.g)*(1.-smoothstep(.05,.09,abs(r.r-r.g))));
 vec3 lit=mix(vec3(g),strap*min(r.g*1.12,1.),y);float e=0.;
 for(int i=1;i<=4;i++){float d2=.0045*float(i);e+=4.-at(q+vec2(d2,0.)).a-at(q-vec2(d2,0.)).a-at(q-vec2(0.,d2)).a-at(q-vec2(d2)*.7).a;}
 e=smoothstep(0.,9.,e);float on=smoothstep(0.,.35,light*1.5-uv.x-.12);gl_FragColor=vec4(mix(vec3(.015)+e*.75,lit+e*.18,on)*o.a,o.a);}`;
  const W = 660, H = 876, src = document.createElement('canvas'); src.width = W; src.height = H;
  const gl = src.getContext('webgl', { premultipliedAlpha: true, preserveDrawingBuffer: true }), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const arts = {}, live = new WeakMap(); let loc, ok = false;
  if (gl) {
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }, p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p); ok = gl.getProgramParameter(p, gl.LINK_STATUS);
    if (ok) { gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, 'p'); const a = gl.getAttribLocation(p, 'p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0); loc = n => gl.getUniformLocation(p, n); }
  }
  const art = name => {
    if (arts[name]) return arts[name];
    const a = arts[name] = { img: new Image(), tex: null }; a.img.src = `img/${name}.webp`;
    a.img.onload = () => { if (!ok) return; a.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, a.tex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, a.img); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); };
    return a;
  };
  let last = performance.now();
  const draw = now => {
    const dt = Math.min(.05, (now - last) / 1000), t = calm ? 1 : now / 1000; last = now;
    for (const c of document.querySelectorAll('canvas.tr')) {
      const a = art(c.dataset.art); if (!a.img.complete || !a.img.naturalWidth) continue;
      const g = c.getContext('2d'); if (c.width !== W) { c.width = W; c.height = H; }
      if (!ok) { if (!live.has(c)) { live.set(c, 1); g.filter = 'grayscale(1) contrast(1.1)'; g.drawImage(a.img, 0, 0, W, H); } continue; }
      if (!a.tex) continue;
      const to = { smile: +c.dataset.smile || 0, nod: calm ? 0 : +c.dataset.nod || 0, light: c.dataset.light === undefined ? 1 : +c.dataset.light }, v = live.get(c) || { smile: to.smile, nod: 0, light: to.light }, k = calm ? 1 : 1 - Math.exp(-9 * dt);
      v.smile += (to.smile - v.smile) * k; v.nod += (to.nod - v.nod) * k; v.light = calm ? to.light : v.light + Math.max(-dt * 6, Math.min(dt * 2.6, to.light - v.light)); live.set(c, v);
      const h = STRAPS[+c.dataset.strap || 0][1], blink = (t + 1) % 3.7;
      gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.bindTexture(gl.TEXTURE_2D, a.tex);
      const set = (n, x) => gl.uniform1f(loc(n), x);
      set('breath', Math.sin(t * 1.7)); set('lid', calm ? 0 : Math.max(0, 1 - Math.abs(blink - .09) / .09)); set('tilt', .012 * Math.sin(t * .8)); set('nod', v.nod); set('smile', v.smile); set('light', v.light); set('face', c.dataset.art === 'okuyama' ? 1 : 0);
      gl.uniform3f(loc('strap'), ...[1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255)); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      g.clearRect(0, 0, W, H); g.drawImage(src, 0, 0);
    }
    requestAnimationFrame(draw);
  };
  requestAnimationFrame(draw);
  return { load: art };
})();
