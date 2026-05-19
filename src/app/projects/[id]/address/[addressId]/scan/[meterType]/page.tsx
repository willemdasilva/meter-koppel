"use client";

import { useEffect, useRef, useState, useMemo, useCallback } from "react";
import { useRouter, useParams } from "next/navigation";
import { AppHeader, useAuth } from "@/components/ui";

export default function ScanPage() {
  const params = useParams();
  const id = params?.id as string;
  const addressId = params?.addressId as string;
  const meterType = params?.meterType as string;
  const projectId = id as string;
  const addrId = addressId as string;
  const router = useRouter();
  const { user, isAdmin } = useAuth();

  const [mode, setMode] = useState<"scan" | "select">("scan");
  const [serialNumber, setSerialNumber] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [showSearch, setShowSearch] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [scannerError, setScannerError] = useState<string | null>(null);
  const [extracting, setExtracting] = useState(false);
  const [availableMeters, setAvailableMeters] = useState<any[]>([]);
  const [linking, setLinking] = useState(false);
  const [address, setAddress] = useState<any>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showAddAndLink, setShowAddAndLink] = useState(false);
  const [newMeterSerial, setNewMeterSerial] = useState("");
  const [torchOn, setTorchOn] = useState(false);
  const [torchSupported, setTorchSupported] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [zoomSupported, setZoomSupported] = useState(false);
  const [maxZoom, setMaxZoom] = useState(4);
  const [focusPoint, setFocusPoint] = useState<{ x: number; y: number } | null>(null);
  const scannerRef = useRef<any>(null);
  const isScannerRunning = useRef(false);
  const videoTrackRef = useRef<MediaStreamTrack | null>(null);
  const scanPausedRef = useRef(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isEnergy = meterType === "energy";

  useEffect(() => {
    fetch(`/api/projects/${projectId}/addresses`).then(r => r.json()).then(addrs => {
      setAddress(addrs.find((a: any) => a.id === parseInt(addrId)));
    });
    loadMeters();
  }, [projectId, addrId]);

  const loadMeters = () => {
    fetch(`/api/projects/${projectId}/meters?type=${meterType}`).then(r => r.json()).then(setAvailableMeters);
  };

  const filteredMeters = useMemo(() => {
    if (!searchQuery) return availableMeters;
    const q = searchQuery.toLowerCase();
    return availableMeters.filter(m => m.serialNumber.toLowerCase().includes(q));
  }, [availableMeters, searchQuery]);

  const isUrl = (t: string) => { try { const u = new URL(t); return u.protocol === "http:" || u.protocol === "https:"; } catch { return false; } };

  const extractSerial = async (url: string) => {
    setExtracting(true); setError(null);
    try {
      const res = await fetch("/api/extract-serial-from-url", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url }) });
      const data = await res.json();
      if (res.ok && data.serialNumber) { setSerialNumber(data.serialNumber); } else { setError(data.error || "Serienummer niet gevonden"); }
    } catch { setError("Netwerkfout"); }
    finally { setExtracting(false); }
  };

  // ─── Scanner ──────────────────────────────────────────────────────────────
  const stopScanner = useCallback(async () => {
    if (scannerRef.current && isScannerRunning.current) { try { await scannerRef.current.stop(); } catch {} isScannerRunning.current = false; }
    if (scannerRef.current) { try { scannerRef.current.clear(); } catch {} scannerRef.current = null; }
    videoTrackRef.current = null; setTorchOn(false); setTorchSupported(false); setZoomSupported(false);
  }, []);

  const setupCapabilities = useCallback(async () => {
    await new Promise(r => setTimeout(r, 600));
    const video = containerRef.current?.querySelector("video");
    if (!video?.srcObject) return;
    const track = (video.srcObject as MediaStream).getVideoTracks()[0];
    if (!track) return;
    videoTrackRef.current = track;
    try {
      const cap = track.getCapabilities() as any;
      if (cap.torch) setTorchSupported(true);
      if (cap.zoom) { setZoomSupported(true); setMaxZoom(Math.min(cap.zoom.max || 4, 10)); const z = Math.min(2, cap.zoom.max || 4); setZoomLevel(z); await track.applyConstraints({ advanced: [{ zoom: z } as any] }); }
      const adv: any = {};
      if (cap.focusMode?.includes("continuous")) adv.focusMode = "continuous";
      if (cap.exposureMode?.includes("continuous")) adv.exposureMode = "continuous";
      if (Object.keys(adv).length) await track.applyConstraints({ advanced: [adv] });
    } catch {}
  }, []);

  const startScanner = useCallback(async () => {
    setScannerError(null);
    await new Promise(r => setTimeout(r, 200));
    if (!document.getElementById("qr-reader")) { setScannerError("Scanner niet beschikbaar"); return; }
    try {
      const { Html5Qrcode, Html5QrcodeSupportedFormats } = await import("html5-qrcode");
      if (scannerRef.current) { try { await scannerRef.current.stop(); } catch {} try { scannerRef.current.clear(); } catch {} }
      const formats = isEnergy
        ? [Html5QrcodeSupportedFormats.QR_CODE, Html5QrcodeSupportedFormats.DATA_MATRIX]
        : [Html5QrcodeSupportedFormats.EAN_13, Html5QrcodeSupportedFormats.EAN_8, Html5QrcodeSupportedFormats.CODE_128, Html5QrcodeSupportedFormats.CODE_39, Html5QrcodeSupportedFormats.CODE_93];
      const scanner = new Html5Qrcode("qr-reader", { formatsToSupport: formats, verbose: false });
      scannerRef.current = scanner;
      await scanner.start(
        { facingMode: { exact: "environment" } },
        { fps: 20, qrbox: (w: number, h: number) => { const s = Math.floor(Math.min(w, h) * 0.5); return { width: s, height: s }; }, aspectRatio: 1.0, experimentalFeatures: { useBarCodeDetectorIfSupported: false } } as any,
        (text: string) => { if (scanPausedRef.current) return; stopScanner(); if (isEnergy && isUrl(text)) extractSerial(text); else setSerialNumber(text); },
        () => {}
      );
      isScannerRunning.current = true;
      setupCapabilities();
    } catch {
      try {
        const { Html5Qrcode, Html5QrcodeSupportedFormats } = await import("html5-qrcode");
        const formats = isEnergy ? [Html5QrcodeSupportedFormats.QR_CODE] : [Html5QrcodeSupportedFormats.EAN_13, Html5QrcodeSupportedFormats.CODE_128];
        const scanner = new Html5Qrcode("qr-reader", { formatsToSupport: formats, verbose: false });
        scannerRef.current = scanner;
        await scanner.start({ facingMode: "environment" }, { fps: 20, qrbox: (w: number, h: number) => ({ width: Math.floor(Math.min(w, h) * 0.5), height: Math.floor(Math.min(w, h) * 0.5) }), aspectRatio: 1.0 } as any,
          (text: string) => { if (scanPausedRef.current) return; stopScanner(); if (isEnergy && isUrl(text)) extractSerial(text); else setSerialNumber(text); }, () => {});
        isScannerRunning.current = true; setupCapabilities();
      } catch (e: any) {
        const msg = e?.message || "";
        if (msg.includes("NotAllowed")) setScannerError("Camera geweigerd. Sta camera toe.");
        else if (msg.includes("NotFound")) setScannerError("Geen camera gevonden.");
        else setScannerError("Scanner kon niet starten.");
      }
    }
  }, [stopScanner, isEnergy, setupCapabilities]);

  const handleTap = useCallback(async (e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    const track = videoTrackRef.current;
    if (!track || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const cx = "touches" in e ? e.touches[0].clientX : e.clientX;
    const cy = "touches" in e ? e.touches[0].clientY : e.clientY;
    setFocusPoint({ x: cx - rect.left, y: cy - rect.top });
    setTimeout(() => setFocusPoint(null), 1000);
    scanPausedRef.current = true;
    try { const cap = track.getCapabilities() as any; if (cap.focusMode?.includes("manual")) await track.applyConstraints({ advanced: [{ focusMode: "manual" } as any] }); } catch {}
    setTimeout(async () => { scanPausedRef.current = false; try { await videoTrackRef.current?.applyConstraints({ advanced: [{ focusMode: "continuous" } as any] }); } catch {} }, 800);
  }, []);

  const handleZoom = async (d: number) => { const nz = Math.max(1, Math.min(maxZoom, zoomLevel + d)); setZoomLevel(nz); try { await videoTrackRef.current?.applyConstraints({ advanced: [{ zoom: nz } as any] }); } catch {} };
  const handleTorch = async () => { const ns = !torchOn; try { await videoTrackRef.current?.applyConstraints({ advanced: [{ torch: ns } as any] }); setTorchOn(ns); } catch {} };

  const handlePhotoScan = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return;
    try {
      const { Html5Qrcode, Html5QrcodeSupportedFormats } = await import("html5-qrcode");
      const formats = isEnergy ? [Html5QrcodeSupportedFormats.QR_CODE] : [Html5QrcodeSupportedFormats.EAN_13, Html5QrcodeSupportedFormats.CODE_128];
      const s = new Html5Qrcode("photo-temp", { formatsToSupport: formats, verbose: false });
      const result = await s.scanFile(file, true); s.clear();
      if (isEnergy && isUrl(result)) extractSerial(result); else setSerialNumber(result);
    } catch { alert("Geen code gevonden in foto."); }
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  useEffect(() => { if (mode === "scan" && !success && !serialNumber && !extracting) startScanner(); return () => { stopScanner(); }; }, [mode, success, startScanner, stopScanner]);
  useEffect(() => { return () => { stopScanner(); }; }, [stopScanner]);

  // ─── Link ─────────────────────────────────────────────────────────────────
  const handleLink = async () => {
    const serial = serialNumber.trim(); if (!serial) return;
    setLinking(true); setError(null);
    const res = await fetch(`/api/projects/${projectId}/link`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ addressId: parseInt(addrId), serialNumber: serial, meterType }) });
    const data = await res.json();
    if (res.ok) { setSuccess(true); } else { if (res.status === 404) setShowAddAndLink(true); else setError(data.error); }
    setLinking(false);
  };

  const handleAddAndLink = async () => {
    const serial = serialNumber.trim();
    const res = await fetch(`/api/projects/${projectId}/meters`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ meterType, serialNumber: serial }) });
    if (res.ok) { setShowAddAndLink(false); handleLink(); } else { const d = await res.json(); alert(d.error); }
  };

  const handleAddMeter = async () => {
    if (!newMeterSerial.trim()) return;
    const res = await fetch(`/api/projects/${projectId}/meters`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ meterType, serialNumber: newMeterSerial.trim() }) });
    if (res.ok) { setShowAddModal(false); setNewMeterSerial(""); loadMeters(); } else { const d = await res.json(); alert(d.error); }
  };

  const handleRescan = () => { setSerialNumber(""); setScannerError(null); setError(null); if (mode === "scan") startScanner(); };

  // ─── Success ──────────────────────────────────────────────────────────────
  if (success) return (
    <div className="min-h-screen bg-gray-50">
      <AppHeader title="Gekoppeld" showBack backPath={`/projects/${projectId}/address/${addrId}`} />
      <div className="max-w-lg mx-auto px-4 py-8">
        <div className="bg-white border rounded-xl p-6 text-center">
          <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-4"><span className="text-2xl">✓</span></div>
          <h2 className="font-semibold text-lg mb-2">Meter Gekoppeld</h2>
          <p className="font-mono text-sm bg-gray-50 rounded-lg px-3 py-2 inline-block mb-6">{serialNumber}</p>
          <div className="space-y-3">
            <button onClick={() => router.push(`/projects/${projectId}/address/${addrId}`)} className="w-full py-3 bg-primary text-white rounded-lg text-sm font-medium">Terug naar woning</button>
            <button onClick={() => router.push(`/projects/${projectId}/addresses`)} className="w-full py-3 border rounded-lg text-sm">Naar woninglijst</button>
          </div>
        </div>
      </div>
    </div>
  );

  // ─── Main ─────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-gray-50">
      <AppHeader title={isEnergy ? "Energiemeter" : "Watermeter"} showBack backPath={`/projects/${projectId}/address/${addrId}`} />
      <div className="max-w-lg mx-auto px-4 py-4 space-y-3">
        {/* Address */}
        <div className="bg-white border rounded-xl p-3 flex items-center gap-2 text-sm">
          <span>{isEnergy ? "⚡" : "💧"}</span>
          <span className="font-medium">#{address?.bouwnummer}</span>
          <span className="text-gray-500">{address?.straatnaam} {address?.huisnummer}</span>
        </div>

        {/* Mode toggle */}
        <div className="flex gap-2">
          <button onClick={() => { setMode("scan"); setSerialNumber(""); setScannerError(null); }} className={`flex-1 py-2 rounded-lg text-sm font-medium ${mode === "scan" ? "bg-primary text-white" : "bg-white border"}`}>{isEnergy ? "QR Scannen" : "Scannen"}</button>
          <button onClick={() => { stopScanner(); setMode("select"); }} className={`flex-1 py-2 rounded-lg text-sm font-medium ${mode === "select" ? "bg-primary text-white" : "bg-white border"}`}>Selecteren</button>
        </div>

        {/* SCAN */}
        {mode === "scan" && !serialNumber && !extracting && (
          <>
            {isEnergy && !scannerError && <p className="text-xs text-gray-500 text-center">Tik op de QR-code om scherp te stellen</p>}
            <div className="bg-white border rounded-xl overflow-hidden relative">
              {scannerError ? (
                <div className="p-6 text-center"><p className="text-sm text-red-600 mb-3">{scannerError}</p><button onClick={handleRescan} className="px-4 py-2 border rounded-lg text-sm">Opnieuw</button></div>
              ) : (
                <div ref={containerRef} onClick={isEnergy ? handleTap : undefined} onTouchEnd={isEnergy ? handleTap : undefined} className="relative">
                  <div id="qr-reader" className="w-full" />
                  {focusPoint && <div className="absolute w-12 h-12 border-2 border-white rounded-full animate-ping pointer-events-none" style={{ left: focusPoint.x - 24, top: focusPoint.y - 24 }} />}
                </div>
              )}
            </div>
            {!scannerError && (zoomSupported || torchSupported) && (
              <div className="flex items-center justify-center gap-3">
                {zoomSupported && (
                  <div className="flex items-center gap-1 bg-white border rounded-full px-2 py-1">
                    <button onClick={() => handleZoom(-0.5)} disabled={zoomLevel <= 1} className="w-7 h-7 flex items-center justify-center text-sm disabled:opacity-30">−</button>
                    <span className="text-xs font-mono w-8 text-center">{zoomLevel.toFixed(1)}x</span>
                    <button onClick={() => handleZoom(0.5)} disabled={zoomLevel >= maxZoom} className="w-7 h-7 flex items-center justify-center text-sm disabled:opacity-30">+</button>
                  </div>
                )}
                {torchSupported && <button onClick={handleTorch} className={`px-3 py-1.5 rounded-full text-xs border ${torchOn ? "bg-primary text-white" : ""}`}>{torchOn ? "Lamp uit" : "💡 Lamp"}</button>}
              </div>
            )}
            {isEnergy && (
              <div className="text-center">
                <input ref={fileInputRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={handlePhotoScan} />
                <button onClick={() => fileInputRef.current?.click()} className="text-[11px] text-gray-400 underline">Lukt scannen niet? Maak een foto</button>
              </div>
            )}
          </>
        )}
        <div id="photo-temp" className="hidden" />

        {extracting && <div className="bg-white border rounded-xl p-6 text-center"><div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full mx-auto mb-3" /><p className="text-sm">Serienummer ophalen...</p></div>}

        {/* SELECT */}
        {mode === "select" && (
          <div className="bg-white border rounded-xl p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-medium">Selecteer {isEnergy ? "energiemeter" : "watermeter"}</h3>
              <button onClick={() => setShowSearch(!showSearch)} className="text-xs text-primary">{showSearch ? "Verberg" : "🔍 Zoeken"}</button>
            </div>
            {showSearch && <input placeholder="Filter..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="w-full px-3 py-2 border rounded-lg text-sm font-mono mb-3" />}
            <div className="max-h-64 overflow-y-auto space-y-1 border rounded-lg p-1">
              {filteredMeters.length > 0 ? filteredMeters.map(m => (
                <button key={m.id} onClick={() => { setSerialNumber(m.serialNumber); setError(null); }} className={`w-full text-left px-3 py-3 rounded-md text-sm font-mono ${serialNumber === m.serialNumber ? "bg-primary text-white" : "hover:bg-gray-50"}`}>{m.serialNumber}</button>
              )) : <p className="text-center py-6 text-xs text-gray-400">Geen meters beschikbaar</p>}
            </div>
            <p className="text-xs text-gray-400 mt-2">{availableMeters.length} beschikbaar</p>
            <button onClick={() => setShowAddModal(true)} className="w-full mt-2 py-2 text-xs text-gray-500 hover:text-primary">+ Meter toevoegen</button>
          </div>
        )}

        {/* Error */}
        {error && <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-700">{error}</div>}

        {/* Confirm */}
        {serialNumber ? (
          <div className="sticky bottom-4 space-y-2">
            <div className="flex items-center justify-between px-1">
              <span className="text-xs text-gray-500">Geselecteerd: <span className="font-mono font-medium text-gray-900">{serialNumber}</span></span>
              {mode === "scan" && <button onClick={handleRescan} className="text-xs text-primary underline">Opnieuw</button>}
            </div>
            <button onClick={handleLink} disabled={linking} className="w-full py-3.5 bg-primary text-white rounded-lg text-sm font-medium disabled:opacity-50">
              {linking ? "Koppelen..." : `Meter ${serialNumber.length > 12 ? serialNumber.slice(0, 12) + "…" : serialNumber} koppelen`}
            </button>
          </div>
        ) : (
          <button disabled className="w-full py-3.5 bg-gray-200 text-gray-400 rounded-lg text-sm font-medium">Meter Koppelen</button>
        )}
      </div>

      {/* Add and link modal */}
      {showAddAndLink && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl p-6 max-w-sm w-full">
            <h3 className="font-semibold mb-2">Meter toevoegen?</h3>
            <p className="text-sm text-gray-600 mb-4"><span className="font-mono">{serialNumber}</span> is niet bekend. Toevoegen en koppelen?</p>
            <div className="flex gap-2">
              <button onClick={() => setShowAddAndLink(false)} className="flex-1 py-2 border rounded-lg text-sm">Annuleren</button>
              <button onClick={handleAddAndLink} className="flex-1 py-2 bg-primary text-white rounded-lg text-sm">Toevoegen & Koppelen</button>
            </div>
          </div>
        </div>
      )}

      {/* Add meter modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl p-6 max-w-sm w-full">
            <h3 className="font-semibold mb-4">Meter Toevoegen</h3>
            <p className="text-sm text-gray-500 mb-2">{isEnergy ? "⚡ Energiemeter" : "💧 Watermeter"}</p>
            <input placeholder="Serienummer" value={newMeterSerial} onChange={e => setNewMeterSerial(e.target.value)} className="w-full px-3 py-2 border rounded-lg text-sm font-mono mb-4" />
            <div className="flex gap-2">
              <button onClick={() => { setShowAddModal(false); setNewMeterSerial(""); }} className="flex-1 py-2 border rounded-lg text-sm">Annuleren</button>
              <button onClick={handleAddMeter} disabled={!newMeterSerial.trim()} className="flex-1 py-2 bg-primary text-white rounded-lg text-sm disabled:opacity-50">Toevoegen</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
