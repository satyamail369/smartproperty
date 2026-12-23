"use client";
import { useEffect, useState } from "react";
import { Heart } from "lucide-react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
export function SavePropertyButton({ propertyId }: { propertyId: string }) {
 const [saved,setSaved]=useState(false),[busy,setBusy]=useState(false),[userId,setUserId]=useState<string|null>(null); const router=useRouter();
 useEffect(()=>{const s=createClient(); void s.auth.getUser().then(async({data})=>{const id=data.user?.id??null;setUserId(id);if(id){const {data:row}=await s.from("saved_properties").select("id").eq("user_id",id).eq("property_id",propertyId).maybeSingle();setSaved(!!row)}})},[propertyId]);
 async function toggle(){if(!userId){router.push("/login");return}setBusy(true);const s=createClient();if(saved){const {error}=await s.from("saved_properties").delete().eq("user_id",userId).eq("property_id",propertyId);if(!error)setSaved(false)}else{const {error}=await s.from("saved_properties").insert({user_id:userId,property_id:propertyId});if(!error)setSaved(true);else alert(error.message)}setBusy(false)}
 return <button disabled={busy} onClick={toggle} className="btn btn-outline inline-flex items-center gap-2"><Heart size={17} fill={saved?"currentColor":"none"}/>{saved?"Saved":"Save property"}</button>
}
