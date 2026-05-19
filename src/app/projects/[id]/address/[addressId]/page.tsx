"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { AppHeader, useAuth } from "@/components/ui";

export default function AddressDetailPage() {
  const params = useParams();
  const id = params?.id as string;
  const addressId = params?.addressId as string;
  const router = useRouter();
  const { isAdmin } = useAuth();
  const [address, setAddress] = useState<any>(null);

  useEffect(() => {
    fetch(`/api/projects/${id}/addresses`).then(r => r.json()).then(addrs => {
      const a = addrs.find((a: any) => a.id === parseInt(addressId as string));
      setAddress(a);
    });
  }, [id, addressId]);

  const unlinkMeter = async (meterType: "energy" | "water") => {
    if (!confirm("Weet je zeker dat je deze koppeling wilt verwijderen?")) return;
    // For unlink we'd need a separate endpoint - simplified: just clear it
    alert("Ontkoppelen beschikbaar via werkvoorbereider-beheer");
  };

  if (!address) return <div className="min-h-screen flex items-center justify-center"><p className="text-gray-400">Laden...</p></div>;

  const hasEnergy = !!address.energyMeterLinked;
  const hasWater = !!address.waterMeterLinked;

  return (
    <div className="min-h-screen bg-gray-50">
      <AppHeader title={`#${address.bouwnummer}`} showBack backPath={`/projects/${id}/addresses`} />
      <div className="max-w-lg mx-auto px-4 py-6 space-y-4">
        {/* Address info */}
        <div className="bg-white border rounded-xl p-4">
          <p className="font-semibold">{address.straatnaam} {address.huisnummer}</p>
          <p className="text-sm text-gray-500">{address.postcode} {address.plaatsnaam}</p>
          <p className="text-xs text-gray-400 mt-1">Bouwnummer: {address.bouwnummer}</p>
          {address.building && <p className="text-xs text-gray-400">Gebouw: {address.building.name}</p>}
        </div>

        {/* Energy meter */}
        <div className="bg-white border rounded-xl p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2"><span className="text-amber-500">⚡</span><span className="text-sm font-medium">Energiemeter</span></div>
            {hasEnergy && <span className="text-green-500 text-sm">✓</span>}
          </div>
          {hasEnergy ? (
            <div className="bg-gray-50 rounded-lg px-3 py-2">
              <p className="text-xs text-gray-500">Serienummer</p>
              <p className="font-mono text-sm font-medium">{address.energyMeterLinked}</p>
            </div>
          ) : (
            <button onClick={() => router.push(`/projects/${id}/address/${addressId}/scan/energy`)} className="w-full py-3 border-2 border-dashed rounded-lg text-sm text-gray-500 hover:border-primary hover:text-primary transition-colors">
              ⚡ Energiemeter scannen
            </button>
          )}
        </div>

        {/* Water meter */}
        <div className="bg-white border rounded-xl p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2"><span className="text-blue-500">💧</span><span className="text-sm font-medium">Watermeter</span></div>
            {hasWater && <span className="text-green-500 text-sm">✓</span>}
          </div>
          {hasWater ? (
            <div className="bg-gray-50 rounded-lg px-3 py-2">
              <p className="text-xs text-gray-500">Serienummer</p>
              <p className="font-mono text-sm font-medium">{address.waterMeterLinked}</p>
            </div>
          ) : (
            <button onClick={() => router.push(`/projects/${id}/address/${addressId}/scan/water`)} className="w-full py-3 border-2 border-dashed rounded-lg text-sm text-gray-500 hover:border-blue-500 hover:text-blue-500 transition-colors">
              💧 Watermeter scannen
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
