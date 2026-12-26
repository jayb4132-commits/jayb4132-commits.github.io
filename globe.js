// Sample the equirectangular atlas on the visible hemisphere of a unit sphere.
function travelGlobe(fallback) {
  const panel = el("div", "", "globe");
  panel.append(fallback);
  const atlas = new Image();
  atlas.onload = () => {
    const source = document.createElement("canvas");
    const w = source.width = atlas.width, h = source.height = atlas.height;
    const sourceCtx = source.getContext("2d");
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!sourceCtx || !ctx) return;
    sourceCtx.drawImage(atlas, 0, 0);
    const pixels = new Uint32Array(sourceCtx.getImageData(0, 0, w, h).data.buffer);
    canvas.tabIndex = 0;
    canvas.setAttribute("role","group");
    canvas.setAttribute("aria-label","Globe of visited places. Use arrow keys to rotate, Home to reset.");
    const sphere = el("div", "", "sphere");
    sphere.append(canvas);
    const controls = el("div", "", "globe-controls");
    let lon = -39, lat = 27, drag = null, frame, speed = 0;
    const rad = Math.PI/180;
    const clamp = a => Math.max(-89,Math.min(89,a));
    function draw(moving = false) {
      const n = moving ? 400 : 920;
      if (canvas.width !== n) canvas.width = canvas.height = n;
      const data = ctx.createImageData(n,n);
      const output = new Uint32Array(data.data.buffer);
      const cos = Math.cos(lat*rad), sin = Math.sin(lat*rad);
      const shift = w * (.5 + (lon % 360)/360);
      for (let j=0; j<n; j++) {
        const y = 1-(2*j+1)/n, span = 1-y*y;
        const start = Math.floor(n*(1-Math.sqrt(span))/2);
        for (let i=start; i<n-start; i++) {
          const x = (2*i+1)/n-1;
          if (x*x > span) continue;
          const z = Math.sqrt(span-x*x);
          const u = Math.floor(shift+w*Math.atan2(x,z*cos-y*sin)/(2*Math.PI)+w)%w;
          const v = Math.min(h-1,Math.floor(h*(.5-Math.asin(y*cos+z*sin)/Math.PI)));
          output[j*n+i] = pixels[v*w+u];
        }
      }
      ctx.putImageData(data,0,0);
    }
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    function coast() {
      if (!panel.isConnected) return;
      if (Math.abs(speed)<.12 || calm.matches) return draw();
      lon += speed;
      speed *= .92;
      draw(true);
      frame = requestAnimationFrame(coast);
    }
    canvas.onpointerdown = e => {
      if (!e.isPrimary || e.button !== 0) return;
      cancelAnimationFrame(frame);
      canvas.setPointerCapture(e.pointerId);
      drag = e;
      speed = 0;
    };
    canvas.onpointermove = e => {
      if (!drag || e.pointerId !== drag.pointerId) return;
      const scale = 145/canvas.clientWidth;
      const delta = (drag.clientX-e.clientX)*scale;
      speed = Math.max(-6,Math.min(6,delta*16/Math.max(8,e.timeStamp-drag.timeStamp)));
      lon += delta;
      lat = clamp(lat + (e.clientY-drag.clientY)*scale);
      drag = e;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(()=>draw(true));
    };
    canvas.onlostpointercapture = e => {
      if (drag?.pointerId !== e.pointerId) return;
      if (e.timeStamp-drag.timeStamp>90) speed=0;
      drag = null;
      cancelAnimationFrame(frame);
      coast();
    };
    function rotate(key) {
      cancelAnimationFrame(frame);
      if (key==="Home") { lon=-39; lat=27; }
      if (key==="ArrowLeft") lon-=35;
      if (key==="ArrowRight") lon+=35;
      if (key==="ArrowUp") lat=clamp(lat+18);
      if (key==="ArrowDown") lat=clamp(lat-18);
      draw();
    }
    canvas.onkeydown = e => {
      if (["Home","ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(e.key)) {
        e.preventDefault(); rotate(e.key);
      }
    };
    for (const [text,label,key] of [["←","Rotate west","ArrowLeft"],["Reset","Reset globe","Home"],["→","Rotate east","ArrowRight"]]) {
      const btn = el("button",text);
      btn.setAttribute("aria-label",label);
      btn.onclick=()=>rotate(key);
      controls.append(btn);
    }
    draw();
    panel.replaceChildren(sphere,el("p","Drag to spin · Green marks the places I’ve been"),controls);
  };
  atlas.src = "images/atlas.png";
  return panel;
}
