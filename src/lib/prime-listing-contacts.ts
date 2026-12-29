import "server-only";
import { z } from "zod";

export const listingInquiryPath = /^\/property\/([a-f0-9]{32})\/?$/i;

const ListingContact = z.object({
  advisor: z.email().regex(/@prime1realty\.net$/i),
  mls: z.string().trim().min(1).max(80),
});

export function primeListingContact(id: string) {
  if (!/^[a-f0-9]{32}$/i.test(id)) return null;
  try {
    const listings = JSON.parse(process.env.PRIME_LISTING_CONTACTS ?? "{}");
    const contact = ListingContact.safeParse(listings?.[id.toLowerCase()]);
    return contact.success ? contact.data : null;
  } catch {
    return null;
  }
}
