import "server-only";
import { createCipheriv, createDecipheriv, createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { mkdir, readFile, readdir, writeFile, rename, open, unlink } from "node:fs/promises";
import { join } from "node:path";
import { createBlobStore, BlobConflict } from "./blob-store";
const blobs=createBlobStore();

export class StudioError extends Error {constructor(public status:number,message:string){super(message)}}
const ID=/^[a-zA-Z0-9_]{1,110}$/;
export function studioMode(){
 const mode=process.env.LISTING_STUDIO_MODE, env=process.env.VERCEL_ENV;
 if(mode==="local"&&env!=="production"&&!process.env.VERCEL)return "local";
 const privateBlobConfigured=!!process.env.LISTING_STUDIO_BLOB_STORE_ID&&(process.env.LISTING_STUDIO_KEY||"").length>=32;
 if(privateBlobConfigured&&mode==="blob-preview"&&env==="preview"&&/^https:\/\/[a-z0-9-]+\.vercel\.app$/.test(process.env.LISTING_STUDIO_PREVIEW_ORIGIN||""))return "blob-preview";
 if(privateBlobConfigured&&mode==="blob"&&env==="production"&&process.env.LISTING_STUDIO_ACTIVATED==="true")return "blob";
 return "disabled";
}
export const isStaging=()=>studioMode()==="local"||studioMode()==="blob-preview";
function blobMode(){return studioMode()==="blob"||studioMode()==="blob-preview"}
async function blobCall<T>(op:()=>Promise<T>){try{return await op()}catch(e){if(e instanceof BlobConflict)throw new StudioError(409,"This record has changed. Refresh and try again.");throw new StudioError(503,"Private storage temporarily unavailable.")}}
export function ensureEnabled(){if(studioMode()==="disabled")throw new StudioError(503,"Listing Studio is not activated.")}
function key(){const s=process.env.LISTING_STUDIO_KEY||"";if(s.length<32)throw new StudioError(503,"Secure storage is not configured.");return createHash("sha256").update(s).digest()}
const validateId=(id:string)=>{if(!ID.test(id))throw new StudioError(400,"Invalid record identifier.")};
function encrypt(id:string,value:unknown){const iv=randomBytes(12),c=createCipheriv("aes-256-gcm",key(),iv);c.setAAD(Buffer.from("prime1-studio-v1:"+id));const encrypted=Buffer.concat([c.update(JSON.stringify(value)),c.final()]);return Buffer.concat([iv,c.getAuthTag(),encrypted]).toString("base64")}
function decrypt<T>(id:string,s:string):T{const b=Buffer.from(s,"base64"),d=createDecipheriv("aes-256-gcm",key(),b.subarray(0,12));d.setAAD(Buffer.from("prime1-studio-v1:"+id));d.setAuthTag(b.subarray(12,28));return JSON.parse(Buffer.concat([d.update(b.subarray(28)),d.final()]).toString())}
type Stored={version:number;blob:string};
function folder(){const p=process.env.LISTING_STUDIO_LOCAL_DIR;if(!p)throw new StudioError(503,"Local staging storage not set.");return p}
async function localRead(id:string):Promise<Stored|null>{try{return JSON.parse(await readFile(join(folder(),id+".json"),"utf8"))}catch(e){if((e as NodeJS.ErrnoException).code==="ENOENT")return null;throw e}}
export async function read<T>(id:string):Promise<T|null>{ensureEnabled();validateId(id);let r:Stored|null=blobMode()?await blobCall(()=>blobs.read(id)):await localRead(id);if(!r)return null;const d=decrypt<T&{version:number}>(id,r.blob);if(d.version!==r.version)throw new StudioError(503,"Stored record failed integrity verification.");return d}
export async function write<T extends {version:number}>(id:string,value:T,expected:number){ensureEnabled();validateId(id);if(value.version!==expected+1)throw new StudioError(500,"Invalid update sequence.");const entry={version:value.version,blob:encrypt(id,value)};if(blobMode()){await blobCall(()=>blobs.cas(id,expected,entry));return}
 const dir=folder();await mkdir(dir,{recursive:true,mode:0o700});const lock=join(dir,id+".lock"),path=join(dir,id+".json");let handle;try{handle=await open(lock,"wx",0o600)}catch(e){if((e as NodeJS.ErrnoException).code==="EEXIST")throw new StudioError(409,"Record busy. Please retry.");throw e}
 try{const prev=await localRead(id);if((prev?.version||0)!==expected)throw new StudioError(409,"This record has changed. Refresh and try again.");const tmp=path+"."+randomBytes(6).toString("hex");await writeFile(tmp,JSON.stringify(entry),{mode:0o600});await rename(tmp,path)}finally{await handle.close();await unlink(lock)}
}
export async function list(prefix:string,after="",limit=50):Promise<string[]>{ensureEnabled();validateId(prefix);if(after)validateId(after);if(blobMode())return blobCall(()=>blobs.list(prefix,after,limit));
 await mkdir(folder(),{recursive:true,mode:0o700});return (await readdir(folder())).filter(s=>s.endsWith(".json")).map(s=>s.slice(0,-5)).filter(s=>s.startsWith(prefix)&&s>after).sort().slice(0,limit)}
export const hash=(s:string)=>createHash("sha256").update(s).digest("hex");
export const digest=(x:unknown)=>hash(JSON.stringify(x));
export function equal(a:string,b:string){const aa=Buffer.from(a),bb=Buffer.from(b);return aa.length===bb.length&&timingSafeEqual(aa,bb)}
