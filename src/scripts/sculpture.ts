// Project a rotating torus knot as a silk-like bundle of filaments.
const canvas = document.querySelector<HTMLCanvasElement>("#sculpture")!;
const ctx = canvas.getContext("2d");
if (ctx) {
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let frame = 0, angle = 0, last = 0, visible = true;
  const sampleCount = 180;
  const strands = Array.from({length: 60}, (_, j) => {
    const phase = j / 60 * Math.PI * 2;
    return Array.from({length: sampleCount + 1}, (_, i) => {
      const t = i / sampleCount * Math.PI * 2;
      const u = 3*t + phase;
      const radius = 1.12 + .47*Math.cos(3*t) + .14*Math.cos(u);
      return [radius*Math.cos(2*t), radius*Math.sin(2*t), .65*Math.sin(3*t) + .16*Math.sin(u)];
    });
  });
  function render(time: number) {
    if (!ctx) return;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const ratio = Math.min(devicePixelRatio, 1.6);
    if (canvas.width !== Math.round(w*ratio) || canvas.height !== Math.round(h*ratio)) {
      canvas.width=Math.round(w*ratio); canvas.height=Math.round(h*ratio);
    }
    ctx.setTransform(ratio,0,0,ratio,0,0);
    ctx.clearRect(0,0,w,h);
    if (last && !motion.matches) angle += Math.min(time-last,80)*.0001;
    last=time;
    const a=.46+angle, scale=Math.min(w*.245,h*.235);
    const gradient=ctx.createLinearGradient(w*.15,h*.25,w*.85,h*.72);
    gradient.addColorStop(0,"#65a8e1");gradient.addColorStop(.35,"#beb5ff");gradient.addColorStop(.68,"#b183ee");gradient.addColorStop(1,"#65539f");
    ctx.strokeStyle=gradient;ctx.lineWidth=.9;
    strands.forEach((line,j)=>{
      ctx.globalAlpha=.38+.36*(1+Math.cos(j/60*Math.PI*2))/2;
      ctx.beginPath();
      line.forEach(([x,y,z],i)=>{
        const xx=x*Math.cos(a)-z*Math.sin(a), zz=x*Math.sin(a)+z*Math.cos(a);
        const yy=y*.76-zz*.65, depth=y*.65+zz*.76;
        const s=scale*4.7/(4.7-depth);
        const px=w*.5+(xx*.95-yy*.31)*s, py=h*.48+(xx*.31+yy*.95)*s;
        if(i===0)ctx.moveTo(px,py);else ctx.lineTo(px,py);
      });
      ctx.stroke();
    });
    if(visible&&!motion.matches) frame=requestAnimationFrame(render);
  }
  function refresh(){cancelAnimationFrame(frame);last=0;if(visible)render(performance.now());}
  new ResizeObserver(refresh).observe(canvas);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;refresh();}).observe(canvas);
  motion.addEventListener("change",refresh);
}
