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
    canvas.setAttribute("aria-label","Globe of visited places. Use arrows to rotate, plus and minus to zoom, Home for the original view.");
    const sphere = el("div", "", "sphere");
    sphere.append(canvas);
    const controls = el("div", "", "globe-controls");
    let lon = -74, lat = 40, zoom = 1, frame, speed = 0;
    const pointers = new Map();
    const maxZoom = 5;
    const rad = Math.PI/180;
    const clamp = a => Math.max(-89,Math.min(89,a));
    // At rest, refine only visible regions from a 14,400 × 7,200 atlas.
    const tileSize = 1200;
    const tiles = new Map();
    let generation = 0;
    async function refine(keys, indices, output, data, token) {
      const scratch = document.createElement("canvas");
      scratch.width = scratch.height = tileSize;
      const brush = scratch.getContext("2d", {willReadFrequently:true});
      const pending = [...keys].filter(k => !tiles.has(k));
      for (const key of tiles.keys()) if (!keys.has(key)) tiles.delete(key);
      for (let k = 0; k < pending.length; k += 4) {
        if (token !== generation || !panel.isConnected) return;
        await Promise.all(pending.slice(k,k+4).map(async key => {
          const image = new Image();
          image.src = "images/atlas/" + key + ".png";
          try {
            await image.decode();
            if (token !== generation || !panel.isConnected) return;
            brush.drawImage(image,0,0);
            tiles.set(key,new Uint32Array(brush.getImageData(0,0,tileSize,tileSize).data.buffer));
          } catch { /* The low-resolution atlas remains visible while offline. */ }
        }));
      }
      if (token !== generation || !panel.isConnected) return;
      const area = tileSize*tileSize;
      const lookup = Array.from({length:72},(_,i)=>tiles.get(i));
      for (let i=0;i<indices.length;i++) {
        const point = indices[i]-1;
        if (point < 0) continue;
        const tile = lookup[Math.floor(point/area)];
        if (tile) output[i] = tile[point%area];
      }
      ctx.putImageData(data,0,0);
    }
    function draw(moving = false) {
      const token = ++generation;
      const n = moving ? 540 : 1024;
      const indices = !moving && zoom > 1.1 ? new Uint32Array(n*n) : null;
      const keys = new Set();
      if (canvas.width !== n) canvas.width = canvas.height = n;
      const data = ctx.createImageData(n,n);
      const output = new Uint32Array(data.data.buffer);
      const cos = Math.cos(lat*rad), sin = Math.sin(lat*rad);
      const shift = w * (.5 + (lon % 360)/360);
      for (let j=0; j<n; j++) {
        const sy = 1-(2*j+1)/n, y = sy/zoom, span = 1-y*y;
        const start = Math.floor(n*(1-Math.sqrt(1-sy*sy))/2);
        for (let i=start; i<n-start; i++) {
          const x = ((2*i+1)/n-1)/zoom;
          if (x*x + y*y > 1/(zoom*zoom)) continue;
          const z = Math.sqrt(span-x*x);
          const u = (shift+w*Math.atan2(x,z*cos-y*sin)/(2*Math.PI)+w)%w;
          const v = Math.min(h-.001,h*(.5-Math.asin(Math.max(-1,Math.min(1,y*cos+z*sin)))/Math.PI));
          output[j*n+i] = pixels[Math.floor(v)*w+Math.floor(u)];
          if (indices) {
            const tx = Math.floor(u*4), ty = Math.floor(v*4);
            const key = Math.floor(ty/tileSize)*12+Math.floor(tx/tileSize);
            keys.add(key);
            indices[j*n+i] = (key*tileSize + ty%tileSize)*tileSize + tx%tileSize+1;
          }
        }
      }
      ctx.putImageData(data,0,0);
      if (indices) refine(keys, indices, output, data, token);
      else if (!moving) tiles.clear();
      controls.querySelector('[aria-label="Zoom out"]').disabled = zoom === 1;
      controls.querySelector('[aria-label="Zoom in"]').disabled = zoom === maxZoom;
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
    function pinch() {
      const [a,b] = pointers.values();
      return {x:(a.clientX+b.clientX)/2, y:(a.clientY+b.clientY)/2,
        span:Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY))};
    }
    function magnify(factor, x, y) {
      const next = Math.min(maxZoom,Math.max(1,zoom*factor));
      if (x !== undefined) {
        const rect = canvas.getBoundingClientRect();
        const step = 2*(1/zoom-1/next)/(rect.width*rad);
        lon += (x-rect.left-rect.width/2)*step;
        lat = clamp(lat-(y-rect.top-rect.height/2)*step);
      }
      zoom = next;
    }
    canvas.onpointerdown = e => {
      if (e.button !== 0 || pointers.size >= 2) return;
      cancelAnimationFrame(frame);
      canvas.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId,e);
      speed = 0;
    };
    canvas.onpointermove = e => {
      const drag = pointers.get(e.pointerId);
      if (!drag) return;
      const scale = 145/(canvas.clientWidth*zoom);
      const before = pointers.size === 2 ? pinch() : null;
      pointers.set(e.pointerId,e);
      if (before) {
        const after = pinch();
        magnify(after.span/before.span,before.x,before.y);
        lon += (before.x-after.x)*scale;
        lat = clamp(lat+(after.y-before.y)*scale);
        speed = 0;
      } else {
        const delta = (drag.clientX-e.clientX)*scale;
        speed = Math.max(-6,Math.min(6,delta*16/Math.max(8,e.timeStamp-drag.timeStamp)));
        lon += delta;
        lat = clamp(lat + (e.clientY-drag.clientY)*scale);
      }
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(()=>draw(true));
    };
    canvas.onlostpointercapture = canvas.onpointercancel = canvas.onpointerup = e => {
      const last = pointers.get(e.pointerId);
      if (!last) return;
      pointers.delete(e.pointerId);
      if (pointers.size) return;
      if (e.timeStamp-last.timeStamp>90 || e.type==="pointercancel") speed=0;
      cancelAnimationFrame(frame);
      coast();
    };
    let settle;
    canvas.addEventListener("wheel", e => {
      if (!e.ctrlKey && document.activeElement !== canvas) return;
      if (!e.ctrlKey && (e.deltaY>0 && zoom===1 || e.deltaY<0 && zoom===maxZoom)) return;
      e.preventDefault();
      cancelAnimationFrame(frame);
      magnify(Math.exp(-e.deltaY*(e.ctrlKey ? .01 : .002)),e.clientX,e.clientY);
      frame = requestAnimationFrame(()=>draw(true));
      clearTimeout(settle);
      settle = setTimeout(()=>draw(),150);
    },{passive:false});
    function rotate(key) {
      cancelAnimationFrame(frame);
      if (key==="+" || key==="=") magnify(1.5);
      if (key==="-") magnify(1/1.5);
      if (key==="Home") { lon=-74; lat=40; zoom=1; }
      if (key==="ArrowLeft") lon-=35/zoom;
      if (key==="ArrowRight") lon+=35/zoom;
      if (key==="ArrowUp") lat=clamp(lat+18/zoom);
      if (key==="ArrowDown") lat=clamp(lat-18/zoom);
      draw();
    }
    canvas.onkeydown = e => {
      if (["+","=","-","Home","ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(e.key)) {
        e.preventDefault(); rotate(e.key);
      }
    };
    for (const [text,label,key] of [["←","Rotate west","ArrowLeft"],["−","Zoom out","-"],["+","Zoom in","+"],["→","Rotate east","ArrowRight"]]) {
      const btn = el("button",text);
      btn.setAttribute("aria-label",label);
      btn.onclick=()=>rotate(key);
      controls.append(btn);
    }
    draw();
    panel.replaceChildren(sphere,controls);
  };
  atlas.src = "images/atlas.png";
  return panel;
}
