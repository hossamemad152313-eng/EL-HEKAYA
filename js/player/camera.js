/* Smooth follow, adjustable distance, pulls in quickly at walls and eases back out. */
let dist,tx,ty,tz;
export function updateCamera(camera,p,look,solid,dt,busy){
  if(dist===undefined||Math.hypot(p.x-tx,p.z-tz)>5){dist=look.dist;tx=p.x;ty=p.y;tz=p.z;}
  const k=1-Math.exp(-14*dt);tx+=(p.x-tx)*k;tz+=(p.z-tz)*k;ty+=(p.y-ty)*k*0.5;
  const sx=Math.sin(look.yaw)*Math.cos(look.pitch),sz=Math.cos(look.yaw)*Math.cos(look.pitch),want=busy?Math.min(look.dist,3.2):look.dist;
  let d=0.6;while(d<want&&!solid(tx+sx*(d+0.2),tz+sz*(d+0.2),0.2))d+=0.2;
  dist+=(d-dist)*(1-Math.exp(-(d<dist?30:4)*dt));
  camera.position.set(tx+sx*dist,ty+1.7+Math.sin(look.pitch)*dist,tz+sz*dist);
  camera.lookAt(tx,ty+1.05,tz);
  /* aiming: closer, over the right shoulder */
  if(look.aim){camera.position.set(tx+sx*2.2+Math.cos(look.yaw)*0.55,ty+1.75+Math.sin(look.pitch)*1.5,tz+sz*2.2-Math.sin(look.yaw)*0.55);camera.lookAt(tx-Math.sin(look.yaw)*10+Math.cos(look.yaw)*0.55,ty+1.4,tz-Math.cos(look.yaw)*10-Math.sin(look.yaw)*0.55);}
}
