export type ListingStatus = "draft" | "pending" | "active" | "rejected" | "sold" | "rented";
export type ListingType = "sale" | "rent";
export type PropertyCategory = "residential" | "commercial" | "agricultural";

export type Property = {
  id: string;
  owner_id: string;
  title: string;
  description: string | null;
  category: PropertyCategory;
  property_type: string;
  listing_type: ListingType;
  price: number;
  area_value: number;
  area_unit: "sqft" | "sqyd" | "acre" | "cent";
  state: string;
  district: string | null;
  city: string;
  locality: string | null;
  postal_code: string | null;
  bedrooms: number | null;
  bathrooms: number | null;
  facing: string | null;
  amenities: string[];
  latitude: number | null;
  longitude: number | null;
  status: ListingStatus;
  is_verified: boolean;
  is_featured: boolean;
  views_count: number;
  rejection_reason: string | null;
  created_at: string;
  updated_at: string;
};

export type PropertyImage = {
  id: string;
  property_id: string;
  storage_path: string;
  alt_text: string | null;
  sort_order: number;
  is_cover: boolean;
};
