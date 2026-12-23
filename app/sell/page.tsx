import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { PropertyForm } from "@/components/property-form";

export default async function Sell() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/sell");
  return <main className="container max-w-4xl py-12"><div className="mb-7"><Link href="/my-properties" className="text-sm font-semibold text-emerald-700">← My properties</Link><p className="mt-5 text-sm font-bold uppercase tracking-wider text-emerald-700">Owner / Agent workspace</p><h1 className="mt-2 text-3xl font-extrabold text-[#10243a]">List your property</h1><p className="mt-2 text-slate-600">Enter accurate details and upload clear photos. Your listing will be reviewed before it appears publicly.</p></div><PropertyForm /></main>;
}
