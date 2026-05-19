"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { AppHeader, useAuth } from "@/components/ui";

export default function ProjectDashboard() {
  const params = useParams();
  const id = params?.id as string;
  const router = useRouter();
  const { user, isAdmin } = useAuth();
  const [project, setProject] = useState<any>(null);
  const [meterType, setMeterType] = useState<"energy" | "water">("energy");
  const [startSerial, setStartSerial] = useState("");
  const [endSerial, setEndSerial] = useState("");
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    fetch(`/api/projects/${id}`).then(r => r.json()).then(setProject);
  }, [id]);

  const generateRange = async () => {
    if (!startSerial || !endSerial) return;
    setGenerating(true);
    const res = await fetch(`/api/projects/${id}/meters`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "generateRange", meterType, startSerial, endSerial }),
    });
    const data = await res.json();
    if (res.ok) { alert(`${data.created} meters aangemaakt${data.skipped > 0 ? ` (${data.skipped} overgeslagen)` : ""}`); setStartSerial(""); setEndSerial(""); fetch(`/api/projects/${id}`).then(r => r.json()).then(setProject); }
    else alert(data.error);
    setGenerating(false);
  };

  if (!project) return <div className="min-h-screen flex items-center justify-center"><p className="text-gray-400">Laden...</p></div>;

  const stats = project.stats || {};
  const progress = stats.total > 0 ? Math.round((stats.fullyLinked / stats.total) * 100) : 0;

  return (
    <div className="min-h-screen bg-gray-50">
      <AppHeader title={project.name} showBack backPath="/projects" />
      <div className="max-w-lg mx-auto px-4 py-6 space-y-5">
        {/* Progress */}
        <div className="bg-white border rounded-xl p-5">
          <div className="flex justify-between items-center mb-3">
            <span className="text-xs font-medium text-gray-500 uppercase tracking-wide">Voortgang</span>
            <span className="text-2xl font-bold text-primary">{progress}%</span>
          </div>
          <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden">
            <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${progress}%` }} />
          </div>
          <div className="grid grid-cols-3 gap-3 mt-4">
            <div className="text-center p-2 rounded-lg bg-green-50"><p className="text-lg font-bold text-green-600">{stats.fullyLinked || 0}</p><p className="text-[10px] text-gray-500">Volledig</p></div>
            <div className="text-center p-2 rounded-lg bg-yellow-50"><p className="text-lg font-bold text-yellow-600">{stats.partiallyLinked || 0}</p><p className="text-[10px] text-gray-500">Deels</p></div>
            <div className="text-center p-2 rounded-lg bg-gray-50"><p className="text-lg font-bold text-gray-500">{stats.notLinked || 0}</p><p className="text-[10px] text-gray-500">Open</p></div>
          </div>
        </div>

        {/* Meter counts */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-white border rounded-xl p-3">
            <div className="flex items-center gap-2 mb-1"><span className="text-amber-500">⚡</span><span className="text-xs font-medium">Energiemeters</span></div>
            <p className="text-xs text-gray-500">{(project.energyMetersCount || 0) - (project.energyLinked || 0)} beschikbaar · {project.energyLinked || 0} gekoppeld</p>
          </div>
          <div className="bg-white border rounded-xl p-3">
            <div className="flex items-center gap-2 mb-1"><span className="text-blue-500">💧</span><span className="text-xs font-medium">Watermeters</span></div>
            <p className="text-xs text-gray-500">{(project.waterMetersCount || 0) - (project.waterLinked || 0)} beschikbaar · {project.waterLinked || 0} gekoppeld</p>
          </div>
        </div>

        {/* Quick actions */}
        <div className="grid grid-cols-2 gap-3">
          <button onClick={() => router.push(`/projects/${id}/addresses`)} className="bg-white border rounded-xl p-4 text-center hover:shadow-md transition-shadow active:scale-[0.98]">
            <span className="text-2xl">📋</span><p className="text-sm font-medium mt-1">Adressen</p><p className="text-[10px] text-gray-500">{stats.total || 0} woningen</p>
          </button>
          {isAdmin && (
            <button onClick={() => router.push(`/projects/${id}/import`)} className="bg-white border rounded-xl p-4 text-center hover:shadow-md transition-shadow active:scale-[0.98]">
              <span className="text-2xl">📤</span><p className="text-sm font-medium mt-1">Importeren</p><p className="text-[10px] text-gray-500">Excel uploaden</p>
            </button>
          )}
          {isAdmin && (
            <button onClick={() => router.push(`/projects/${id}/export`)} className="bg-white border rounded-xl p-4 text-center hover:shadow-md transition-shadow active:scale-[0.98]">
              <span className="text-2xl">📥</span><p className="text-sm font-medium mt-1">Exporteren</p><p className="text-[10px] text-gray-500">Excel downloaden</p>
            </button>
          )}
          <button onClick={() => router.push(`/projects/${id}/addresses`)} className="bg-white border rounded-xl p-4 text-center hover:shadow-md transition-shadow active:scale-[0.98]">
            <span className="text-2xl">🏢</span><p className="text-sm font-medium mt-1">Gebouwen</p><p className="text-[10px] text-gray-500">{project.buildings?.length || 0} gebouwen</p>
          </button>
        </div>

        {/* Meter range generator (admin) */}
        {isAdmin && (
          <div className="bg-white border rounded-xl p-4">
            <h3 className="text-sm font-medium mb-3">Meterreeksen toevoegen</h3>
            <select value={meterType} onChange={e => setMeterType(e.target.value as any)} className="w-full px-3 py-2 border rounded-lg text-sm mb-2">
              <option value="energy">Energiemeter</option>
              <option value="water">Watermeter</option>
            </select>
            <div className="grid grid-cols-2 gap-2 mb-2">
              <input placeholder="Eerste nr." value={startSerial} onChange={e => setStartSerial(e.target.value)} className="px-3 py-2 border rounded-lg text-sm font-mono" />
              <input placeholder="Laatste nr." value={endSerial} onChange={e => setEndSerial(e.target.value)} className="px-3 py-2 border rounded-lg text-sm font-mono" />
            </div>
            <button onClick={generateRange} disabled={!startSerial || !endSerial || generating} className="w-full py-2 bg-primary text-white text-sm rounded-lg disabled:opacity-50">
              {generating ? "Genereren..." : "Reeks Toevoegen"}
            </button>
          </div>
        )}

        {/* Buildings */}
        {project.buildings?.length > 0 && (
          <div>
            <h3 className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-2">Gebouwen</h3>
            <div className="space-y-2">
              {project.buildings.map((b: any) => (
                <button key={b.id} onClick={() => router.push(`/projects/${id}/addresses?building=${b.id}`)} className="w-full bg-white border rounded-xl p-3 text-left hover:shadow-sm transition-shadow">
                  <span className="text-sm font-medium">{b.name}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
