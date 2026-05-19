"use client";

import { useEffect, useState, useMemo } from "react";
import { useRouter, useParams, useSearchParams } from "next/navigation";
import { AppHeader, getStatus, StatusBadge } from "@/components/ui";

export default function AddressListPage() {
  const params = useParams();
  const id = params?.id as string;
  const router = useRouter();
  const searchParams = useSearchParams();
  const [addresses, setAddresses] = useState<any[]>([]);
  const [buildings, setBuildings] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "linked" | "partial" | "pending">("all");
  const [selectedBuilding, setSelectedBuilding] = useState<number | null>(() => {
    const b = searchParams?.get("building");
    return b ? parseInt(b) : null;
  });

  useEffect(() => {
    fetch(`/api/projects/${id}/addresses`).then(r => r.json()).then(setAddresses);
    fetch(`/api/projects/${id}`).then(r => r.json()).then(d => setBuildings(d.buildings || []));
  }, [id]);

  const filtered = useMemo(() => {
    return addresses.filter(addr => {
      if (selectedBuilding && addr.buildingId !== selectedBuilding) return false;
      const status = getStatus(addr);
      if (filter !== "all" && status !== filter) return false;
      if (search) {
        const q = search.toLowerCase();
        return addr.bouwnummer.toLowerCase().includes(q) || addr.straatnaam.toLowerCase().includes(q) || addr.huisnummer.toLowerCase().includes(q) || addr.postcode.toLowerCase().includes(q);
      }
      return true;
    });
  }, [addresses, search, filter, selectedBuilding]);

  return (
    <div className="min-h-screen bg-gray-50">
      <AppHeader title="Adressen" showBack backPath={`/projects/${id}`} />
      <div className="max-w-lg mx-auto px-4 py-4 space-y-3">
        {/* Building filter */}
        {buildings.length > 1 && (
          <div className="flex gap-2 overflow-x-auto pb-1">
            <button onClick={() => setSelectedBuilding(null)} className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap ${!selectedBuilding ? "bg-primary text-white" : "bg-white border text-gray-600"}`}>Alle</button>
            {buildings.map(b => (
              <button key={b.id} onClick={() => setSelectedBuilding(b.id)} className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap ${selectedBuilding === b.id ? "bg-primary text-white" : "bg-white border text-gray-600"}`}>{b.name}</button>
            ))}
          </div>
        )}

        {/* Search */}
        <div className="relative">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
          <input placeholder="Zoek op bouwnummer, straat..." value={search} onChange={e => setSearch(e.target.value)} className="w-full pl-9 pr-3 py-2.5 border rounded-lg text-sm bg-white" />
        </div>

        {/* Status filter */}
        <div className="flex gap-2">
          {(["all", "linked", "partial", "pending"] as const).map(f => (
            <button key={f} onClick={() => setFilter(f)} className={`px-3 py-1.5 rounded-full text-xs font-medium ${filter === f ? "bg-primary text-white" : "bg-white border text-gray-600"}`}>
              {f === "all" ? "Alles" : f === "linked" ? "Volledig" : f === "partial" ? "Deels" : "Open"}
            </button>
          ))}
        </div>

        {/* List */}
        <div className="space-y-2">
          {filtered.map(addr => {
            const status = getStatus(addr);
            return (
              <button key={addr.id} onClick={() => router.push(`/projects/${id}/address/${addr.id}`)} className="w-full bg-white border rounded-xl p-3.5 text-left hover:shadow-md transition-all active:scale-[0.99]">
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm ${status === "linked" ? "bg-green-100 text-green-600" : status === "partial" ? "bg-yellow-100 text-yellow-600" : "bg-gray-100 text-gray-400"}`}>
                    {status === "linked" ? "✓" : status === "partial" ? "½" : "○"}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-sm">#{addr.bouwnummer}</span>
                      <StatusBadge status={status} />
                    </div>
                    <p className="text-xs text-gray-500 truncate">{addr.straatnaam} {addr.huisnummer}, {addr.plaatsnaam}</p>
                  </div>
                  <div className="flex gap-1">
                    <span className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold ${addr.energyMeterLinked ? "bg-green-100 text-green-600" : "bg-gray-100 text-gray-400"}`}>E</span>
                    <span className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold ${addr.waterMeterLinked ? "bg-green-100 text-green-600" : "bg-gray-100 text-gray-400"}`}>W</span>
                  </div>
                </div>
              </button>
            );
          })}
          {filtered.length === 0 && <p className="text-center py-12 text-gray-400 text-sm">Geen adressen gevonden</p>}
        </div>
      </div>
    </div>
  );
}
