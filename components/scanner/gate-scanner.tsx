"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import jsQR from "jsqr";
import { GateScanResult } from "@/lib/types";
import {
    QrCode, CheckCircle2, XCircle, AlertTriangle, Camera, CameraOff,
    Key, Lock, ShieldCheck, Volume2, VolumeX, AlertCircle, ArrowRight,
} from "lucide-react";

interface AuthorizedScannerSession {
    mode: "PIN" | "SESSION";
    pin?: string;
    staffName: string;
    eventId: string | null;
    eventTitle: string;
    venueName: string;
}

export function GateScanner() {
    const [session, setSession] = useState<AuthorizedScannerSession | null>(null);
    const [isCheckingAuth, setIsCheckingAuth] = useState(true);
    const [pinInput, setPinInput] = useState("");
    const [authError, setAuthError] = useState<string | null>(null);
    const [isAuthorizing, setIsAuthorizing] = useState(false);

    const [inputToken, setInputToken] = useState("");
    const [gateName, setGateName] = useState("Main Entrance - Gate A");
    const [isScanning, setIsScanning] = useState(false);
    const [scanResult, setScanResult] = useState<GateScanResult | null>(null);
    const [scanError, setScanError] = useState<string | null>(null);
    const [soundEnabled, setSoundEnabled] = useState(true);
    const [scanHistory, setScanHistory] = useState<GateScanResult[]>([]);
    const [stats, setStats] = useState({ total: 0, successful: 0, duplicates: 0 });

    const [cameraActive, setCameraActive] = useState(false);
    const [cameraError, setCameraError] = useState<string | null>(null);
    const videoRef = useRef<HTMLVideoElement | null>(null);
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const fileInputRef = useRef<HTMLInputElement | null>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const scanLoopRef = useRef<number | null>(null);
    const lastScannedRef = useRef<{ token: string; at: number }>({ token: "", at: 0 });
    const isValidatingRef = useRef(false);

    useEffect(() => {
        let active = true;
        async function trySessionAuth() {
            try {
                const res = await fetch("/api/scanner/auth", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({}),
                });
                const data = await res.json();
                if (active && res.ok && data.success && data.staff) {
                    setSession({
                        mode: "SESSION",
                        staffName: data.staff.staffName,
                        eventId: data.staff.eventId,
                        eventTitle: data.staff.eventTitle,
                        venueName: data.staff.venueName,
                    });
                    if (data.stats) setStats(data.stats);
                    if (Array.isArray(data.recentScans)) setScanHistory(data.recentScans);
                }
            } catch {
                // Requires PIN entry
            } finally {
                if (active) setIsCheckingAuth(false);
            }
        }
        trySessionAuth();
        return () => { active = false; };
    }, []);

    const stopCamera = useCallback(() => {
        if (scanLoopRef.current) {
            window.clearInterval(scanLoopRef.current);
            scanLoopRef.current = null;
        }
        if (streamRef.current) {
            streamRef.current.getTracks().forEach((track) => track.stop());
            streamRef.current = null;
        }
        if (videoRef.current) videoRef.current.srcObject = null;
        setCameraActive(false);
    }, []);

    useEffect(() => {
        if (cameraActive && videoRef.current && streamRef.current) {
            videoRef.current.srcObject = streamRef.current;
            videoRef.current.play().catch(() => { });
        }
    }, [cameraActive]);

    useEffect(() => () => stopCamera(), [stopCamera]);

    const triggerBeep = useCallback((type: "success" | "error") => {
        if (!soundEnabled || typeof window === "undefined") return;
        try {
            const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
            const ctx = new AudioCtx();
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.connect(gain);
            gain.connect(ctx.destination);
            if (type === "success") {
                osc.frequency.setValueAtTime(880, ctx.currentTime);
                osc.frequency.setValueAtTime(1760, ctx.currentTime + 0.1);
                gain.gain.setValueAtTime(0.3, ctx.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);
                osc.start(ctx.currentTime);
                osc.stop(ctx.currentTime + 0.3);
            } else {
                osc.frequency.setValueAtTime(220, ctx.currentTime);
                osc.frequency.setValueAtTime(110, ctx.currentTime + 0.15);
                gain.gain.setValueAtTime(0.4, ctx.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.4);
                osc.start(ctx.currentTime);
                osc.stop(ctx.currentTime + 0.4);
            }
        } catch { }
    }, [soundEnabled]);

    const handlePinUnlock = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!pinInput.trim()) return;
        setIsAuthorizing(true);
        setAuthError(null);
        try {
            const res = await fetch("/api/scanner/auth", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ pin: pinInput.trim() }),
            });
            const data = await res.json();
            if (!res.ok || !data.success) return setAuthError(data.error || "Invalid Gate Staff PIN.");
            setSession({
                mode: "PIN",
                pin: pinInput.trim(),
                staffName: data.staff.staffName,
                eventId: data.staff.eventId,
                eventTitle: data.staff.eventTitle,
                venueName: data.staff.venueName,
            });
            if (data.stats) setStats(data.stats);
            if (Array.isArray(data.recentScans)) setScanHistory(data.recentScans);
            setPinInput("");
        } catch {
            setAuthError("Network error verifying staff PIN.");
        } finally {
            setIsAuthorizing(false);
        }
    };

    const handleValidate = useCallback(async (tokenToTest?: string) => {
        const payload = (tokenToTest ?? inputToken).trim();
        if (!payload || !session || isValidatingRef.current) return;

        isValidatingRef.current = true;
        setIsScanning(true);
        setScanError(null);

        try {
            const res = await fetch("/api/scanner/validate", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ tokenString: payload, gateName, staffPin: session.pin, staffName: session.staffName }),
            });
            const data = await res.json();
            if (!res.ok || !data.success) {
                setScanError(data.error || "Validation failed.");
                triggerBeep("error");
                return;
            }

            if (data.result) {
                const result: GateScanResult = data.result;
                setScanResult(result);
                setScanHistory((prev) => [result, ...prev.slice(0, 9)]);
                if (result.status === "VALID") {
                    triggerBeep("success");
                    setStats((prev) => ({ ...prev, total: prev.total + 1, successful: prev.successful + 1 }));
                } else {
                    triggerBeep("error");
                    setStats((prev) => ({
                        ...prev,
                        total: prev.total + 1,
                        duplicates: result.status === "ALREADY_SCANNED" ? prev.duplicates + 1 : prev.duplicates,
                    }));
                }
            }
        } catch {
            setScanError("Network error while validating ticket.");
        } finally {
            isValidatingRef.current = false;
            setIsScanning(false);
            setInputToken("");
        }
    }, [gateName, inputToken, session, triggerBeep]);

    const startCamera = async () => {
        setCameraError(null);
        if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
            setCameraError("Camera access is not supported in this browser (HTTPS or localhost required).");
            return;
        }

        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } },
                audio: false,
            });

            const videoTrack = stream.getVideoTracks()[0];
            if (videoTrack && typeof videoTrack.applyConstraints === "function") {
                videoTrack.applyConstraints({ advanced: [{ focusMode: "continuous" } as MediaTrackConstraintSet] }).catch(() => { });
            }

            streamRef.current = stream;
            setCameraActive(true);

            requestAnimationFrame(() => {
                if (videoRef.current) {
                    videoRef.current.srcObject = stream;
                    videoRef.current.play().catch(() => { });
                }
            });

            const BarcodeDetectorCtor = (window as unknown as {
                BarcodeDetector?: new (opts: { formats: string[] }) => { detect: (source: HTMLVideoElement | HTMLCanvasElement) => Promise<{ rawValue: string }[]> };
            }).BarcodeDetector;
            const nativeDetector = BarcodeDetectorCtor ? new BarcodeDetectorCtor({ formats: ["qr_code"] }) : null;

            scanLoopRef.current = window.setInterval(async () => {
                const video = videoRef.current;
                const canvas = canvasRef.current;
                if (!video || !canvas || video.readyState !== video.HAVE_ENOUGH_DATA) return;

                let foundText: string | null = null;

                if (nativeDetector) {
                    try {
                        const codes = await nativeDetector.detect(video);
                        if (codes[0]?.rawValue) foundText = codes[0].rawValue;
                    } catch { }
                }

                if (!foundText) {
                    canvas.width = video.videoWidth;
                    canvas.height = video.videoHeight;
                    const ctx = canvas.getContext("2d", { willReadFrequently: true });
                    if (ctx) {
                        ctx.setTransform(1, 0, 0, 1, 0, 0);
                        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
                        let imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
                        let decoded = jsQR(imageData.data, imageData.width, imageData.height, { inversionAttempts: "attemptBoth" });

                        if (!decoded?.data) {
                            ctx.setTransform(-1, 0, 0, 1, canvas.width, 0);
                            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
                            if (nativeDetector) {
                                try {
                                    const flippedCodes = await nativeDetector.detect(canvas);
                                    if (flippedCodes[0]?.rawValue) foundText = flippedCodes[0].rawValue;
                                } catch { }
                            }
                            if (!foundText) {
                                imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
                                decoded = jsQR(imageData.data, imageData.width, imageData.height, { inversionAttempts: "attemptBoth" });
                            }
                        }
                        if (!foundText && decoded?.data) foundText = decoded.data;
                    }
                }

                if (foundText) {
                    const now = Date.now();
                    const sameTokenCooldown = foundText === lastScannedRef.current.token && now - lastScannedRef.current.at < 3500;
                    if (!sameTokenCooldown && !isValidatingRef.current) {
                        lastScannedRef.current = { token: foundText, at: now };
                        handleValidate(foundText);
                    }
                }
            }, 200);
        } catch {
            setCameraError("Camera permission denied or HTTPS required. Use 'Snap QR with Phone Camera' below.");
            stopCamera();
        }
    };

    const handlePhotoScan = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (!file) return;

        setCameraError(null);
        setScanError(null);

        try {
            const imageUrl = URL.createObjectURL(file);
            const img = new window.Image();
            await new Promise<void>((resolve, reject) => {
                img.onload = () => resolve();
                img.onerror = () => reject(new Error("Could not load captured image."));
                img.src = imageUrl;
            });

            const canvas = canvasRef.current || document.createElement("canvas");
            const scale = Math.min(1, 1200 / Math.max(img.width, img.height));
            canvas.width = Math.round(img.width * scale);
            canvas.height = Math.round(img.height * scale);

            const ctx = canvas.getContext("2d", { willReadFrequently: true });
            URL.revokeObjectURL(imageUrl);
            if (!ctx) return setScanError("Canvas processing unavailable.");

            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

            let foundText: string | null = null;
            const BarcodeDetectorCtor = (window as unknown as {
                BarcodeDetector?: new (opts: { formats: string[] }) => { detect: (source: HTMLCanvasElement) => Promise<{ rawValue: string }[]> };
            }).BarcodeDetector;

            if (BarcodeDetectorCtor) {
                try {
                    const detector = new BarcodeDetectorCtor({ formats: ["qr_code"] });
                    const codes = await detector.detect(canvas);
                    if (codes[0]?.rawValue) foundText = codes[0].rawValue;
                } catch { }
            }

            if (!foundText) {
                const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
                const decoded = jsQR(imageData.data, imageData.width, imageData.height, { inversionAttempts: "attemptBoth" });
                if (decoded?.data) foundText = decoded.data;
            }

            if (!foundText) {
                setScanError("No QR code detected in photo. Hold steady and capture the QR clearly.");
                triggerBeep("error");
                return;
            }

            await handleValidate(foundText);
        } catch {
            setScanError("Failed to read QR code from photo. Please try again.");
        }
    };

    if (isCheckingAuth) {
        return (
            <div className="min-h-[60vh] flex items-center justify-center">
                <div className="h-8 w-8 rounded-full border-2 border-emerald-500 border-t-transparent animate-spin" />
            </div>
        );
    }

    if (!session) {
        return (
            <div className="min-h-[80vh] flex items-center justify-center px-4 sm:px-6 py-16">
                <div className="w-full max-w-md p-8 rounded-3xl glass-panel border border-emerald-500/30 shadow-2xl space-y-6 text-center relative overflow-hidden">
                    <div className="h-16 w-16 rounded-2xl bg-emerald-950/80 border border-emerald-800 flex items-center justify-center mx-auto text-emerald-400 shadow-xl">
                        <QrCode className="h-8 w-8" />
                    </div>
                    <div className="space-y-2">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-950/80 border border-emerald-800 text-[11px] font-mono font-bold text-emerald-300">
                            <ShieldCheck className="h-3.5 w-3.5" />
                            <span>Gate Staff Device Authorization</span>
                        </span>
                        <h1 className="text-2xl font-black text-white tracking-tight">Unlock Gate Scanner</h1>
                        <p className="text-xs text-slate-400 leading-relaxed">
                            Enter the 6-digit event Staff PIN generated in your Organizer Attendee Roster, or sign in with an Organizer account.
                        </p>
                    </div>
                    <form onSubmit={handlePinUnlock} className="space-y-4 text-left">
                        <div>
                            <label className="text-xs font-semibold text-slate-300 block mb-1.5">6-Digit Event Staff PIN</label>
                            <div className="relative">
                                <input
                                    type="text"
                                    required
                                    autoFocus
                                    value={pinInput}
                                    onChange={(e) => setPinInput(e.target.value)}
                                    placeholder="e.g. 894-210"
                                    className="w-full pl-10 pr-4 py-3 bg-slate-900 rounded-xl border border-slate-800 text-sm font-mono tracking-widest text-white focus:outline-none focus:border-emerald-500"
                                />
                                <Key className="h-4 w-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                            </div>
                        </div>
                        {authError && (
                            <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-800 text-xs text-rose-300 flex items-center gap-2">
                                <AlertCircle className="h-4 w-4 shrink-0" /><span>{authError}</span>
                            </div>
                        )}
                        <button
                            type="submit"
                            disabled={isAuthorizing || !pinInput.trim()}
                            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-500 text-white font-bold text-xs flex items-center justify-center gap-2"
                        >
                            <span>{isAuthorizing ? "Verifying PIN..." : "Authorize Scanner Unit"}</span><ArrowRight className="h-4 w-4" />
                        </button>
                    </form>
                </div>
            </div>
        );
    }

    return (
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <div className="flex items-center gap-2 text-emerald-400 text-xs font-mono font-semibold uppercase tracking-wider">
                        <QrCode className="h-4 w-4" /><span>Authorized • {session.eventTitle}</span>
                    </div>
                    <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight mt-1">Access Control Console</h1>
                    <p className="text-xs text-slate-400 mt-0.5">Operator: <strong className="text-slate-200">{session.staffName}</strong> • {session.venueName}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        onClick={() => setSoundEnabled(!soundEnabled)}
                        className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 text-xs flex items-center gap-1.5"
                    >
                        {soundEnabled ? <Volume2 className="h-4 w-4 text-emerald-400" /> : <VolumeX className="h-4 w-4 text-slate-500" />}
                        <span>Sound {soundEnabled ? "ON" : "OFF"}</span>
                    </button>

                    <select
                        value={gateName}
                        onChange={(e) => setGateName(e.target.value)}
                        className="px-3 py-2 bg-slate-900 rounded-xl border border-slate-800 text-xs text-slate-200"
                    >
                        <option value="Main Entrance - Gate A">Main Entrance - Gate A</option>
                        <option value="VIP Fast-Track - Gate B">VIP Fast-Track - Gate B</option>
                        <option value="East Concourse - Gate C">East Concourse - Gate C</option>
                    </select>

                    <button
                        type="button"
                        onClick={() => { stopCamera(); setSession(null); setScanResult(null); setScanHistory([]); setStats({ total: 0, successful: 0, duplicates: 0 }); }}
                        className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-rose-400 text-xs font-semibold flex items-center gap-1.5"
                    >
                        <Lock className="h-3.5 w-3.5" /><span>Lock</span>
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
                <div className="p-4 rounded-2xl glass-panel border border-slate-800 text-center">
                    <span className="text-[10px] text-slate-400 uppercase tracking-wider">Total Scans</span>
                    <span className="text-2xl font-black text-white block">{stats.total}</span>
                </div>
                <div className="p-4 rounded-2xl glass-panel border border-emerald-500/20 text-center">
                    <span className="text-[10px] text-emerald-400 uppercase tracking-wider">Admitted</span>
                    <span className="text-2xl font-black text-emerald-400 block">{stats.successful}</span>
                </div>
                <div className="p-4 rounded-2xl glass-panel border border-rose-500/20 text-center">
                    <span className="text-[10px] text-rose-400 uppercase tracking-wider">Duplicates/Alerts</span>
                    <span className="text-2xl font-black text-rose-400 block">{stats.duplicates}</span>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                <div className="md:col-span-7 space-y-4">
                    <div className="p-6 rounded-3xl glass-panel border border-purple-500/30 space-y-5 relative overflow-hidden">
                        <div className="relative h-72 bg-slate-950 rounded-2xl border-2 border-dashed border-purple-500/40 flex flex-col items-center justify-center text-center overflow-hidden">
                            {cameraActive ? (
                                <>
                                    <video ref={videoRef} autoPlay playsInline muted className="absolute inset-0 w-full h-full object-cover" />
                                    <div className="absolute top-4 left-4 w-7 h-7 border-t-2 border-l-2 border-emerald-400 z-10" />
                                    <div className="absolute top-4 right-4 w-7 h-7 border-t-2 border-r-2 border-emerald-400 z-10" />
                                    <div className="absolute bottom-4 left-4 w-7 h-7 border-b-2 border-l-2 border-emerald-400 z-10" />
                                    <div className="absolute bottom-4 right-4 w-7 h-7 border-b-2 border-r-2 border-emerald-400 z-10" />
                                    <div className="absolute inset-x-4 h-0.5 bg-gradient-to-r from-transparent via-emerald-400 to-transparent animate-pulse z-10" />
                                    <span className="absolute bottom-3 px-3 py-1 rounded-full bg-slate-950/80 border border-emerald-500/40 text-[10px] font-mono text-emerald-300 z-10">
                                        LIVE QR SCANNER ACTIVE
                                    </span>
                                </>
                            ) : (
                                <div className="p-6 space-y-3">
                                    <Camera className="h-10 w-10 text-purple-400/80 mx-auto" />
                                    <span className="text-sm font-bold text-white block">Camera Scanner Standby</span>
                                    <span className="text-xs text-slate-400">Enable camera or snap a photo to verify passes</span>
                                </div>
                            )}
                            <canvas ref={canvasRef} className="hidden" />
                        </div>

                        <div className="flex flex-wrap items-center justify-center gap-2.5">
                            {cameraActive ? (
                                <button type="button" onClick={stopCamera} className="px-5 py-2.5 rounded-xl bg-rose-950/80 border border-rose-700/60 text-rose-200 font-bold text-xs flex items-center gap-2">
                                    <CameraOff className="h-4 w-4" /><span>Stop Camera</span>
                                </button>
                            ) : (
                                <button type="button" onClick={startCamera} className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-bold text-xs flex items-center gap-2">
                                    <Camera className="h-4 w-4" /><span>Start Live Camera Scanner</span>
                                </button>
                            )}

                            <input ref={fileInputRef} type="file" accept="image/*" capture="environment" onChange={handlePhotoScan} className="hidden" />
                            <button
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                disabled={isScanning}
                                className="px-4 py-2.5 rounded-xl bg-emerald-950/80 border border-emerald-600/50 text-emerald-200 font-bold text-xs flex items-center gap-2"
                            >
                                <QrCode className="h-4 w-4 text-emerald-400" /><span>Snap QR with Phone Camera</span>
                            </button>
                        </div>

                        {cameraError && <div className="p-3 rounded-xl bg-amber-950/50 border border-amber-700/50 text-xs text-amber-200 flex items-center gap-2"><AlertCircle className="h-4 w-4 shrink-0" /><span>{cameraError}</span></div>}
                        {scanError && <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-800 text-xs text-rose-300 flex items-center gap-2"><AlertCircle className="h-4 w-4 shrink-0" /><span>{scanError}</span></div>}

                        <div className="space-y-2.5 pt-2 border-t border-slate-800">
                            <span className="text-xs font-semibold text-slate-300 block">Manual Code / Ticket Lookup</span>
                            <div className="flex gap-2">
                                <input
                                    type="text"
                                    value={inputToken}
                                    onChange={(e) => setInputToken(e.target.value)}
                                    onKeyDown={(e) => e.key === "Enter" && handleValidate()}
                                    placeholder="Paste TIX token or ticket # (e.g. TIX-2026-A1B2C3)..."
                                    className="flex-1 px-3.5 py-2.5 bg-slate-900 rounded-xl border border-slate-800 text-xs text-white font-mono focus:outline-none focus:border-purple-500"
                                />
                                <button type="button" onClick={() => handleValidate()} disabled={isScanning || !inputToken.trim()} className="px-5 py-2.5 rounded-xl bg-purple-600 text-white font-bold text-xs disabled:opacity-50">
                                    {isScanning ? "..." : "Verify"}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="md:col-span-5 space-y-4">
                    {scanResult ? (
                        <div
                            className={`p-6 rounded-3xl border text-center space-y-4 shadow-2xl ${scanResult.status === "VALID"
                                    ? "bg-emerald-950/60 border-emerald-500"
                                    : scanResult.status === "ALREADY_SCANNED"
                                        ? "bg-rose-950/70 border-rose-500"
                                        : "bg-amber-950/60 border-amber-500"
                                }`}
                        >
                            <div className={`h-16 w-16 rounded-full flex items-center justify-center mx-auto ${scanResult.status === "VALID" ? "bg-emerald-500 text-slate-950 animate-bounce" : scanResult.status === "ALREADY_SCANNED" ? "bg-rose-500 text-white animate-pulse" : "bg-amber-500 text-slate-950"
                                }`}>
                                {scanResult.status === "VALID" ? <CheckCircle2 className="h-10 w-10" /> : scanResult.status === "ALREADY_SCANNED" ? <XCircle className="h-10 w-10" /> : <AlertTriangle className="h-10 w-10" />}
                            </div>

                            <div>
                                <span className={`text-xs font-mono font-black uppercase tracking-widest block ${scanResult.status === "VALID" ? "text-emerald-300" : scanResult.status === "ALREADY_SCANNED" ? "text-rose-300" : "text-amber-300"
                                    }`}>{scanResult.status.replace("_", " ")}</span>
                                <h3 className="text-xl font-black text-white">{scanResult.message}</h3>
                            </div>

                            {scanResult.ticket && (
                                <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 text-left space-y-2 text-xs">
                                    <div className="flex justify-between"><span className="text-slate-400">Attendee</span><span className="font-bold text-white">{scanResult.ticket.attendeeName}</span></div>
                                    <div className="flex justify-between"><span className="text-slate-400">Tier</span><span className="font-semibold text-purple-300">{scanResult.ticket.tierName}</span></div>
                                    <div className="flex justify-between"><span className="text-slate-400">Ticket #</span><span className="font-mono text-slate-400">{scanResult.ticket.ticketNumber}</span></div>
                                </div>
                            )}

                            {scanResult.previousScan && (
                                <div className="p-3 rounded-xl bg-rose-900/40 border border-rose-700/50 text-left text-[11px] text-rose-300">
                                    <span className="font-bold block">Previous Scan Recorded:</span>
                                    <span>Gate: {scanResult.previousScan.gateName}</span>
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="p-8 rounded-3xl glass-panel border border-slate-800 text-center space-y-3 text-slate-400 text-xs">
                            <QrCode className="h-10 w-10 text-slate-600 mx-auto" />
                            <h4 className="font-bold text-white text-sm">Ready to Scan</h4>
                            <p>Start live camera or enter ticket number to verify entry against PostgreSQL.</p>
                        </div>
                    )}

                    {scanHistory.length > 0 && (
                        <div className="p-4 rounded-2xl glass-panel border border-slate-800 space-y-2">
                            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Recent Scans</span>
                            <div className="space-y-1.5 max-h-48 overflow-y-auto">
                                {scanHistory.map((h, i) => (
                                    <div key={i} className="flex justify-between items-center text-[11px] p-2 rounded-lg bg-slate-900/60 border border-slate-800">
                                        <span className="text-white truncate max-w-[150px]">{h.ticket?.attendeeName || "Unknown"}</span>
                                        <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold font-mono ${h.status === "VALID" ? "bg-emerald-950 text-emerald-400" : "bg-rose-950 text-rose-400"}`}>
                                            {h.status}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
export default GateScanner;
