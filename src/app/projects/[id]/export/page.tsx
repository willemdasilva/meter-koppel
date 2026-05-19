"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { AppHeader } from "@/components/ui";

export default function ExportPage() {
  const params = useParams();
  const id = params?.id as string;
  const [downloading, setDownloading] = useState(false);

  const handleExport = async () => {
    setDownloading(true);
    try {
      const res = await fetch(`/api/projects/${id}/export`);
      if (!res.ok) { const d = await res.json(); alert(d.error); return; }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = `Invulbladmeterlijst.xlsx`;
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch { alert("Export mislukt"); }
    finally { setDownloading(false); }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <AppHeader title="Exporteren" showBack backPath={`/projects/${id}`} />
      <div className="max-w-lg mx-auto px-4 py-6">
        <div className="bg-white border rounded-xl p-6 text-center">
          <span className="text-4xl">📥</span>
          <h2 className="font-semibold text-lg mt-2 mb-2">Excel Exporteren</h2>
          <p className="text-sm text-gray-500 mb-6">Download de meterlijst met alle koppelingen</p>
          <button onClick={handleExport} disabled={downloading} className="w-full py-3 bg-primary text-white rounded-lg text-sm font-medium disabled:opacity-50">
            {downloading ? "Downloaden..." : "Download Excel"}
          </button>
        </div>
      </div>
    </div>
  );
}
