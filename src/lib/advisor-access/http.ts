import "server-only";
export const privateHeaders={"Cache-Control":"private, no-store, max-age=0","Referrer-Policy":"no-referrer","X-Robots-Tag":"noindex, nofollow, noarchive","X-Content-Type-Options":"nosniff","X-Frame-Options":"DENY"};
export function sameOrigin(req:Request){
  const origin=req.headers.get("origin")||"", host=req.headers.get("host")||"";
  try{
    const u=new URL(origin);
    const live=origin==="https://www.prime1realty.net"||origin==="https://prime1realty.net";
    const local=!process.env.VERCEL&&process.env.VERCEL_ENV!=="production"&&/^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(origin);
    const preview=process.env.VERCEL_ENV==="preview"&&origin===process.env.LISTING_STUDIO_PREVIEW_ORIGIN;
    return u.origin===origin&&u.host===host&&(live||local||preview);
  }catch{return false;}
}
export const escapeHtml=(s:unknown)=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]!));
