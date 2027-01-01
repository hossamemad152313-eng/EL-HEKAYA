import * as THREE from 'three';
import {createDistrict} from '../district.js';
import {createLife} from '../actors.js';
import {sign} from '../kit.js';
export function create(){
  const d=createDistrict(),life=createLife(d.group,d.colliders);
  const s=sign('أتوبيس المطار','#1d466e',3,0.7);s.position.set(20,2.6,-20.6);s.rotation.y=Math.PI;d.group.add(s);
  return {...d,...life,spawn:{x:0,z:32,yaw:0},airport:[20,-21.8],
    bounds:(x,z)=>Math.abs(x)>49||z<-39.4||z>49,
    groundY:(x,z)=>(Math.abs(x)>3&&Math.abs(x)<4.5&&z>-23&&!(z>18&&z<22))||(z>-23&&z<-20.5&&Math.abs(x)>3)||(z<-37&&z>-39.5)?0.12:0.03};
}
