import "server-only";
export const privateHeaders={"Cache-Control":"private, no-store, max-age=0","Referrer-Policy":"no-referrer","X-Robots-Tag":"noindex, nofollow, noarchive","X-Content-Type-Options":"nosniff","X-Frame-Options":"DENY"};
/** Native HTML POST forms with Referrer-Policy: no-referrer may send Origin: null.
 * Trust that case only for a browser-confirmed same-origin document navigation.
 * An explicit different origin, cross-site metadata, or absent metadata fails closed.
 * Host is pinned to the known site (or the declared isolated test / preview).
 */
export function confirmedFormOrigin(req:Request):string|null {
  const host=req.headers.get("host")||"", supplied=req.headers.get("origin")||"";
  const site=req.headers.get("sec-fetch-site");
  try{
    const live=host==="www.prime1realty.net"||host==="prime1realty.net";
    const local=!process.env.VERCEL&&process.env.VERCEL_ENV!=="production"&&
      /^(127\.0\.0\.1|localhost)(:\d+)?$/.test(host);
    const previewOrigin=process.env.VERCEL_ENV==="preview"?process.env.LISTING_STUDIO_PREVIEW_ORIGIN||"":"";
    const preview=!!previewOrigin&&new URL(previewOrigin).host===host;
    const trusted=live?"https://"+host:local?"http://"+host:preview?previewOrigin:null;
    if(!trusted||new URL(trusted).origin!==trusted||req.method!=="POST")return null;
    if(site&&site!=="same-origin")return null;
    if(supplied===trusted)return trusted;
    if((supplied==="null"||supplied==="")&&site==="same-origin"&&
       req.headers.get("sec-fetch-mode")==="navigate"&&req.headers.get("sec-fetch-dest")==="document")return trusted;
    return null;
  }catch{return null;}
}
export const escapeHtml=(s:unknown)=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]!));
