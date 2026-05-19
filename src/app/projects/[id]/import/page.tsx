"use client";

import { useState, useRef } from "react";
import { useRouter, useParams } from "next/navigation";
import { AppHeader } from "@/components/ui";

export default function ImportPage() {
  const params = useParams();
  const id = params?.id as string;
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<any>(null);
  const [step, setStep] = useState<"upload" | "preview" | "success">("upload");

  const handleFile = async (f: File) => {
    setFile(f); setError(null);
    try {
      const XLSX = await import("xlsx");
      const buffer = await f.arrayBuffer();
      const wb = XLSX.read(buffer, { type: "array" });
      if (!wb.SheetNames.includes("Adresgegevens")) { setError('Tabblad "Adresgegevens" ontbreekt'); return; }
      const data = XLSX.utils.sheet_to_json<any>(wb.Sheets["Adresgegevens"]);
      const buildings = Array.from(new Set(data.map((r: any) => String(r.Gebouw || "Onbekend"))));
      setPreview({ addresses: data, buildings });
      setStep("preview");
    } catch { setError("Kan bestand niet lezen"); }
  };

  const handleImport = async () => {
    if (!file) return;
    setUploading(true); setError(null);
    const formData = new FormData();
    formData.append("file", file);
    try {
      const res = await fetch(`/api/projects/${id}/import`, { method: "POST", body: formData });
      const data = await res.json();
      if (res.ok) { setResult(data); setStep("success"); } else { setError(data.error); }
    } catch { setError("Netwerkfout"); }
    finally { setUploading(false); }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <AppHeader title="Importeren" showBack backPath={`/projects/${id}`} />
      <div className="max-w-lg mx-auto px-4 py-6 space-y-4">
        {step === "upload" && (
          <div className="bg-white border rounded-xl p-6">
            <div className="text-center mb-6">
              <span className="text-4xl">📤</span>
              <h2 className="font-semibold text-lg mt-2">Adressen Importeren</h2>
              <p className="text-sm text-gray-500 mt-1">Upload een Excel met tabblad "Adresgegevens"</p>
            </div>
            <input ref={fileRef} type="file" accept=".xlsx,.xls" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f); }} />
            <div onClick={() => fileRef.current?.click()} className="border-2 border-dashed rounded-xl p-8 text-center cursor-pointer hover:border-primary/50">
              {file ? <p className="text-sm font-medium">{file.name}</p> : <><p className="text-sm text-gray-500">Klik om bestand te selecteren</p><p className="text-xs text-gray-400 mt-1">.xlsx of .xls</p></>}
            </div>
            {error && <p className="text-sm text-red-600 bg-red-50 p-3 rounded-lg mt-4">{error}</p>}
          </div>
        )}

        {step === "preview" && preview && (
          <>
            <div className="bg-white border rounded-xl p-5">
              <h2 className="font-semibold mb-4">Voorbeeld</h2>
              <div className="space-y-2">
                <div className="flex justify-between p-3 bg-gray-50 rounded-lg"><span className="text-sm">Gebouwen</span><span className="font-semibold">{preview.buildings.length}</span></div>
                <div className="flex justify-between p-3 bg-gray-50 rounded-lg"><span className="text-sm">Adressen</span><span className="font-semibold">{preview.addresses.length}</span></div>
              </div>
              {preview.addresses.slice(0, 3).map((a: any, i: number) => (
                <p key={i} className="text-xs text-gray-500 mt-2">#{a.Bouwnummer} — {a.Straatnaam} {a.Huisnummer}</p>
              ))}
            </div>
            {error && <p className="text-sm text-red-600 bg-red-50 p-3 rounded-lg">{error}</p>}
            <div className="flex gap-3">
              <button onClick={() => { setStep("upload"); setFile(null); setPreview(null); }} className="flex-1 py-3 border rounded-lg text-sm">Terug</button>
              <button onClick={handleImport} disabled={uploading} className="flex-1 py-3 bg-primary text-white rounded-lg text-sm disabled:opacity-50">{uploading ? "Importeren..." : "Bevestig Import"}</button>
            </div>
          </>
        )}

        {step === "success" && result && (
          <div className="bg-white border rounded-xl p-6 text-center">
            <span className="text-4xl">✓</span>
            <h2 className="font-semibold text-lg mt-2 mb-4">Import Succesvol</h2>
            <p className="text-sm text-gray-500">{result.summary.addresses} adressen, {result.summary.buildings} gebouwen</p>
            <button onClick={() => router.push(`/projects/${id}`)} className="w-full mt-6 py-3 bg-primary text-white rounded-lg text-sm">Naar Project</button>
          </div>
        )}
      </div>
    </div>
  );
}
