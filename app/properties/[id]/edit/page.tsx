import { notFound,redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { PropertyForm } from "@/components/property-form";
import type { Property } from "@/lib/types";
export default async function EditProperty({params}:{params:Promise<{id:string}>}){const {id}=await params;const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/login");const {data,error}=await supabase.from("properties").select("*").eq("id",id).eq("owner_id",user.id).maybeSingle();if(error||!data)notFound();const p=data as Property;if(!["draft","pending","rejected"].includes(p.status))redirect("/my-properties");return <main className="container max-w-4xl py-12"><Link href="/my-properties" className="text-sm font-semibold text-emerald-700">← My properties</Link><h1 className="mt-5 text-3xl font-extrabold text-[#10243a]">Edit property</h1><p className="mt-2 mb-7 text-sm text-slate-500">Changes will be sent for review again.</p><PropertyForm initial={p}/></main>}
