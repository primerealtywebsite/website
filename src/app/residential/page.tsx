import { redirect } from "next/navigation";
import { idx } from "@/config/site";

export default function Page() {
  redirect(idx.search);
}
