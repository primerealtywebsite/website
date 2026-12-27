import {connection} from "next/server";
import {randomBytes} from "node:crypto";
import {studioHTML} from "@/lib/listing-studio/shell";
import {studioMode} from "@/lib/listing-studio/store";
export async function GET(){await connection();if(studioMode()==="disabled")return new Response("Listing Studio is not activated.",{status:404,headers:{"Cache-Control":"no-store","X-Robots-Tag":"noindex"}});const nonce=randomBytes(18).toString("base64");return new Response(studioHTML(nonce),{headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"private, no-store, max-age=0","X-Robots-Tag":"noindex, nofollow, noarchive","Referrer-Policy":"no-referrer","X-Content-Type-Options":"nosniff","X-Frame-Options":"DENY","Content-Security-Policy":"default-src 'none'; script-src 'nonce-"+nonce+"'; style-src 'nonce-"+nonce+"'; img-src 'self' data: blob:; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'"} })}
