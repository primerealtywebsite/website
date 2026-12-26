export const SELLER_MINIMUM = "$1,000,000";
export const MANAGEMENT_MINIMUM = "$10,000";
export const TAMPA_COMMERCIAL_CAM_PATH = "/tampa-bay-commercial-association-management";

export const LISTING_COUNTIES = ["Miami-Dade", "Broward", "Palm Beach", "Martin", "St. Lucie"] as const;
export const LISTING_COUNTY_FIELD = "Property county";
export const LISTING_REGION = "Miami-Dade, Broward, Palm Beach, Martin and St. Lucie counties";
export const LISTING_COVERAGE = `Our South Florida listing team serves ${LISTING_REGION}.`;

export const RESIDENTIAL_LISTING_COUNTIES = ["Hillsborough", "Pinellas", "Pasco", ...LISTING_COUNTIES] as const;
export const RESIDENTIAL_LISTING_COVERAGE = `Our residential listing team serves Hillsborough, Pinellas and Pasco counties in Tampa Bay, and ${LISTING_REGION} in South Florida.`;

export const LISTING_VALUE_FIELD = "Estimated sale price";
export const LISTING_VALUES = ["Under $1,000,000", "$1,000,000 to $1,999,999", "$2,000,000 to $4,999,999", "$5,000,000 or more"];
export const MANAGEMENT_FEE_FIELD = "Monthly base management fee";
export const MANAGEMENT_FEES = ["Under $10,000", "$10,000 or more"];
export const LISTING_REQUIREMENT = `Prime 1 represents sellers of properties expected to sell for ${SELLER_MINIMUM} or more.`;
export const MANAGEMENT_REQUIREMENT = `New engagements start at ${MANAGEMENT_MINIMUM} per month in base management fees. Staffing and transition costs are scoped separately.`;
