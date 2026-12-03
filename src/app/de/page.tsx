import { LocalizedHome } from "@/components/sections/LocalizedHome";
import { DE, HOME_LANGUAGES } from "@/content/i18n";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({ title: DE.title, description: DE.description, path: "/de", image: "/og/home.jpg", locale: DE.ogLocale, languages: HOME_LANGUAGES });

export default function Page() {
  return <LocalizedHome t={DE} />;
}
