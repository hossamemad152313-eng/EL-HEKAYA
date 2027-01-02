/* Cuts a real driver door out of a single-mesh car (same triangle clipping as el-mawqef). */
import * as THREE from 'three';
/* [from, to] along the length (front is negative), [bottom, top] of the height */
const DOORS={damas:[-.17,.07,.17,.86],corolla_2004:[-.27,-.04,.13,.93],corolla_1994:[-.27,-.04,.1,.92],vaz_2101:[-.2,-.01,.11,.94],n_policeE:[-.27,-.05,.15,.9],minicab:[-.38,-.16,.15,.92]};
function clip(poly,ax,val,less){const out=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],da=less?val-a[ax]:a[ax]-val,db=less?val-b[ax]:b[ax]-val;if(da>=0)out.push(a);if((da>=0)!==(db>=0)){const t=da/(da-db);out.push(a.map((v,k)=>v+(b[k]-v)*t));}}return out;}
function geometry(polys){const P=[],U=[],N=[];for(const q of polys)for(let i=1;i<q.length-1;i++)for(const v of [q[0],q[i],q[i+1]]){P.push(v[0],v[1],v[2]);U.push(v[3],v[4]);N.push(v[5],v[6],v[7]);}
  const g=new THREE.BufferGeometry();for(const [n,a,s] of [['position',P,3],['uv',U,2],['normal',N,3]])g.setAttribute(n,new THREE.Float32BufferAttribute(a,s));return g;}
/* vehicle: nose along +Z. Returns {group, hinge} where hinge.rotation.y opens the door. */
export function addDoor(vehicle,name){
  const flip=new THREE.Group(),group=new THREE.Group();vehicle.rotation.y=Math.PI;flip.add(vehicle);flip.updateMatrixWorld(true);
  const size=new THREE.Box3().setFromObject(flip).getSize(new THREE.Vector3()),c=DOORS[name]??[-.22,0,.15,.9];
  const x=-size.x*0.27,z0=c[0]*size.z,z1=c[1]*size.z,y0=c[2]*size.y,y1=c[3]*size.y;
  const hinge=new THREE.Group();hinge.position.set(-size.x/2,0,z0);
  const planes=[[2,z0,true,false],[2,z1,false,true],[1,y0,true,false],[1,y1,false,true]];
  const meshes=[];flip.traverse(o=>{if(o.isMesh)meshes.push(o);});
  for(const m of meshes){
    const g=(m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone()).applyMatrix4(m.matrixWorld),p=g.attributes.position,u=g.attributes.uv,n=g.attributes.normal,body=[],door=[];
    for(let i=0;i<p.count;i+=3){
      const tri=[0,1,2].map(k=>[p.getX(i+k),p.getY(i+k),p.getZ(i+k),u?.getX(i+k)??0,u?.getY(i+k)??0,n?.getX(i+k)??0,n?.getY(i+k)??1,n?.getZ(i+k)??0]);
      const keep=clip(tri,0,x,false);if(keep.length>2)body.push(keep);let s=clip(tri,0,x,true);
      for(const [ax,val,outLess,inLess] of planes){if(s.length<3)break;const out=clip(s,ax,val,outLess);if(out.length>2)body.push(out);s=clip(s,ax,val,inLess);}
      if(s.length>2)door.push(s);
    }
    for(const [list,parent,off] of [[body,group,false],[door,hinge,true]]){if(!list.length)continue;const geo=geometry(list);if(off)geo.translate(-hinge.position.x,0,-hinge.position.z);
      const mat=m.material.clone();mat.side=THREE.DoubleSide;const o=new THREE.Mesh(geo,mat);o.castShadow=true;parent.add(o);}
  }
  group.add(hinge);group.rotation.y=Math.PI;const outer=new THREE.Group();outer.add(group);return {group:outer,hinge};
}
