import { z } from "zod";

export const buyerFinancingOptions = ["Preapproved", "Cash purchase", "Financing in progress", "Still exploring"] as const;
export const existingAgreementOptions = ["No", "Yes", "Unsure"] as const;

export const propertyInquirySchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("buy"),
    property: z.string().trim().min(3).max(300),
    timing: z.string().trim().min(2).max(100),
    financing: z.enum(buyerFinancingOptions),
    existingAgreement: z.enum(existingAgreementOptions),
  }),
  z.object({
    kind: z.literal("rent"),
    property: z.string().trim().min(3).max(300),
    timing: z.string().trim().min(2).max(100),
    monthlyBudget: z.string().trim().min(1).max(80),
  }),
]);
