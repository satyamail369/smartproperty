import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Bath, BedDouble, CheckCircle2, MapPin, Ruler } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import type { Property } from "@/lib/types";
import { SavePropertyButton } from "@/components/save-property-button";
import { PropertyEngagement } from "@/components/property-engagement";

const money = (n: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(Number(n));
type Props = { params: Promise<{ id: string }> };
export default async function PropertyDetails({ params }: Props) {
  const { id } = await params;
  const supabase = await createClient();
  const { data, error } = await supabase.from("properties").select("*").eq("id", id).maybeSingle();
  if (error || !data) notFound();
  const property = data as Property;
  const { data: imageRows } = await supabase.from("property_images").select("id,storage_path,alt_text").eq("property_id", id).order("sort_order");
  const images = (imageRows ?? []).map(img => ({ ...img, url: supabase.storage.from("property-images").getPublicUrl(img.storage_path).data.publicUrl }));
  return <main className="container py-10"><Link href="/properties" className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-700"><ArrowLeft size={16}/> Back to properties</Link>
    <div className="mt-6 grid gap-8 lg:grid-cols-[1.6fr_1fr]"><section><div className="grid gap-3 sm:grid-cols-2">{images.length ? images.map((img,i)=><img key={img.id} src={img.url} alt={img.alt_text || property.title} className={`h-64 w-full rounded-2xl bg-slate-100 object-cover ${i===0 && images.length>1 ? "sm:col-span-2 sm:h-[420px]" : ""}`}/>) : <div className="flex h-72 items-center justify-center rounded-2xl bg-gradient-to-br from-slate-100 to-emerald-50 text-slate-400 sm:col-span-2">No photos uploaded for this property</div>}</div>
      <div className="mt-8"><p className="text-sm font-bold uppercase tracking-wider text-emerald-700">{property.category} · {property.listing_type === "sale" ? "For sale" : "For rent"}</p><h1 className="mt-2 text-3xl font-extrabold text-[#10243a]">{property.title}</h1><p className="mt-3 flex items-center gap-2 text-slate-500"><MapPin size={17}/>{[property.locality,property.city,property.district,property.state,property.postal_code].filter(Boolean).join(", ")}</p><p className="mt-6 whitespace-pre-line leading-7 text-slate-700">{property.description || "The owner has not added a description yet."}</p></div>
      <div className="mt-8"><h2 className="text-xl font-bold text-[#10243a]">Amenities</h2>{property.amenities?.length ? <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">{property.amenities.map(a=><div key={a} className="flex items-center gap-2 rounded-xl bg-slate-50 p-3 text-sm"><CheckCircle2 size={16} className="text-emerald-600"/>{a}</div>)}</div> : <p className="mt-2 text-sm text-slate-500">No amenities specified.</p>}</div>
    </section><aside><div className="card sticky top-24 p-6"><p className="text-sm font-semibold text-slate-500">Asking price</p><div className="mt-1 text-3xl font-extrabold text-[#10243a]">{money(Number(property.price))}</div>{property.listing_type === "rent" && <p className="text-sm text-slate-500">per month</p>}<div className="mt-6 grid grid-cols-2 gap-4 border-y border-slate-100 py-5 text-sm">{property.bedrooms !== null && <div className="flex items-center gap-2"><BedDouble size={18}/>{property.bedrooms} Bedrooms</div>}{property.bathrooms !== null && <div className="flex items-center gap-2"><Bath size={18}/>{property.bathrooms} Bathrooms</div>}<div className="flex items-center gap-2"><Ruler size={18}/>{property.area_value} {property.area_unit}</div><div className="capitalize">{property.property_type}</div></div><div className="mt-5"><SavePropertyButton propertyId={property.id}/><PropertyEngagement propertyId={property.id} sellerId={property.owner_id}/></div><p className="mt-5 text-xs leading-5 text-slate-500">Verify ownership, approvals and property documents independently before making a payment.</p></div></aside></div>
  </main>;
}
