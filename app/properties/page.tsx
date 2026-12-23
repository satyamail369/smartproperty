import Link from "next/link";
import { SearchX } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import type { Property } from "@/lib/types";
import { PropertyCard } from "@/components/property-card";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
export default async function Properties({ searchParams }: Props) {
  const params = await searchParams;
  const get = (key: string) => typeof params[key] === "string" ? String(params[key]).trim() : "";
  const supabase = await createClient();
  let query = supabase.from("properties").select("*", { count: "exact" }).eq("status", "active");
  if (get("city")) query = query.ilike("city", `%${get("city")}%`);
  if (get("locality")) query = query.ilike("locality", `%${get("locality")}%`);
  if (get("listing_type")) query = query.eq("listing_type", get("listing_type"));
  if (get("category")) query = query.eq("category", get("category"));
  if (get("property_type")) query = query.ilike("property_type", `%${get("property_type")}%`);
  if (get("min_price") && Number.isFinite(Number(get("min_price")))) query = query.gte("price", Number(get("min_price")));
  if (get("max_price") && Number.isFinite(Number(get("max_price")))) query = query.lte("price", Number(get("max_price")));
  if (get("min_area") && Number.isFinite(Number(get("min_area")))) query = query.gte("area_value", Number(get("min_area")));
  if (get("max_area") && Number.isFinite(Number(get("max_area")))) query = query.lte("area_value", Number(get("max_area")));
  if (get("bedrooms")) query = query.gte("bedrooms", Number(get("bedrooms")));
  const { data, error, count } = await query.order("created_at", { ascending: false }).range(0, 23);
  const rows = (data ?? []) as Property[];
  return <main className="container py-12"><div className="mb-8"><p className="text-sm font-bold uppercase tracking-wider text-emerald-700">Property marketplace</p><h1 className="mt-2 text-3xl font-extrabold text-[#10243a]">Find your next property</h1><p className="mt-2 text-sm text-slate-500">{count ?? 0} matching active listings</p></div>
    <form className="card mb-8 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4"><input className="field" name="city" placeholder="City" defaultValue={get("city")}/><input className="field" name="locality" placeholder="Locality" defaultValue={get("locality")}/><select className="field" name="listing_type" defaultValue={get("listing_type")}><option value="">Buy or rent</option><option value="sale">Buy</option><option value="rent">Rent</option></select><select className="field" name="category" defaultValue={get("category")}><option value="">All categories</option><option value="residential">Residential</option><option value="commercial">Commercial</option><option value="agricultural">Agricultural</option></select><input className="field" name="property_type" placeholder="Property type" defaultValue={get("property_type")}/><input className="field" name="min_price" type="number" min="0" placeholder="Minimum price (₹)" defaultValue={get("min_price")}/><input className="field" name="max_price" type="number" min="0" placeholder="Maximum price (₹)" defaultValue={get("max_price")}/><input className="field" name="min_area" type="number" min="0" placeholder="Minimum area" defaultValue={get("min_area")}/><input className="field" name="max_area" type="number" min="0" placeholder="Maximum area" defaultValue={get("max_area")}/><select className="field" name="bedrooms" defaultValue={get("bedrooms")}><option value="">Any bedrooms</option><option value="1">1+ bedrooms</option><option value="2">2+ bedrooms</option><option value="3">3+ bedrooms</option><option value="4">4+ bedrooms</option></select><button className="btn btn-primary">Search properties</button><Link href="/properties" className="btn btn-outline text-center">Clear filters</Link></form>
    {error ? <div className="card p-8 text-center"><h2 className="font-bold">Unable to load listings</h2><p className="mt-2 text-sm text-slate-500">{error.message}</p></div> : rows.length ? <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">{rows.map(p=><PropertyCard key={p.id} property={p}/>)}</div> : <div className="card p-12 text-center"><SearchX className="mx-auto text-slate-400" size={34}/><h2 className="mt-4 text-xl font-bold text-[#10243a]">No matching properties yet</h2><p className="mt-2 text-sm text-slate-500">Try changing your filters or check again later.</p><Link href="/properties" className="btn btn-primary mt-5">Clear filters</Link></div>}
  </main>;
}
