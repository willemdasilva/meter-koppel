"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState("");
  const [role, setRole] = useState("MONTEUR");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    const endpoint = isRegister ? "/api/auth/register" : "/api/auth/login";
    const body = isRegister ? { email, password, name, role } : { email, password };

    try {
      const res = await fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = await res.json();
      if (!res.ok) { setError(data.error || "Fout bij inloggen"); return; }
      router.replace("/projects");
    } catch { setError("Netwerkfout"); }
    finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gray-50">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
          </div>
          <h1 className="text-2xl font-bold">Meter Koppel</h1>
          <p className="text-sm text-gray-500 mt-1">
            {isRegister ? "Maak een account aan" : "Log in om meters te koppelen"}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow-sm border p-6 space-y-4">
          {isRegister && (
            <>
              <div>
                <label className="block text-sm font-medium mb-1">Naam</label>
                <input type="text" value={name} onChange={e => setName(e.target.value)} required className="w-full px-3 py-2.5 border rounded-lg text-sm" placeholder="Je naam" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Rol</label>
                <select value={role} onChange={e => setRole(e.target.value)} className="w-full px-3 py-2.5 border rounded-lg text-sm">
                  <option value="MONTEUR">Monteur</option>
                  <option value="ADMIN">Werkvoorbereider</option>
                </select>
              </div>
            </>
          )}
          <div>
            <label className="block text-sm font-medium mb-1">E-mail</label>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} required className="w-full px-3 py-2.5 border rounded-lg text-sm" placeholder="naam@bedrijf.nl" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Wachtwoord</label>
            <input type="password" value={password} onChange={e => setPassword(e.target.value)} required className="w-full px-3 py-2.5 border rounded-lg text-sm" placeholder="••••••••" />
          </div>

          {error && <p className="text-sm text-red-600 bg-red-50 p-2 rounded">{error}</p>}

          <button type="submit" disabled={loading} className="w-full py-3 bg-primary text-white rounded-lg font-medium text-sm disabled:opacity-50">
            {loading ? "..." : isRegister ? "Registreren" : "Inloggen"}
          </button>
        </form>

        <p className="text-center text-sm text-gray-500 mt-4">
          {isRegister ? "Al een account?" : "Nog geen account?"}{" "}
          <button onClick={() => setIsRegister(!isRegister)} className="text-primary font-medium underline">
            {isRegister ? "Inloggen" : "Registreren"}
          </button>
        </p>

        <div className="mt-6 grid grid-cols-2 gap-3">
          <div className="p-3 rounded-lg bg-white border text-center">
            <p className="text-xs font-semibold text-primary">Werkvoorbereider</p>
            <p className="text-[10px] text-gray-500 mt-0.5">Import, beheer, export</p>
          </div>
          <div className="p-3 rounded-lg bg-white border text-center">
            <p className="text-xs font-semibold text-primary">Monteur</p>
            <p className="text-[10px] text-gray-500 mt-0.5">Scan & koppel meters</p>
          </div>
        </div>
      </div>
    </div>
  );
}
