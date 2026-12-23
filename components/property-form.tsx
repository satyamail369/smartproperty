"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const amenitiesList = ["Parking", "Lift", "Security", "Power backup", "Water supply", "Garden", "Gym", "Swimming pool", "Road access", "Compound wall"];

type Existing = { id: string; title: string; description: string | null; category: string; property_type: string; listing_type: string; price: number; area_value: number; area_unit: string; state: string; district?: string | null; city: string; locality: string | null; postal_code?: string | null; bedrooms: number | null; bathrooms: number | null; facing: string | null; amenities?: string[] | null;};
export function PropertyForm({ initial }: { initial?: Existing }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>(initial?.amenities ?? []);
  const [files, setFiles] = useState<File[]>([]);
  const isEdit = Boolean(initial?.id);

  async function submit(formData: FormData) {
    setBusy(true); setError("");
    const supabase = createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) { setError("Your session has expired. Please log in again."); setBusy(false); return; }

    const payload = {
      owner_id: user.id,
      title: String(formData.get("title") ?? "").trim(),
      description: String(formData.get("description") ?? "").trim(),
      category: String(formData.get("category")),
      property_type: String(formData.get("property_type") ?? "").trim(),
      listing_type: String(formData.get("listing_type")),
      price: Number(formData.get("price")),
      area_value: Number(formData.get("area_value")),
      area_unit: String(formData.get("area_unit")),
      state: String(formData.get("state") ?? "").trim(),
      district: String(formData.get("district") ?? "").trim() || null,
      city: String(formData.get("city") ?? "").trim(),
      locality: String(formData.get("locality") ?? "").trim() || null,
      postal_code: String(formData.get("postal_code") ?? "").trim() || null,
      bedrooms: formData.get("bedrooms") ? Number(formData.get("bedrooms")) : null,
      bathrooms: formData.get("bathrooms") ? Number(formData.get("bathrooms")) : null,
      facing: String(formData.get("facing") ?? "").trim() || null,
      amenities: selectedAmenities,
      status: "pending" as const,
    };
    if (payload.title.length < 8 || !payload.city || !payload.state || payload.price < 0 || payload.area_value <= 0) {
      setError("Please enter a title (at least 8 characters), location, valid price and area."); setBusy(false); return;
    }

    const { owner_id: _ownerId, ...editablePayload } = payload;
    const result = isEdit
      ? await supabase.from("properties").update(editablePayload).eq("id", initial!.id).select("id").single()
      : await supabase.from("properties").insert(payload).select("id").single();
    if (result.error || !result.data) { setError(result.error?.message ?? "Unable to save property."); setBusy(false); return; }
    const propertyId = result.data.id;

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const path = `${user.id}/${propertyId}/${crypto.randomUUID()}.${ext}`;
      const { error: uploadError } = await supabase.storage.from("property-images").upload(path, file, { upsert: false, contentType: file.type });
      if (uploadError) { setError(`Property saved, but image upload failed: ${uploadError.message}. You can edit the listing and retry.`); setBusy(false); return; }
      const { error: imageError } = await supabase.from("property_images").insert({ property_id: propertyId, storage_path: path, alt_text: payload.title, sort_order: i, is_cover: i === 0 });
      if (imageError) { setError(`Property saved, but image record failed: ${imageError.message}`); setBusy(false); return; }
    }
    router.push("/my-properties?submitted=1"); router.refresh();
  }

  return <form action={submit} className="space-y-7">
    <section className="card space-y-4 p-5 md:p-7"><div><h2 className="text-lg font-bold text-[#10243a]">Basic information</h2><p className="mt-1 text-sm text-slate-500">Describe the property clearly.</p></div>
      <label className="block text-sm font-semibold">Property title *<input className="field mt-2" name="title" required minLength={8} maxLength={160} defaultValue={initial?.title} placeholder="Example: East-facing 2 BHK apartment near main road"/></label>
      <div className="grid gap-4 sm:grid-cols-2"><label className="text-sm font-semibold">Category *<select className="field mt-2" name="category" defaultValue={initial?.category ?? "residential"}><option value="residential">Residential</option><option value="commercial">Commercial</option><option value="agricultural">Agricultural land</option></select></label><label className="text-sm font-semibold">Property type *<select className="field mt-2" name="property_type" defaultValue={initial?.property_type ?? "Apartment"}><option>Apartment</option><option>Independent House</option><option>Villa</option><option>Residential Plot</option><option>Commercial Shop</option><option>Office Space</option><option>Warehouse</option><option>Agricultural Land</option><option>Farm House</option></select></label><label className="text-sm font-semibold">Listing type *<select className="field mt-2" name="listing_type" defaultValue={initial?.listing_type ?? "sale"}><option value="sale">For sale</option><option value="rent">For rent</option></select></label><label className="text-sm font-semibold">Price (₹) *<input className="field mt-2" name="price" type="number" min="0" step="1" required defaultValue={initial?.price}/></label></div>
      <label className="block text-sm font-semibold">Description<textarea className="field mt-2 min-h-28" name="description" defaultValue={initial?.description ?? ""} placeholder="Mention the property's condition, nearby facilities and special features."/></label>
    </section>
    <section className="card space-y-4 p-5 md:p-7"><h2 className="text-lg font-bold text-[#10243a]">Area and location</h2><div className="grid gap-4 sm:grid-cols-2"><label className="text-sm font-semibold">Area *<input className="field mt-2" name="area_value" type="number" min="0.01" step="0.01" required defaultValue={initial?.area_value}/></label><label className="text-sm font-semibold">Area unit<select className="field mt-2" name="area_unit" defaultValue={initial?.area_unit ?? "sqft"}><option value="sqft">Square feet</option><option value="sqyd">Square yards</option><option value="acre">Acres</option><option value="cent">Cents</option></select></label><label className="text-sm font-semibold">State *<select className="field mt-2" name="state" defaultValue={initial?.state ?? "Telangana"}><option>Telangana</option><option>Andhra Pradesh</option><option>Karnataka</option><option>Tamil Nadu</option><option>Maharashtra</option><option>Other</option></select></label><label className="text-sm font-semibold">District<input className="field mt-2" name="district" defaultValue={initial?.district ?? ""}/></label><label className="text-sm font-semibold">City / Town *<input className="field mt-2" name="city" required defaultValue={initial?.city} placeholder="Hyderabad, Bhimavaram, Eluru"/></label><label className="text-sm font-semibold">Locality<input className="field mt-2" name="locality" defaultValue={initial?.locality ?? ""} placeholder="Area / colony / village"/></label><label className="text-sm font-semibold">PIN code<input className="field mt-2" name="postal_code" inputMode="numeric" pattern="[0-9]{6}" defaultValue={initial?.postal_code ?? ""}/></label><label className="text-sm font-semibold">Facing<input className="field mt-2" name="facing" defaultValue={initial?.facing ?? ""} placeholder="East / West / North / South"/></label></div></section>
    <section className="card space-y-4 p-5 md:p-7"><h2 className="text-lg font-bold text-[#10243a]">Property details</h2><div className="grid gap-4 sm:grid-cols-2"><label className="text-sm font-semibold">Bedrooms<input className="field mt-2" name="bedrooms" type="number" min="0" defaultValue={initial?.bedrooms ?? ""}/></label><label className="text-sm font-semibold">Bathrooms<input className="field mt-2" name="bathrooms" type="number" min="0" defaultValue={initial?.bathrooms ?? ""}/></label></div><div><p className="mb-3 text-sm font-semibold">Amenities</p><div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{amenitiesList.map(a=><label key={a} className="flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" checked={selectedAmenities.includes(a)} onChange={e=>setSelectedAmenities(old=>e.target.checked?[...old,a]:old.filter(x=>x!==a))}/>{a}</label>)}</div></div></section>
    <section className="card space-y-3 p-5 md:p-7"><h2 className="text-lg font-bold text-[#10243a]">Property photos</h2><p className="text-sm text-slate-500">Upload JPG, PNG or WebP images, up to 5 MB each. The first new image becomes the cover photo.</p><input className="field" type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={e=>setFiles(Array.from(e.target.files ?? []).filter(f=>f.size<=5*1024*1024).slice(0,8))}/><p className="text-xs text-slate-500">{files.length} new image(s) selected. Maximum 8 new images.</p></section>
    {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    <div className="flex flex-wrap items-center justify-between gap-3"><p className="max-w-xl text-xs leading-5 text-slate-500">Your listing will be submitted for admin review. It will become publicly visible after approval.</p><button disabled={busy} className="btn btn-primary min-w-44">{busy ? "Saving..." : isEdit ? "Save changes" : "Submit property"}</button></div>
  </form>;
}
