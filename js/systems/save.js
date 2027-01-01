let db;
function open(){return db??=new Promise((ok,no)=>{const r=indexedDB.open('el-hekaya',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);});}
async function run(mode,fn){const d=await open();return new Promise((ok,no)=>{const t=d.transaction('kv',mode),q=fn(t.objectStore('kv'));t.oncomplete=()=>ok(q.result);t.onerror=t.onabort=()=>no(t.error);});}
export const load=key=>run('readonly',s=>s.get(key));
export const save=(key,val)=>run('readwrite',s=>s.put(val,key));
/* Read-then-write in ONE transaction, so an interrupted save changes nothing. */
export async function transact(key,fn){const d=await open();return new Promise((ok,no)=>{const t=d.transaction('kv','readwrite'),s=t.objectStore('kv'),q=s.get(key);q.onsuccess=()=>{try{fn(q.result,(k,v)=>s.put(v,k));}catch(e){t.abort();no(e);}};t.oncomplete=()=>ok();t.onerror=t.onabort=()=>no(t.error);});}
