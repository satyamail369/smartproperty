import Link from "next/link";
import { MapPin, BedDouble, Bath, Ruler } from "lucide-react";
import type { Property } from "@/lib/types";
import { createClient } from "@/lib/supabase/server";

const money = (n: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(Number(n));

export async function PropertyCard({ property }: { property: Property }) {
  const supabase = await createClient();
  const { data: images } = await supabase.from("property_images").select("storage_path").eq("property_id", property.id).order("sort_order").limit(1);
  const imageUrl = images?.[0]?.storage_path ? supabase.storage.from("property-images").getPublicUrl(images[0].storage_path).data.publicUrl : null;
  return <article className="card overflow-hidden">
    <div className="relative h-48 bg-gradient-to-br from-slate-100 to-emerald-50">
      {imageUrl ? <img src={imageUrl} alt={property.title} className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-sm font-medium text-slate-400">No property photo</div>}
      <span className="absolute left-3 top-3 rounded-full bg-white px-3 py-1 text-xs font-bold capitalize text-emerald-800 shadow">{property.listing_type === "sale" ? "For sale" : "For rent"}</span>
    </div>
    <div className="p-5">
      <div className="text-xl font-extrabold text-[#10243a]">{money(Number(property.price))}{property.listing_type === "rent" ? <span className="text-xs font-medium text-slate-500"> / month</span> : null}</div>
      <h2 className="mt-2 line-clamp-2 font-bold text-slate-900">{property.title}</h2>
      <p className="mt-1 flex items-center gap-1 text-sm text-slate-500"><MapPin size={14}/>{[property.locality, property.city, property.state].filter(Boolean).join(", ")}</p>
      <div className="mt-4 flex flex-wrap gap-3 border-t border-slate-100 pt-3 text-xs text-slate-600">
        {property.bedrooms !== null && <span className="flex items-center gap-1"><BedDouble size={14}/>{property.bedrooms} beds</span>}
        {property.bathrooms !== null && <span className="flex items-center gap-1"><Bath size={14}/>{property.bathrooms} baths</span>}
        <span className="flex items-center gap-1"><Ruler size={14}/>{property.area_value} {property.area_unit}</span>
      </div>
      <Link href={`/properties/${property.id}`} className="btn btn-outline mt-4 w-full">View details</Link>
    </div>
  </article>;
}
