"use client";
import { usePathname } from "next/navigation";
import { privatePath } from "@/lib/private-pages";
import { MetaPixel } from "./MetaPixel";
import { GoogleTag } from "./GoogleTag";
import { MicrosoftUet } from "./MicrosoftUet";
import { MicrosoftClarity } from "./MicrosoftClarity";
import { LinkedInInsight } from "./LinkedInInsight";

export function PublicAnalytics() {
  const path=usePathname();
  if(!path || privatePath(path)) return null;
  return <><MetaPixel/><GoogleTag/><MicrosoftUet/><MicrosoftClarity/><LinkedInInsight/></>;
}
