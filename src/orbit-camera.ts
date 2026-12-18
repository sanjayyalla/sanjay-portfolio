// Project an inclined orbital plane, but keep the buttons facing the camera.
export function setupCamera(orbit: HTMLElement, motion: MediaQueryList) {
  const circuit = orbit.querySelector<HTMLElement>(".circuit")!;
  const sun = orbit.querySelector<HTMLElement>(".sun")!;
  let sunRadius = 0;
  const planets = Array.from(orbit.querySelectorAll<HTMLElement>(".cluster"), planet => ({
    planet, a: Number(planet.dataset.angle), x: 0, y: 0, size: 0,
    glow: planet.querySelector<HTMLElement>(".planet-glow")!, layer: 0, hidden: false,
    caption:planet.querySelector<HTMLElement>(".planet-name")!, halfLabel:0
  }));
  const stream = circuit.querySelector<SVGSVGElement>(".orbit-stream")!;
  const revolutionMs = 76000;
  const lightMs = 8200;
  let phase = .14, light = 30, holdUntil = 0;
  let keyboardFocus = false;
  const rad = Math.PI / 180;
  const clamp = (n:number, min:number, max:number) => Math.max(min,Math.min(max,n));
  let width = 0, height = 0, diameter = 0;
  let yaw = 0, tilt = 0, zoom = 1;
  let targetYaw = 0, targetTilt = 0, targetZoom = 1;
  let rx = 0, ry = 0, depth = 0, spin = 0;
  let radiusX = 0, radiusY = 0, centerOffset = 0;
  let lit: HTMLElement | undefined;
  let animating = false;
  function highlight(degrees: number) {
    const theta = (degrees - 30) * rad;
    const scale = 1 / (1 - depth * Math.sin(theta));
    const x = rx * Math.cos(theta) * scale, y = ry * Math.sin(theta) * scale;
    let next: HTMLElement | undefined;
    if (animating) for (const p of planets) {
      const distance = Math.hypot(p.x-x,p.y-y);
      if (distance >= p.size * .61) continue;
      const t = 1 - distance / (p.size * .61);
      next = p.glow;
      next.style.opacity = (t*t*(3-2*t)).toFixed(3);
      break;
    }
    if (lit && lit !== next) lit.style.opacity = "0";
    lit = next;
  }
  function project() {
    if (!width || !height) return;
    const narrow = width < 680;
    // Project the back arc through the solar disc and reserve space for front labels.
    const inclination = (70 + clamp(tilt,-20,10)) * rad;
    const perspective = height * (narrow ? .58 : .74);
    const nearLimit = height/2 - diameter*.67 - (narrow ? 32 : 46);
    const nearRadius = Math.min(nearLimit, height * (narrow ? .35 : .31) * zoom * Math.cos(inclination) / Math.cos(70*rad));
    const planeRadius = nearRadius / (Math.cos(inclination) + nearRadius*Math.sin(inclination)/perspective);
    depth = planeRadius * Math.sin(inclination) / perspective;
    ry = planeRadius * Math.cos(inclination);
    radiusX = Math.min(width/2 - diameter*.64 - 5, width * .375 * zoom);
    rx = radiusX * Math.sqrt(1-depth*depth);
    radiusY = ry / (1-depth*depth);
    centerOffset = radiusY * depth;
    circuit.style.transform = `perspective(${perspective}px) rotateX(${inclination}rad) scale(${rx/(height*.37)},${planeRadius/(height*.37)})`;
    placePlanets();
  }
  function placePlanets() {
    if (!diameter) return;
    for (const p of planets) {
      const angle = p.a + yaw + phase;
      const z = Math.sin(angle);
      // Equal spacing around the projected ellipse avoids crowding the far arc.
      p.x = radiusX * Math.cos(angle);
      p.y = centerOffset + radiusY * z;
      const scale = Math.max(44/diameter,Math.sqrt(zoom)*(1 + (width < 680 ? .15 : .24)*z));
      p.size = diameter * scale;
      const safeX = width/2 - p.halfLabel*scale - 6;
      const offset = (clamp(p.x,-safeX,safeX)-p.x)/scale;
      const eclipsed = z < 0 && Math.hypot(p.x,p.y) < sunRadius + p.size*.15;
      if (eclipsed !== p.hidden) {
        p.hidden = eclipsed;
        p.planet.classList.toggle("eclipsed", eclipsed);
      }
      if (offset || p.caption.style.transform) {
        p.caption.style.transform = offset ? `translateX(${offset}px)` : "";
      }
      p.planet.style.transform = `translate3d(${p.x}px,${p.y}px,0) scale(${scale})`;
      const layer = 20 + Math.round(10*z);
      if (layer !== p.layer) {
        p.planet.classList.toggle("far", layer < 20);
        p.layer = layer;
        p.planet.style.zIndex = String(layer);
      }
    }

  }
  new ResizeObserver(([entry])=>{
    width=entry.contentRect.width;
    height=entry.contentRect.height;
    circuit.style.width = height + "px";
    sunRadius = sun.offsetWidth / 2;
    diameter=planets[0].planet.offsetWidth;
    for (const p of planets) p.halfLabel=p.caption.offsetWidth/2;
    project();
  }).observe(orbit);
  let frame = 0, last = 0;
  function update(now:number) {
    const elapsed = Math.max(0,now-last);
    const dt = Math.min(40,elapsed);
    last = now;
    // Shared clock keeps the faster light registered to moving targets.
    const cruising = animating && !pointers.size && !keyboardFocus && now >= holdUntil;
    if (cruising) phase = (phase + elapsed * 2*Math.PI/revolutionMs) % (2*Math.PI);
    if (animating) {
      light = (light + elapsed * 360/lightMs) % 360;
      stream.style.transform = `rotate(${light}deg)`;
    }
    const manual = spin !== 0 || yaw !== targetYaw || tilt !== targetTilt || zoom !== targetZoom;
    if (manual) {
      const k = motion.matches || pointers.size ? 1 : 1-Math.exp(-dt/68);
      if (motion.matches) spin = 0;
      targetYaw += spin*dt;
      spin *= Math.exp(-dt/210);
      yaw += (targetYaw-yaw)*k;
      tilt += (targetTilt-tilt)*k;
      zoom += (targetZoom-zoom)*k;
      if (Math.abs(spin)<=.00001 && Math.abs(targetYaw-yaw)<=.0002 &&
          Math.abs(targetTilt-tilt)<=.01 && Math.abs(targetZoom-zoom)<=.0002) {
        yaw=targetYaw;tilt=targetTilt;zoom=targetZoom;spin=0;
      }
      project();
    } else if (cruising) placePlanets();
    highlight(light);
    frame = (animating || manual) ? requestAnimationFrame(update) : 0;
  }
  function render(){
    targetTilt = clamp(targetTilt,-20,10);
    targetZoom = clamp(targetZoom,.8,1.2);
    holdUntil = performance.now() + 1100;
    if (!frame) {last=performance.now()-16;frame=requestAnimationFrame(update)}
  }
  function reset(){
    spin=targetYaw=targetTilt=0;
    yaw = (yaw + phase) % (2*Math.PI);
    phase = 0;
    if(Math.abs(yaw)>Math.PI) yaw-=Math.sign(yaw)*2*Math.PI;
    targetZoom=1;
    render();
  }
  orbit.addEventListener("focusin",event=>{
    keyboardFocus = event.target instanceof Element && event.target.matches(".cluster:focus-visible");
  });
  orbit.addEventListener("focusout",()=>{keyboardFocus=false});
  orbit.addEventListener("dblclick",event=>{
    if (event.target === orbit || sun.contains(event.target as Node)) reset();
  });
  const pointers = new Map<number,{x:number;y:number}>();
  let drag = false, blockClick = false, lastMove = 0, velocity = 0;
  let centerX = 0, centerY = 0;
  function separation(){
    const [a,b] = [...pointers.values()];
    return Math.hypot(a.x-b.x,a.y-b.y);
  }
  orbit.addEventListener("pointerdown",e=>{
    if(e.button!==0 || pointers.size>=2)return;
    if (!pointers.size) {
      const bounds = orbit.getBoundingClientRect();
      centerX = bounds.left + bounds.width / 2;
      centerY = bounds.top + bounds.height / 2;
      blockClick=false;drag=false;spin=velocity=0;
    }
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    lastMove=performance.now();
    if (pointers.size===2) {drag=blockClick=true;spin=0}
  });
  orbit.addEventListener("pointermove",e=>{
    const p=pointers.get(e.pointerId);
    if (!p) {
      // Only deliberate pointer movement stops a planet, never a resting cursor.
      if (e.pointerType === "mouse" && e.target instanceof Element && e.target.closest(".cluster")) {
        holdUntil = performance.now()+1800;
      }
      return;
    }
    const dx=e.clientX-p.x,dy=e.clientY-p.y;
    if(!drag && Math.hypot(dx,dy)<5)return;
    drag=blockClick=true;
    if(!orbit.hasPointerCapture(e.pointerId))orbit.setPointerCapture(e.pointerId);
    orbit.classList.add("dragging");
    const before=pointers.size===2?separation():0;
    const startX=p.x, startY=p.y;
    p.x=e.clientX;p.y=e.clientY;
    const now=performance.now();
    if(before>0) {targetZoom*=separation()/before;velocity=0;}
    else {
      // Follow the tangent at the grabbed point on the projected orbit.
      const x=(startX-centerX)/Math.max(radiusX,1), y=(startY-centerY-centerOffset)/Math.max(radiusY,1);
      const radius=Math.hypot(x,y);
      const tangentX=radius>.15 ? -y/radius : -1;
      const tangentY=radius>.15 ? x/radius : 0;
      const delta=tangentX*dx/Math.max(radiusX,1) + tangentY*dy/Math.max(radiusY,1);
      targetYaw+=delta;
      targetTilt+=tangentX*dy*75/height;
      velocity=clamp(delta/Math.max(8,now-lastMove),-.0015,.0015);
    }
    lastMove=now;
    render();
  });
  function release(e:PointerEvent) {
    if (!pointers.delete(e.pointerId) || pointers.size) return;
    orbit.classList.remove("dragging");
    if (drag && !motion.matches && e.type==="pointerup" && performance.now()-lastMove<75) {
      spin=velocity;render();
    }
    drag=false;velocity=0;
  }
  for(const event of ["pointerup","pointercancel","lostpointercapture"] as const)orbit.addEventListener(event,release);
  orbit.addEventListener("pointerleave",e=>{if(!orbit.hasPointerCapture(e.pointerId))release(e)});
  orbit.addEventListener("click",e=>{
    if(blockClick && e.detail) {e.preventDefault();e.stopPropagation();blockClick=false}
  },true);
  orbit.addEventListener("wheel",e=>{
    if(!e.shiftKey || e.ctrlKey || e.metaKey)return;
    e.preventDefault();
    targetZoom-=clamp((e.deltaY || e.deltaX)*.001,-.13,.13);
    render();
  },{passive:false});
  orbit.addEventListener("keydown",e=>{
    if(e.ctrlKey || e.altKey || e.metaKey)return;
    switch(e.key){
      case "ArrowLeft": targetYaw-=Math.PI/8;break;
      case "ArrowRight": targetYaw+=Math.PI/8;break;
      case "ArrowUp": targetTilt-=5;break;
      case "ArrowDown": targetTilt+=5;break;
      case "+": case "=": targetZoom+=.1;break;
      case "-": targetZoom-=.1;break;
      case "Home": case "0":reset();break;
      default:return;
    }
    e.preventDefault();spin=0;render();
  });
  return {
    setMotion(enabled:boolean) {
      if (enabled === animating) return;
      animating = enabled;
      if (!enabled) {
        if (frame) cancelAnimationFrame(frame);
        frame = spin = 0;
        yaw=targetYaw;tilt=targetTilt;zoom=targetZoom;
        project();
        highlight(light);
      } else if (!frame) {
        last = performance.now();
        frame = requestAnimationFrame(update);
      }
    }
  };
}
