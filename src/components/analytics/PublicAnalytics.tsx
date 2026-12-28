"use client";
import { usePathname } from "next/navigation";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { privateHref, privatePath } from "@/lib/private-pages";
import { MetaPixel } from "./MetaPixel";
import { GoogleTag } from "./GoogleTag";
import { MicrosoftUet } from "./MicrosoftUet";
import { MicrosoftClarity } from "./MicrosoftClarity";
import { LinkedInInsight } from "./LinkedInInsight";

export function PublicAnalytics() {
  const path=usePathname();
  if(!path || privatePath(path)) return null;
  return <><MetaPixel/><GoogleTag/><MicrosoftUet/><MicrosoftClarity/><LinkedInInsight/><SpeedInsights beforeSend={event => {
    if (privateHref(event.url) || privateHref(window.location.href)) return null;
    const url = new URL(event.url, window.location.origin);
    url.search = ""; url.hash = "";
    return {...event, url: url.href};
  }}/></>;
}
