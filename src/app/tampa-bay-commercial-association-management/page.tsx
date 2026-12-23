import { ProposalForm } from "@/components/management/ProposalForm";
import { ServicePage } from "@/components/sections/ServicePage";
import { COMMERCIAL_ASSOCIATION_TYPES } from "@/content/management";
import { SERVICES } from "@/content/services";
import { pageMeta } from "@/lib/seo";

const data = SERVICES.tampaCommercialCAM;

export const metadata = pageMeta({ title: data.meta.title, description: data.meta.description, path: data.path, image: data.hero.image });

export default function Page() {
  return <ServicePage data={data} form={<ProposalForm associationTypes={COMMERCIAL_ASSOCIATION_TYPES} />} emergency />;
}
