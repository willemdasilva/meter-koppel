"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AppHeader, useAuth } from "@/components/ui";

export default function ProjectsPage() {
  const router = useRouter();
  const { user, isAdmin } = useAuth();
  const [projects, setProjects] = useState<any[]>([]);
  const [newName, setNewName] = useState("");
  const [showCreate, setShowCreate] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me").then(r => { if (!r.ok) router.replace("/login"); });
    fetch("/api/projects").then(r => r.json()).then(d => { if (Array.isArray(d)) setProjects(d); });
  }, [router]);

  const createProject = async () => {
    if (!newName.trim()) return;
    const res = await fetch("/api/projects", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: newName }) });
    if (res.ok) { const p = await res.json(); setProjects([p, ...projects]); setNewName(""); setShowCreate(false); }
  };

  const deleteProject = async (pid: number) => {
    if (!confirm("Project verwijderen?")) return;
    await fetch(`/api/projects/${pid}`, { method: "DELETE" });
    setProjects(projects.filter(p => p.id !== pid));
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <AppHeader />
      <div className="max-w-lg mx-auto px-4 py-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Projecten</h2>
          {isAdmin && <button onClick={() => setShowCreate(!showCreate)} className="px-3 py-1.5 bg-primary text-white text-sm rounded-lg font-medium">+ Nieuw</button>}
        </div>

        {showCreate && (
          <div className="bg-white border rounded-xl p-4 flex gap-2">
            <input value={newName} onChange={e => setNewName(e.target.value)} placeholder="Projectnaam..." className="flex-1 px-3 py-2 border rounded-lg text-sm" autoFocus />
            <button onClick={createProject} className="px-4 py-2 bg-primary text-white text-sm rounded-lg">Aanmaken</button>
          </div>
        )}

        {projects.length > 0 ? projects.map(p => (
          <div key={p.id} className="bg-white border rounded-xl p-4 flex items-center gap-3 cursor-pointer hover:shadow-md transition-shadow active:scale-[0.99]" onClick={() => router.push(`/projects/${p.id}`)}>
            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary">📁</div>
            <div className="flex-1 min-w-0">
              <p className="font-medium truncate">{p.name}</p>
              <p className="text-xs text-gray-500">Aangemaakt {new Date(p.createdAt).toLocaleDateString("nl-NL")}</p>
            </div>
            {isAdmin && (
              <button onClick={e => { e.stopPropagation(); deleteProject(p.id); }} className="text-gray-300 hover:text-red-500 p-1">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
              </button>
            )}
          </div>
        )) : (
          <div className="text-center py-16 text-gray-400"><p>Geen projecten</p>{isAdmin && <p className="text-sm mt-1">Maak een nieuw project aan</p>}</div>
        )}
      </div>
    </div>
  );
}
