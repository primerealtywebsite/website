import { LegalPage } from "@/components/sections/LegalPage";
import { site } from "@/config/site";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Privacy Policy | Prime 1 Realty & Property Management",
  description: "How Prime 1 Realty and Prime 1 Property Management collect, use and protect information: forms, uploads, analytics, advertising, portals and payments.",
  path: "/privacy-policy",
});

/**
 * Must reflect the systems actually in use (Antony's reviews, 26 Nov and 2 Dec 2026). Verified 2 Dec 2026 against
 * production: GA4, Google Ads tag, Meta Pixel and Microsoft Clarity are ACTIVE. Meta Conversions API (no
 * META_CAPI_TOKEN), Microsoft Advertising UET (no ID) and Stripe (no key) are NOT active, so they are not listed.
 * If any of them is switched on, add it back here first. The LinkedIn Insight Tag is listed automatically
 * once NEXT_PUBLIC_LINKEDIN_PARTNER_ID is set. Legal text: Antony approves before publication.
 */
export default function Privacy() {
  return (
    <LegalPage title="Privacy Policy" path="/privacy-policy" effective={process.env.NEXT_PUBLIC_OPENAI_CAM_MEASUREMENT === "true" ? (process.env.PRIVACY_POLICY_OPENAI_EFFECTIVE_DATE || "December 2, 2026") : "December 2, 2026"}>
      <p>This policy explains how {site.name} and {site.pmName}, DBAs of {site.legalName} (&ldquo;we&rdquo; or &ldquo;us&rdquo;), collect, use and share information when you use {site.url.replace("https://", "")}, our home search and related services.</p>

      <h2>1. Information we collect</h2>
      <ul>
        <li><b>Information you provide</b> in our forms: your name, phone number, email, property address and the answers you give (for example, buying, selling, rental, valuation, commercial and association management requests).</li>
        <li><b>Documents you upload</b>, such as an association&rsquo;s request for proposal (RFP) or supporting documents, and a résumé submitted with an employment application.</li>
        <li><b>Application information</b>: real estate agents applying to affiliate with {site.name} provide license, production and contact details; candidates applying for employment with {site.pmName} provide their Florida CAM license number, experience, employment preference and availability.</li>
        <li><b>Information collected automatically</b>, such as IP address, browser and device type, pages viewed, referring pages, advertising click identifiers and interactions with buttons and forms.</li>
        <li><b>Information from service providers</b>, such as MLS listing data and portal activity from our property management software.</li>
      </ul>

      <h2>2. How we use information</h2>
      <ul>
        <li>To respond to your requests, prepare property analyses, proposals and home matches, and provide real estate and community association management services.</li>
        <li>To review agent affiliation applications and employment applications.</li>
        <li>To contact you by phone and email about your request.</li>
        <li>To measure and improve our website and advertising.</li>
        <li>To comply with law and protect our rights.</li>
      </ul>

      <h2>3. How we share information</h2>
      <p>We do not sell your personal information. We share it only with service providers that help us operate, with parties to your transaction (for example, lenders or title companies) when you ask us to, and when required by law. Our service providers include:</p>
      <ul>
        <li><b>Website hosting</b> (Vercel) and <b>email delivery</b> (Resend and Google Workspace), which carry form submissions and uploaded documents to our office.</li>
        <li><b>MLS home search</b>: listing data is provided through the Internet Data Exchange program of Stellar MLS. Home search pages use Google Maps and Google reCAPTCHA (spam protection).</li>
        <li><b>Property management software</b> (Buildium) for owner, resident and association portals and rental applications.</li>
        <li><b>Commercial real estate software</b> (Buildout) for commercial listings and commercial inquiries only.</li>
        <li><b>Analytics and advertising platforms</b> described in section 5.</li>
      </ul>

      <h2>4. Phone and email</h2>
      <p>We contact you by phone or email about the request you submitted. Calls are placed by our staff; we do not use automated dialing or prerecorded calls. Our office line, {site.phone.display}, is for calls only and does not send or receive text messages, and none of our website forms enroll you in text messaging.</p>

      <h2>5. Cookies, analytics and advertising</h2>
      <p>We use cookies, pixels and similar technologies to understand how visitors use our site and to measure and improve our advertising:</p>
      <ul>
        <li><b>Google Analytics</b> and the <b>Google Ads</b> tag (including conversion measurement and enhanced conversions).</li>
        <li><b>Meta Pixel</b> (Facebook and Instagram advertising measurement).</li>
        {process.env.NEXT_PUBLIC_OPENAI_CAM_MEASUREMENT === "true" ? (
          <li><b>ChatGPT Ads conversion measurement</b>: If you arrive through a paid ChatGPT advertisement and choose optional measurement on our management proposal form, our server may send OpenAI a successful submission event, an opaque advertising click reference, an event identifier, a timestamp and the public landing-page address. This integration does not send names, contact details, association financial information or uploaded documents. Declining measurement does not affect your request.</li>
        ) : null}
        <li><b>Microsoft Clarity</b>, which records how visitors scroll and click (session replays and heatmaps) so we can improve the site. Clarity masks form entries.</li>
        {site.linkedin.partnerId ? (
          <li><b>LinkedIn Insight Tag</b> (LinkedIn advertising measurement and audiences of site visitors, for example people who viewed our careers pages).</li>
        ) : null}
      </ul>
      <p>When you submit a form, the Google tag may send your email address and phone number to Google in hashed form to measure ad performance (Google Ads enhanced conversions). Hashing converts the value into a fixed code with a one-way function (SHA-256); it is not encryption and the code cannot be converted back into the original value. These accounts are owned and controlled by Prime 1. You can control cookies in your browser, opt out of personalized Google ads at adssettings.google.com, and adjust ad preferences in your Meta account settings{site.linkedin.partnerId ? " and in your LinkedIn advertising settings" : ""}.</p>

      <h2>6. Data security and retention</h2>
      <p>We use reasonable administrative, technical and physical safeguards. No method of transmission or storage is completely secure. We keep information as long as needed for the purpose it was collected and for legal and recordkeeping requirements. Employment applications and résumés are kept on file for future employment consideration.</p>

      <h2>7. Your choices</h2>
      <p>You may ask us to access, correct or delete personal information we hold about you, subject to legal and recordkeeping requirements, by contacting us below.</p>

      <h2>8. Portals</h2>
      <p>Owner, resident and association portals and rental applications are provided through third-party property management software and are subject to that provider&rsquo;s terms and privacy policy.</p>

      <h2>9. Third-party links</h2>
      <p>Our site links to other websites. We are not responsible for their privacy practices.</p>

      <h2>10. Changes</h2>
      <p>We may update this policy and will post the new effective date on this page.</p>

      <h2>11. Contact</h2>
      <p>
        {site.legalName}, d/b/a {site.name} and {site.pmName}, {site.address.street}, {site.address.city}, {site.address.region} {site.address.postal}. Phone {site.phone.display}. Email <a href={`mailto:${site.email}`}>{site.email}</a>.
      </p>
    </LegalPage>
  );
}
