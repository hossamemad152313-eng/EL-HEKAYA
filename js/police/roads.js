/* Waypoint graph of the district's drivable roads. */
const N=[[-45,-30],[-26,-30],[0,-30],[26,-30],[45,-30],[0,-10],[0,20],[0,40],[0,47],[-28,20],[28,20]];
const E=[[0,1],[1,2],[2,3],[3,4],[2,5],[5,6],[6,7],[7,8],[9,6],[6,10]];
const near=p=>N.reduce((b,n,i)=>Math.hypot(n[0]-p.x,n[1]-p.z)<Math.hypot(N[b][0]-p.x,N[b][1]-p.z)?i:b,0);
export function route(from,to){
  const a=near(from),b=near(to),prev={[a]:a},q=[a];
  for(const i of q)for(const [u,v] of E){const j=u===i?v:v===i?u:null;if(j!==null&&!(j in prev)){prev[j]=i;q.push(j);}}
  const path=[];for(let i=b;;i=prev[i]){path.unshift({x:N[i][0],z:N[i][1]});if(i===a)break;}
  /* skip the first node when it lies behind us */
  if(path.length>1&&Math.hypot(path[1].x-from.x,path[1].z-from.z)<Math.hypot(path[1].x-path[0].x,path[1].z-path[0].z))path.shift();
  return path;
}
