export function setupHero(stage: HTMLElement) {
  const canvas = stage.querySelector("canvas")!;
  const ctx = canvas.getContext("2d")!;
  const mask = document.createElement("canvas");
  mask.width = 480;
  mask.height = 320;
  const ink = mask.getContext("2d")!;
  ink.font = "900 214px Arial, sans-serif";
  ink.textAlign = "center";
  ink.fillText("SY", 240, 234);
  const pixels = ink.getImageData(0, 0, 480, 320).data;
  const dots: {x:number; y:number; angle:number; radius:number}[] = [];
  const step = matchMedia("(pointer: coarse)").matches ? 8 : 6;
  for (let y = 0; y < 320; y += step) {
    for (let x = 0; x < 480; x += step) {
      if (!pixels[(y * 480 + x) * 4 + 3]) continue;
      const angle = Math.random() * Math.PI * 2;
      const radius = .85 + Math.random() * .27;
      dots.push({x, y, angle, radius});
    }
  }
  new ResizeObserver(([entry]) => {
    const ratio = Math.min(devicePixelRatio, 2);
    canvas.width = entry.contentRect.width * ratio;
    canvas.height = entry.contentRect.height * ratio;
    ctx.setTransform(canvas.width / 480, 0, 0, canvas.height / 320, 0, 0);
  }).observe(stage);
  let mx = -500, my = -500;
  stage.addEventListener("pointermove", event => {
    const bounds = stage.getBoundingClientRect();
    mx = (event.clientX - bounds.left) * 480 / bounds.width;
    my = (event.clientY - bounds.top) * 320 / bounds.height;
  });
  stage.addEventListener("pointerleave", () => { mx = my = -500; });
  let frame = 0, start = 0, last = 0;
  function draw(now: number) {
    frame = requestAnimationFrame(draw);
    if (!start) start = now;
    if (!canvas.width || !canvas.height) return;
    const t = (now - start) / 1000;
    if (t > 3 && now - last < 32) return;
    last = now;
    const scatter = Math.min(1, Math.max(0, 1 - t / 1.15, (t - 1.85) / 1.15));
    const mix = scatter * scatter * (3 - 2 * scatter);
    stage.classList.toggle("forming", t < 2.1);
    const dark = document.documentElement.dataset.theme === "dark";
    ctx.clearRect(0, 0, 480, 320);
    for (const dot of dots) {
      const a = dot.angle + t * .055 + mix * .55;
      const letterX = 240 + (dot.x - 240) * Math.min(1, 1.5 * canvas.height / canvas.width);
      const x = letterX + (240 + Math.cos(a) * 225 * dot.radius - letterX) * mix;
      const y = dot.y + (160 + Math.sin(a) * 146 * dot.radius - dot.y) * mix;
      const distance = Math.hypot(x - mx, y - my);
      const push = Math.max(0, 1 - distance / 72);
      ctx.globalAlpha = Math.min(1, .94 - mix * .69 + push * .2);
      ctx.fillStyle = dot.angle < 2 ? (dark ? "#55ffdf" : "#00897c") : (dark ? "#85caff" : "#1656c4");
      ctx.beginPath();
      ctx.arc(x + (x - mx) * push, y + (y - my) * push, step * (.4 - mix * .23), 0, 2 * Math.PI);
      ctx.fill();
    }
  }
  return (active: boolean) => {
    if (active && !frame) frame = requestAnimationFrame(draw);
    if (!active) {
      cancelAnimationFrame(frame);
      frame = 0;
      stage.classList.remove("forming");
      ctx.clearRect(0, 0, 480, 320);
    }
  };
}
