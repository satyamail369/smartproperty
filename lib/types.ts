export type PropertyCategory = "residential" | "commercial" | "agricultural";
export type PropertyStatus = "draft" | "pending" | "active" | "rejected" | "sold" | "rented";
export type ProfileRole = "customer" | "owner" | "agent" | "admin";
export type Property = {
  id: string; title: string; description: string | null; category: PropertyCategory;
  property_type: string; listing_type: "sale" | "rent"; price: number; area_value: number;
  area_unit: "sqft" | "sqyd" | "acre" | "cent"; city: string; locality: string | null;
  state: string; bedrooms: number | null; bathrooms: number | null; facing: string | null;
  status: PropertyStatus; is_verified: boolean; created_at: string; amenities?: string[] | null; rejection_reason?: string | null; district?: string | null; postal_code?: string | null; owner_id: string; 
};
