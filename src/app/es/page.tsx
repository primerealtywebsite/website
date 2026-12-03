import { LocalizedHome } from "@/components/sections/LocalizedHome";
import { ES, HOME_LANGUAGES } from "@/content/i18n";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({ title: ES.title, description: ES.description, path: "/es", image: "/og/home.jpg", locale: ES.ogLocale, languages: HOME_LANGUAGES });

export default function Page() {
  return <LocalizedHome t={ES} />;
}
