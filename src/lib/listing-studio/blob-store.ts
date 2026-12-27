import { get, put, list, BlobPreconditionFailedError } from '@vercel/blob';
import { createHash, randomBytes } from 'node:crypto';

export type Stored = {version:number; blob:string};
type Pointer = {version:number; token:string; digest:string};
export class BlobConflict extends Error {}
const namespace=()=>process.env.LISTING_STUDIO_MODE==='blob-preview'?'listing-studio/staging/v2/':'listing-studio/v2/';
const MAX_BYTES=16_000_000;
const idPattern=/^[a-zA-Z0-9_]{1,110}$/;
const hex=(s:string,n:number)=>s.length===n&&/^[0-9a-f]+$/.test(s);
const checksum=(s:string)=>createHash('sha256').update(s).digest('hex');
const delay=(ms:number)=>new Promise(resolve=>setTimeout(resolve,ms));
export type BlobClient=Pick<typeof import('@vercel/blob'),'get'|'put'|'list'>;
export function createBlobStore(client:BlobClient={get,put,list}) {
 const opts=()=>({storeId:process.env.LISTING_STUDIO_BLOB_STORE_ID,...(process.env.LISTING_STUDIO_BLOB_TOKEN?{token:process.env.LISTING_STUDIO_BLOB_TOKEN}:{}),abortSignal:AbortSignal.timeout(20_000)});
 const path=(id:string)=>namespace()+id+'.json';
 const payloadPath=(id:string,t:string)=>namespace()+'_payloads/'+id+'/'+t+'.json';
 const validateId=(id:string)=>{if(!idPattern.test(id))throw new Error('Invalid record identifier')};
 async function loadText(pathname:string,max:number){
  const result=await client.get(pathname,{...opts(),access:'private',useCache:false,headers:{'Cache-Control':'no-cache, no-store','Pragma':'no-cache'}});
  if(result===null)return null;
  if(result.statusCode!==200||!result.blob.etag||result.blob.size>max)throw new Error('Invalid private record');
  const text=await new Response(result.stream).text();
  if(Buffer.byteLength(text)>max)throw new Error('Private record size limit');
  return {text,etag:result.blob.etag};
 }
 async function load(id:string):Promise<{pointer:Pointer;etag:string}|null>{
  validateId(id);const entry=await loadText(path(id),1024);if(!entry)return null;
  const p=JSON.parse(entry.text) as Pointer;
  if(!Number.isSafeInteger(p.version)||p.version<1||typeof p.token!=='string'||!hex(p.token,32)||typeof p.digest!=='string'||!hex(p.digest,64))throw new Error('Invalid private version pointer');
  return {pointer:p,etag:entry.etag};
 }
 return {
  async read(id:string){
   const ref=await load(id);if(!ref)return null;
   const p=ref.pointer;let body=await loadText(payloadPath(id,p.token),MAX_BYTES);
   for(const ms of [100,250,500]){if(body)break;await delay(ms);body=await loadText(payloadPath(id,p.token),MAX_BYTES)}
   if(!body||checksum(body.text)!==p.digest)throw new Error('Immutable private payload failed integrity verification');
   const r=JSON.parse(body.text) as Stored;
   if(r.version!==p.version||typeof r.blob!=='string'||r.blob.length>MAX_BYTES)throw new Error('Invalid encrypted payload version');
   return r;
  },
  async cas(id:string,expected:number,record:Stored){
   validateId(id);
   if(!Number.isSafeInteger(expected)||expected<0||record.version!==expected+1)throw new Error('Invalid version sequence');
   let current=await load(id);
   for(const ms of [100,250,500,1000]){
    if((current?.pointer.version??0)>=expected)break;
    await delay(ms);current=await load(id);
   }
   if((current?.pointer.version??0)!==expected)throw new BlobConflict('Read version changed: expected '+expected+', observed '+(current?.pointer.version??0));
   const body=JSON.stringify(record);
   if(Buffer.byteLength(body)>MAX_BYTES)throw new Error('Encrypted record size limit');
   const next:Pointer={version:record.version,token:randomBytes(16).toString('hex'),digest:checksum(body)};
   // Immutable encrypted payloads cannot overwrite one another, including during a concurrent submission.
   // Publish the small pointer only after the payload is durably written.
   const common={access:'private' as const,contentType:'application/json',addRandomSuffix:false,cacheControlMaxAge:60};
   await client.put(payloadPath(id,next.token),body,{...opts(),...common,allowOverwrite:false});
   try{
    await client.put(path(id),JSON.stringify(next),{...opts(),...common,allowOverwrite:!!current,...(current?{ifMatch:current.etag}:{})});
   }catch(e){
    const latest=await load(id);
    if(latest?.pointer.token===next.token&&latest.pointer.digest===next.digest&&latest.pointer.version===next.version)return;
    if(e instanceof BlobPreconditionFailedError||!current&&latest)throw new BlobConflict('Conditional version pointer rejected: expected '+expected+', observed '+(latest?.pointer.version??0));
    throw e;
   }
  },
  async list(prefix:string,after:string,limit:number){
   if(!idPattern.test(prefix)||(after&&!idPattern.test(after))||!Number.isSafeInteger(limit)||limit<1||limit>100)throw new Error('Invalid list parameters');
   const ids:string[]=[];let cursor:string|undefined;const seen=new Set<string>();
   for(let i=0;i<100;i++){
    const result=await client.list({...opts(),prefix:namespace()+prefix,limit:1000,cursor});
    for(const b of result.blobs){
     if(!b.pathname.startsWith(namespace()+prefix)||!b.pathname.endsWith('.json'))continue;
     const id=b.pathname.slice(namespace().length,-5);
     if(idPattern.test(id)&&id>after&&!seen.has(id)){ids.push(id);seen.add(id)}
    }
    if(!result.hasMore)return ids.sort().slice(0,limit);
    if(!result.cursor||result.cursor===cursor)throw new Error('Invalid private storage pagination');
    cursor=result.cursor;
   }
   throw new Error('Private storage list limit exceeded');
  }
 };
}
