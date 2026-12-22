(() => {
  const root = document.documentElement;
  root.classList.add("js");
  const $ = (q, el = document) => el.querySelector(q);
  const $$ = (q, el = document) => Array.from(el.querySelectorAll(q));
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const seen = (el, fn, options) => new IntersectionObserver((entries) => fn(entries[entries.length - 1].isIntersecting), options).observe(el);

  // Nav
  const nav = $("[data-nav]");
  const menu = $("[data-menu]");
  const sheet = $("#sheet");
  const stick = () => nav.classList.toggle("is-stuck", scrollY > 40);
  addEventListener("scroll", stick, { passive: true });
  stick();
  const openMenu = (open) => {
    sheet.hidden = !open;
    nav.classList.toggle("is-open", open);
    menu.setAttribute("aria-expanded", String(open));
    menu.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  };
  menu.addEventListener("click", () => openMenu(sheet.hidden));
  sheet.addEventListener("click", (e) => e.target.closest("a") && openMenu(false));
  addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !sheet.hidden) { openMenu(false); menu.focus(); }
  });
  matchMedia("(min-width: 861px)").addEventListener("change", () => openMenu(false));

  // Entrances, once
  $$("[data-in]").forEach((el) => {
    if (still) return el.classList.add("is-in");
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      el.classList.add("is-in");
    }, { threshold: el.matches(".card, .end-in") ? 0.35 : 0.15 });
    io.observe(el);
  });

  // Lit relief: the wordmark pressed into a cerulean wall, lit by a lamp that follows the pointer.
  const VERT = "attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}";
  const FRAG = `precision highp float;varying vec2 v;uniform sampler2D t;uniform vec2 r,l;uniform float w,q;
float h(vec2 u){return texture2D(t,u).r;}
float n(vec2 u){return fract(sin(dot(u,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec2 u=vec2(v.x,1.-v.y);vec2 e=1.5/r;vec2 px=u*r;
float a=h(u);vec2 g=vec2(h(u+vec2(e.x,0.))-h(u-vec2(e.x,0.)),h(u+vec2(0.,e.y))-h(u-vec2(0.,e.y)));
float keep=mix(1.,smoothstep(.12,.5,length((u-vec2(.5,.3))*vec2(1.15,1.5))),q);
vec3 N=normalize(vec3(-g*3.2*keep,1.));
vec2 d=(l*r-px);float dist=length(d)/max(r.x,r.y);
vec3 L=normalize(vec3(d/max(r.x,r.y),.30));
float lamp=exp(-dist*dist*4.5);
float dif=max(dot(N,L),0.);float spec=pow(max(dot(N,normalize(L+vec3(0.,0.,1.))),0.),42.);
float sway=.5+.5*sin(u.x*2.6-u.y*1.7+w*.22);
vec3 lo=vec3(.022,.30,.47),mid=vec3(.045,.50,.74),hi=vec3(.24,.75,.96);
vec3 c=mix(lo,mid,smoothstep(1.15,.0,u.y+.25*(sway-.5)));
c=mix(c,hi,lamp*.62);
c*=.60+.46*dif;c+=vec3(.75,.93,1.)*spec*length(g)*lamp*1.5*keep;
c+=a*.035*keep;
c*=mix(1.,mix(.66,1.,smoothstep(.1,.62,length((u-vec2(.5,.36))*vec2(1.1,1.35)))),q);
c+=(n(px+fract(w))-.5)*.022;
gl_FragColor=vec4(c,1.);}`;
  const relief = (box, protect) => {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl", { antialias: false, alpha: false });
    if (!gl) return;
    const prog = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      gl.attachShader(prog, s);
    }
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const u = Object.fromEntries(["r", "l", "w", "q"].map((k) => [k, gl.getUniformLocation(prog, k)]));
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const [k, val] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, val);

    const wall = () => {
      const W = box.clientWidth;
      const H = box.clientHeight;
      const k = Math.min(devicePixelRatio || 1, 1.5, 2400 / W);
      canvas.width = Math.round(W * k);
      canvas.height = Math.round(H * k);
      const c = document.createElement("canvas");
      c.width = canvas.width;
      c.height = canvas.height;
      const x = c.getContext("2d");
      x.fillStyle = "#000";
      x.fillRect(0, 0, c.width, c.height);
      const size = Math.max(84, Math.min(190, W * 0.125)) * k;
      x.font = `${size}px "Ani Display"`;
      x.textBaseline = "alphabetic";
      const word = x.measureText("ceruden ").width;
      // Stacked translucent strokes give the letters a rounded bevel.
      x.lineJoin = "round";
      const rows = (paint) => {
        for (let row = 0; row * size * 0.96 < c.height + size; row += 1) {
          for (let left = -((row * 0.37) % 1) * word; left < c.width; left += word) paint(left, (row + 0.72) * size * 0.96);
        }
      };
      for (let i = 6; i >= 0; i -= 1) {
        const shade = Math.round(255 * (1 - i / 7));
        x.strokeStyle = x.fillStyle = `rgb(${shade},${shade},${shade})`;
        x.lineWidth = i * 1.5 * k;
        rows((a, b) => { if (i) x.strokeText("ceruden", a, b); else x.fillText("ceruden", a, b); });
      }
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, gl.LUMINANCE, gl.UNSIGNED_BYTE, c);
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    const lamp = { x: 0.78, y: 0.3, tx: 0.78, ty: 0.3, hand: 0 };
    let on = false;
    let raf = 0;
    const draw = (now) => {
      raf = 0;
      const s = now / 1000;
      if (now - lamp.hand > 2600) {
        lamp.tx = 0.5 + 0.42 * Math.cos(s * 0.23);
        lamp.ty = 0.4 + 0.26 * Math.sin(s * 0.31);
      }
      lamp.x += (lamp.tx - lamp.x) * 0.045;
      lamp.y += (lamp.ty - lamp.y) * 0.045;
      gl.uniform2f(u.r, canvas.width, canvas.height);
      gl.uniform2f(u.l, lamp.x, lamp.y);
      gl.uniform1f(u.w, still ? 0 : s % 600);
      gl.uniform1f(u.q, protect ? 1 : 0.75);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (on && !still) raf = requestAnimationFrame(draw);
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(draw); };
    document.fonts.load('100px "Ani Display"').then(() => {
      wall();
      box.append(canvas);
      kick();
      requestAnimationFrame(() => canvas.classList.add("is-on"));
      let wait = 0;
      new ResizeObserver(() => { clearTimeout(wait); wait = setTimeout(() => { wall(); kick(); }, 120); }).observe(box);
      seen(box, (v) => { on = v; if (v) kick(); });
    });
    if (!still) {
      box.parentElement.addEventListener("pointermove", (e) => {
        if (e.pointerType === "touch") return;
        const b = box.getBoundingClientRect();
        lamp.tx = (e.clientX - b.left) / b.width;
        lamp.ty = (e.clientY - b.top) / b.height;
        lamp.hand = performance.now();
      });
    }
  };
  $$("[data-relief]").forEach((box, i) => relief(box, i === 0));

  // Hero: one change, start to finish. The markup is the finished state.
  const app = $("[data-app]");
  if (!still) {
    const body = $(".app-body", app);
    const cursor = $("[data-cursor]", app);
    const typed = $("[data-type]", app);
    const radius = $("[data-radius]", app);
    const pause = $("[data-pause]");
    const peeker = $(".peeker");
    const request = typed.textContent;
    let visible = false;
    let held = false;
    // Waits only count down while the scene is on screen and not paused.
    const wait = (ms) => new Promise((done) => {
      let last = performance.now();
      const tick = (now) => {
        if (visible && !held) ms -= Math.min(now - last, 60);
        last = now;
        if (ms <= 0) done(); else requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    const step = (n) => { for (let i = 1; i <= 8; i += 1) app.classList.toggle(`s${i}`, i <= n); };
    const moveTo = (name, dx = 0.5, dy = 0.5) => {
      const b = body.getBoundingClientRect();
      const t = name ? $(`[data-t="${name}"]`, app).getBoundingClientRect() : b;
      cursor.style.transform = `translate(${t.left - b.left + t.width * dx}px, ${t.top - b.top + t.height * dy}px)`;
    };
    const press = async (name) => {
      const t = $(`[data-t="${name}"]`, app);
      t.classList.add("is-press");
      await wait(140);
      t.classList.remove("is-press");
    };
    const play = async () => {
      app.classList.add("is-live");
      step(0);
      typed.textContent = "";
      radius.textContent = "6";
      moveTo(null, 0.72, 0.9);
      await wait(1500);
      for (;;) {
        moveTo("cta", 0.62, 0.55);
        await wait(980);
        step(1);
        await wait(350);
        await press("cta");
        step(2);
        await wait(600);
        moveTo("send", 0.45, 0.45);
        for (let i = 1; i <= request.length; i += 1) {
          typed.textContent = request.slice(0, i);
          await wait(26 + (request[i - 1] === " " ? 30 : 0));
        }
        await wait(420);
        await press("send");
        step(4);
        moveTo(null, 0.7, 0.84);
        await wait(1900);
        step(5);
        for (let i = 1; i <= 14; i += 1) {
          radius.textContent = String(Math.round(6 + 993 * Math.pow(i / 14, 3)));
          await wait(30);
        }
        await wait(1100);
        step(6);
        await wait(1900);
        step(7);
        await wait(500);
        moveTo("merge", 0.55, 0.55);
        await wait(1150);
        await press("merge");
        step(8);
        peeker.classList.remove("is-cheer");
        void peeker.offsetWidth;
        peeker.classList.add("is-cheer");
        await wait(4200);
        step(0);
        typed.textContent = "";
        radius.textContent = "6";
        moveTo(null, 0.72, 0.9);
        await wait(1100);
      }
    };
    pause.hidden = false;
    pause.addEventListener("click", () => {
      held = !held;
      pause.classList.toggle("is-paused", held);
      $("span", pause).textContent = held ? "Play" : "Pause";
    });
    seen(app, (v) => { visible = v; }, { threshold: 0.2 });
    play();
  }

  // The den
  const who = $("[data-who]");
  const peeps = $$(".peep");
  const meet = (peep) => {
    if (peep.classList.contains("is-on")) return;
    peeps.forEach((p) => {
      p.classList.toggle("is-on", p === peep);
      p.setAttribute("aria-pressed", String(p === peep));
    });
    $("b", who).textContent = peep.dataset.name;
    $("span", who).textContent = peep.dataset.role;
  };
  peeps.forEach((peep, i) => {
    peep.addEventListener("click", () => meet(peep));
    peep.addEventListener("focus", () => meet(peep));
    peep.addEventListener("pointerenter", (e) => e.pointerType === "mouse" && meet(peep));
    // Heads pop up in a loose wave the first time only.
    const img = $("img", peep);
    if (still) return;
    img.style.transitionDelay = `${(i % 10) * 55 + (i > 9 ? 180 : 0)}ms`;
    img.addEventListener("transitionend", () => { img.style.transitionDelay = "0ms"; }, { once: true });
  });

  // The run: one ask, four riders, one pull request.
  const tracks = $("[data-tracks]");
  const svg = $("svg", tracks);
  const again = $("[data-again]", tracks);
  const jobs = [
    ["B1", "Rebuild the form", "#17a0df", 1],
    ["K2", "Fix contrast", "#e2703a", 0.86],
    ["R3", "Fit it to phones", "#2f9e63", 0.94],
    ["J1", "Update the tests", "#7a68e0", 0.8],
  ];
  const NS = "http://www.w3.org/2000/svg";
  const crew = jobs.map(([id, text, color]) => {
    const rider = document.createElement("div");
    const img = document.createElement("img");
    Object.assign(img, { src: `../../assets/mascots/${id}.webp`, alt: "", width: 512, height: 512, draggable: false });
    rider.className = "rider";
    rider.append(img);
    const job = document.createElement("div");
    job.className = "job";
    job.textContent = text;
    [rider, job].forEach((el) => { el.style.setProperty("--c", color); tracks.append(el); });
    return { rider, job };
  });
  const tall = matchMedia("(max-width: 860px)");
  let geo = null;
  let t = 1;
  const lay = () => {
    const v = tall.matches;
    const W = v ? 400 : 1200;
    const H = v ? 760 : 460;
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.replaceChildren();
    const lines = jobs.map((_, i) => {
      if (v) {
        const x = 60 + i * 93.4;
        return `M200 36V90C200 165 ${x} 125 ${x} 205V520C${x} 600 200 560 200 640V722`;
      }
      const y = 44 + i * 124;
      return `M38 230H190C310 230 260 ${y} 390 ${y}H810C940 ${y} 890 230 1010 230H1162`;
    });
    const make = (d, cls) => {
      const p = document.createElementNS(NS, "path");
      p.setAttribute("d", d);
      p.setAttribute("class", cls);
      svg.append(p);
      return p;
    };
    lines.forEach((d) => make(d, "rail"));
    const lit = lines.map((d, i) => {
      const p = make(d, "lit");
      p.style.stroke = jobs[i][2];
      const len = p.getTotalLength();
      p.style.strokeDasharray = `${len} ${len}`;
      return { p, len };
    });
    geo = { W, H, lit, v };
    crew.forEach(({ job }, i) => {
      const at = v ? { x: 60 + i * 93.4, y: 300 + (i % 2) * 62 } : { x: 600, y: 44 + i * 124 };
      job.style.left = `${(at.x / W) * 100}%`;
      job.style.top = `${(at.y / H) * 100}%`;
    });
    paint();
  };
  const ease = (x) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);
  const paint = () => {
    geo.lit.forEach(({ p, len }, i) => {
      // Riders leave together, work at their own pace and regroup before the last stretch.
      const pace = jobs[i][3];
      const solo = Math.min(1, t / (0.82 * pace));
      const k = t < 0.82 ? ease(solo) * 0.86 : 0.86 + ease((t - 0.82) / 0.18) * 0.14;
      p.style.strokeDashoffset = String(len * (1 - k));
      p.style.opacity = k < 0.004 ? 0 : 1;
      const at = p.getPointAtLength(len * k);
      const { rider, job } = crew[i];
      const fan = k > 0.72 ? (k - 0.72) / 0.14 : k < 0.16 ? 1 - k / 0.16 : 0;
      // Fan out along the shared stretch so every face stays visible.
      const off = Math.min(1, fan) * i * (geo.v ? -46 : k > 0.5 ? -50 : 50);
      rider.style.left = `${((at.x + off) / geo.W) * 100}%`;
      rider.style.top = `${(at.y / geo.H) * 100}%`;
      rider.style.zIndex = String(3 + i);
      job.classList.toggle("is-hit", k > (geo.v ? 0.42 : 0.5));
    });
    tracks.classList.toggle("is-done", t >= 1);
  };
  lay();
  tall.addEventListener("change", lay);
  if (!still) {
    let start = 0;
    const roll = (now) => {
      t = Math.min(1, (now - start) / 6200);
      paint();
      if (t < 1) requestAnimationFrame(roll); else again.hidden = false;
    };
    const go = () => { again.hidden = true; start = performance.now(); requestAnimationFrame(roll); };
    t = 0;
    paint();
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      go();
    }, { threshold: tall.matches ? 0.25 : 0.5 });
    io.observe(tracks);
    again.addEventListener("click", go);
  }
})();
