"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
export function DeletePropertyButton({ id }: { id: string }) {
  const [busy,setBusy] = useState(false); const router = useRouter();
  async function remove() {
    if (!window.confirm("Delete this property listing? This cannot be undone.")) return;
    setBusy(true); const supabase = createClient();
    const { data: images } = await supabase.from("property_images").select("storage_path").eq("property_id",id);
    if (images?.length) {
      const { error: storageError } = await supabase.storage.from("property-images").remove(images.map(x=>x.storage_path));
      if (storageError) { setBusy(false); window.alert(`Unable to remove property photos: ${storageError.message}`); return; }
    }
    const { error } = await supabase.from("properties").delete().eq("id",id);
    setBusy(false);
    if (error) { window.alert(`Unable to delete listing: ${error.message}`); return; }
    router.refresh();
  }
  return <button type="button" disabled={busy} onClick={remove} className="rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50">{busy?"Deleting...":"Delete"}</button>;
}
