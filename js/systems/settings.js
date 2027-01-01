/* ratio = resolution scale; view = people draw distance */
const Q=(label,ratio,shadows,extra)=>({label,ratio,shadows,view:35,maps:false,env:false,grade:false,particles:0,rays:false,reflect:0,heads:false,blur:false,ao:false,...extra});
export const QUALITY={
  low:Q('منخفضة',0.75,0),
  medium:Q('متوسطة',1,1024,{view:60,maps:true,env:true,grade:true,particles:100,heads:true}),
  high:Q('عالية',1.5,2048,{view:90,maps:true,env:true,grade:true,particles:240,heads:true,rays:true,reflect:512}),
  ultra:Q('فائقة',2,2048,{view:120,maps:true,env:true,grade:true,particles:240,heads:true,rays:true,reflect:1024,blur:true,ao:true})};
export const defaults={quality:'medium',volume:0.6};
