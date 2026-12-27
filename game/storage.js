/* DragRaceWeek v0.62.1 — transactional career storage.
 * The exported career JSON is unchanged. IndexedDB holds the complete career
 * atomically; the old localStorage item is replaced only after a commit.
 */
(function(root){
'use strict';
const KEY='dragraceweek.career.v1',DB='DragRaceWeekCareer',STORE='careers',SLOT='active';
const MARKER=JSON.stringify({storage:'indexeddb',format:1});
let database=null,opening=null,mode=null,tail=Promise.resolve(),readBlocked=false;
function localRead(){
 try{
   const raw=root.localStorage.getItem(KEY);
   return {available:true,raw:raw===MARKER?null:raw,marker:raw===MARKER};
 }catch(e){return {available:false,raw:null,marker:false};}
}
function open(){
 if(database)return Promise.resolve(database);
 if(opening)return opening;
 opening=new Promise((resolve,reject)=>{
   let request,done=false,timer;
   const fail=e=>{if(done)return;done=true;clearTimeout(timer);reject(e instanceof Error?e:Error('Career database could not be opened.'));};
   try{request=root.indexedDB.open(DB,1);}catch(e){fail(e);return;}
   timer=setTimeout(()=>fail(Error('Career database did not respond.')),5000);
   request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains(STORE))request.result.createObjectStore(STORE);};
   request.onerror=()=>fail(request.error);
   request.onblocked=()=>fail(Error('Close other game tabs and try again.'));
   request.onsuccess=()=>{
     if(done){request.result.close();return;}
     done=true;clearTimeout(timer);database=request.result;
     const db=database;
     db.onversionchange=()=>{db.close();if(database===db)database=null;};
     db.onclose=()=>{if(database===db)database=null;};
     resolve(db);
   };
 }).finally(()=>{opening=null;});
 return opening;
}
function readRecord(db){return new Promise((resolve,reject)=>{
 try{
   const tx=db.transaction(STORE,'readonly'),request=tx.objectStore(STORE).get(SLOT);
   let value;
   request.onsuccess=()=>{value=request.result;};
   tx.oncomplete=()=>resolve(value);
   tx.onabort=()=>reject(tx.error||request.error||Error('Could not read the saved career.'));
   tx.onerror=()=>{}; // the abort handler reports the final transaction result
 }catch(e){reject(e);}
});}
function commit(db,raw){return new Promise((resolve,reject)=>{
 try{
   let tx;
   try{tx=db.transaction(STORE,'readwrite',{durability:'strict'});}
   catch(e){tx=db.transaction(STORE,'readwrite');}
   tx.objectStore(STORE).put({format:1,raw,savedAt:Date.now()},SLOT);
   tx.oncomplete=()=>resolve();
   tx.onabort=()=>reject(tx.error||Error('Career save transaction was interrupted.'));
   tx.onerror=()=>{}; // do not resolve until the entire transaction is committed
 }catch(e){reject(e);}
});}
async function read(){
 const legacy=localRead();
 let db;
 try{db=await open();}
 catch(e){
   // If a previous successful migration left a marker, never silently open
   // a new career or restore an older snapshot when IndexedDB is unavailable.
   if(legacy.marker||!legacy.available){readBlocked=true;throw Error('The saved career database is not available right now.');}
   mode='local';return {raw:legacy.raw,source:'local'};
 }
 mode='indexeddb';
 const record=await readRecord(db);
 if(record!==undefined){
   if(!record||record.format!==1||(record.raw!==null&&typeof record.raw!=='string'))throw Error('Stored career data is not readable.');
   // A committed null record is an explicit reset. Do not resurrect the old save.
   return {raw:record.raw,source:'indexeddb'};
 }
 if(legacy.marker){readBlocked=true;throw Error('Browser career storage was removed. Import a career backup.');}
 if(!legacy.available){readBlocked=true;throw Error('Could not check for a previous browser save.');}
 return {raw:legacy.raw,source:legacy.raw?'legacy':'indexeddb'};
}
async function persist(raw){
 // A failed read may be followed by an explicit import or a later retry;
 // try the database again, never write over a migration marker in fallback.
 if(mode!=='local'){
   const db=await open();
   await commit(db,raw);
   mode='indexeddb';readBlocked=false;
   // Free localStorage capacity only after IndexedDB confirms durability.
   // If this tiny pointer cannot be written, the DB remains authoritative.
   try{root.localStorage.setItem(KEY,MARKER);}catch(e){}
   return;
 }
 if(readBlocked)throw Error('Career database is unavailable.');
 try{
   if(raw===null)root.localStorage.removeItem(KEY);
   else root.localStorage.setItem(KEY,raw);
 }catch(localError){
   // The database may have recovered since startup. Retry once whenever
   // the small fallback store fills; keep its old snapshot on failure.
   const db=await open();
   await commit(db,raw);
   mode='indexeddb';readBlocked=false;
   try{root.localStorage.setItem(KEY,MARKER);}catch(e){}
 }
}
function write(raw){
 if(raw!==null&&typeof raw!=='string')return Promise.reject(Error('Invalid career snapshot.'));
 // Serialize writes to prevent a slow older save overwriting a later pass,
 // photo upload, import or reset. A failed write cannot poison the queue.
 const job=tail.then(()=>persist(raw));
 tail=job.catch(()=>{});
 return job;
}
root.DRWStorage={read,write,mode:()=>mode};
})(typeof globalThis!=='undefined'?globalThis:window);
