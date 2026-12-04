import Script from "next/script";
import { site } from "@/config/site";

/**
 * LinkedIn Insight Tag: page views, retargeting audiences (e.g. everyone who visited /join) and
 * conversions for LinkedIn ads. Off until NEXT_PUBLIC_LINKEDIN_PARTNER_ID is set. Conversions are
 * sent from lib/meta.ts track() (agent applications, and other leads when that ID is set).
 * Not loaded on local dev hosts, so testing never adds fake visits to the audiences. Not loaded when the
 * visit starts on /financing (mortgage calculator): LinkedIn's Insight Tag agreement bars pages offering
 * consumer financial services.
 */
export function LinkedInInsight() {
  const id = site.linkedin.partnerId;
  if (!id) return null;
  return (
    <Script id="linkedin-insight" strategy="afterInteractive">
      {`if(["localhost","127.0.0.1","[::1]"].indexOf(location.hostname)<0&&!/^\\/financing/.test(location.pathname)){window._linkedin_partner_id="${id}";window._linkedin_data_partner_ids=window._linkedin_data_partner_ids||[];window._linkedin_data_partner_ids.push("${id}");(function(l){if(!l){window.lintrk=function(a,b){window.lintrk.q.push([a,b])};window.lintrk.q=[]}var s=document.getElementsByTagName("script")[0];var b=document.createElement("script");b.type="text/javascript";b.async=true;b.src="https://snap.licdn.com/li.lms-analytics/insight.min.js";s.parentNode.insertBefore(b,s);})(window.lintrk);}`}
    </Script>
  );
}
