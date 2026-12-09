"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { PlusCircle, Trash2, Sparkles, ArrowRight, ArrowLeft, AlertCircle } from "lucide-react";
import { formatCurrency } from "@/lib/utils";

interface NewTier { name: string; price: number; totalCapacity: number; description: string; perks: string; }

export function EventWizardForm() {
    const router = useRouter();
    const [step, setStep] = useState<1 | 2 | 3>(1);
    const [title, setTitle] = useState("");
    const [category, setCategory] = useState("Music & Concerts");
    const [description, setDescription] = useState("");
    const [venueName, setVenueName] = useState("");
    const [venueAddress, setVenueAddress] = useState("");
    const [city, setCity] = useState("Los Angeles");
    const [stateCode, setStateCode] = useState("CA");
    const [startDateTime, setStartDateTime] = useState("2026-12-15T18:00");
    const [endDateTime, setEndDateTime] = useState("2026-12-15T23:00");
    const [bannerUrl, setBannerUrl] = useState("https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1200&q=80");
    const [tiers, setTiers] = useState<NewTier[]>([
        { name: "General Admission", price: 79, totalCapacity: 500, description: "Full event access", perks: "Standard Entry, Digital Badge" },
        { name: "VIP Experience", price: 199, totalCapacity: 80, description: "VIP lounge + Fast Track", perks: "Fast Track, VIP Lounge, 1 Drink" },
    ]);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleAddTier = () => setTiers([...tiers, { name: "", price: 50, totalCapacity: 100, description: "", perks: "" }]);
    const handleRemoveTier = (index: number) => setTiers(tiers.filter((_, i) => i !== index));
    const handleTierChange = (index: number, field: keyof NewTier, value: string | number) => {
        const updated = [...tiers];
        updated[index] = { ...updated[index], [field]: value };
        setTiers(updated);
    };

    const goToStep2 = () => {
        setError(null);
        if (title.trim().length < 3) return setError("Event title must be at least 3 characters.");
        if (venueName.trim().length < 2 || venueAddress.trim().length < 2 || city.trim().length < 2) return setError("Venue name, address, and city are required.");
        if (description.trim().length < 10) return setError("Description must be at least 10 characters.");
        if (!startDateTime) return setError("Start date & time is required.");
        setStep(2);
    };

    const goToStep3 = () => {
        setError(null);
        if (tiers.length === 0) return setError("Configure at least one ticket tier.");
        for (let i = 0; i < tiers.length; i++) {
            if (!tiers[i].name.trim()) return setError(`Tier #${i + 1} requires a name.`);
            if (tiers[i].price < 0 || tiers[i].totalCapacity < 1) return setError(`Tier #${i + 1} has invalid price or capacity.`);
        }
        setStep(3);
    };

    const handlePublish = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);
        setError(null);

        try {
            const res = await fetch("/api/organizer/events", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    title: title.trim(), category, description: description.trim(),
                    venueName: venueName.trim(), venueAddress: venueAddress.trim(), city: city.trim(),
                    state: stateCode.trim() || undefined,
                    startDateTime: new Date(startDateTime).toISOString(),
                    endDateTime: endDateTime ? new Date(endDateTime).toISOString() : undefined,
                    bannerUrl: bannerUrl.trim(),
                    tiers: tiers.map((t) => ({ name: t.name.trim(), price: Number(t.price), totalCapacity: Number(t.totalCapacity), description: t.description.trim() || undefined, perks: t.perks.trim() || undefined })),
                }),
            });
            const data = await res.json();
            if (!res.ok || !data.success) {
                setError(data.error || "Failed to publish event.");
                setIsSubmitting(false);
                return;
            }
            router.push("/organizer/dashboard");
            router.refresh();
        } catch {
            setError("Network error while publishing event.");
            setIsSubmitting(false);
        }
    };

    return (
        <div className="max-w-4xl mx-auto p-6 sm:p-8 rounded-3xl glass-panel border border-purple-500/30 shadow-2xl space-y-8">
            <div className="grid grid-cols-3 gap-2 sm:gap-4 border-b border-slate-800 pb-6">
                {[{ n: 1, label: "Event Details" }, { n: 2, label: "Ticket Tiers" }, { n: 3, label: "Review & Publish" }].map((s) => (
                    <div key={s.n} className={`p-3 rounded-2xl border text-center ${step >= s.n ? "bg-purple-950/40 border-purple-500 text-white" : "border-slate-800 text-slate-500"}`}>
                        <span className="text-xs font-mono font-bold block">0{s.n}</span>
                        <span className="text-xs sm:text-sm font-semibold">{s.label}</span>
                    </div>
                ))}
            </div>

            {error && (
                <div className="p-3.5 rounded-xl bg-rose-950/60 border border-rose-800 text-xs text-rose-300 flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 shrink-0" /><span>{error}</span>
                </div>
            )}

            {step === 1 && (
                <div className="space-y-5">
                    <h3 className="text-lg font-bold text-white">Event Basic Information</h3>
                    <div>
                        <label className="text-xs font-semibold text-slate-300 block mb-1">Event Title *</label>
                        <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., Cyberpunk Nights 2026 Live" className="w-full px-4 py-3 bg-slate-900 rounded-xl border border-slate-800 text-sm text-white focus:outline-none focus:border-purple-500" />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div>
                            <label className="text-xs font-semibold text-slate-300 block mb-1">Category</label>
                            <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full px-4 py-3 bg-slate-900 rounded-xl border border-slate-800 text-sm text-white">
                                <option value="Music & Concerts">Music &amp; Concerts</option>
                                <option value="Technology & AI">Technology &amp; AI</option>
                                <option value="Sports & Fitness">Sports &amp; Fitness</option>
                                <option value="Arts & Theatre">Arts &amp; Theatre</option>
                                <option value="Nightlife & Parties">Nightlife &amp; Parties</option>
                            </select>
                        </div>
                        <div>
                            <label className="text-xs font-semibold text-slate-300 block mb-1">Start Date &amp; Time *</label>
                            <input type="datetime-local" value={startDateTime} onChange={(e) => setStartDateTime(e.target.value)} className="w-full px-4 py-3 bg-slate-900 rounded-xl border border-slate-800 text-sm text-white" />
                        </div>
                        <div>
                            <label className="text-xs font-semibold text-slate-300 block mb-1">End Date &amp; Time</label>
                            <input type="datetime-local" value={endDateTime} onChange={(e) => setEndDateTime(e.target.value)} className="w-full px-4 py-3 bg-slate-900 rounded-xl border border-slate-800 text-sm text-white" />
                        </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                        <div><label className="text-xs font-semibold text-slate-300 block mb-1">Venue Name *</label><input type="text" value={venueName} onChange={(e) => setVenueName(e.target.value)} placeholder="Grand Arena" className="w-full px-4 py-3 bg-slate-900 rounded-xl border border-slate-800 text-sm text-white" /></div>
                        <div><label className="text-xs font-semibold text-slate-300 block mb-1">Address *</label><input type="text" value={venueAddress} onChange={(e) => setVenueAddress(e.target.value)} placeholder="100 Main St" className="w-full px-4 py-3 bg-slate-900 rounded-xl border border-slate-800 text-sm text-white" /></div>
                        <div><label className="text-xs font-semibold text-slate-300 block mb-1">City *</label><input type="text" value={city} onChange={(e) => setCity(e.target.value)} placeholder="Los Angeles" className="w-full px-4 py-3 bg-slate-900 rounded-xl border border-slate-800 text-sm text-white" /></div>
                        <div><label className="text-xs font-semibold text-slate-300 block mb-1">State</label><input type="text" value={stateCode} onChange={(e) => setStateCode(e.target.value)} placeholder="CA" className="w-full px-4 py-3 bg-slate-900 rounded-xl border border-slate-800 text-sm text-white" /></div>
                    </div>
                    <div>
                        <label className="text-xs font-semibold text-slate-300 block mb-1">Event Description *</label>
                        <textarea rows={4} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Describe your event..." className="w-full px-4 py-3 bg-slate-900 rounded-xl border border-slate-800 text-sm text-white" />
                    </div>
                    <div>
                        <label className="text-xs font-semibold text-slate-300 block mb-1">Banner Image URL *</label>
                        <input type="url" value={bannerUrl} onChange={(e) => setBannerUrl(e.target.value)} className="w-full px-4 py-3 bg-slate-900 rounded-xl border border-slate-800 text-xs text-white font-mono" />
                    </div>
                    <div className="flex justify-end pt-4">
                        <button type="button" onClick={goToStep2} className="px-6 py-3 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs flex items-center gap-2">
                            <span>Next: Ticket Tiers</span><ArrowRight className="h-4 w-4" />
                        </button>
                    </div>
                </div>
            )}

            {step === 2 && (
                <div className="space-y-6">
                    <div className="flex items-center justify-between">
                        <h3 className="text-lg font-bold text-white">Configure Ticket Tiers</h3>
                        <button type="button" onClick={handleAddTier} className="px-3.5 py-1.5 rounded-lg bg-purple-950 border border-purple-500/40 text-purple-300 text-xs font-semibold flex items-center gap-1.5">
                            <PlusCircle className="h-4 w-4" /><span>Add Tier</span>
                        </button>
                    </div>
                    <div className="space-y-4">
                        {tiers.map((tier, idx) => (
                            <div key={idx} className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-4">
                                <div className="flex items-center justify-between">
                                    <span className="text-xs font-mono font-bold text-purple-400">Tier #{idx + 1}</span>
                                    {tiers.length > 1 && <button type="button" onClick={() => handleRemoveTier(idx)} className="text-slate-500 hover:text-rose-400"><Trash2 className="h-4 w-4" /></button>}
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                    <div><label className="text-xs text-slate-400 block mb-1">Tier Name *</label><input type="text" value={tier.name} onChange={(e) => handleTierChange(idx, "name", e.target.value)} className="w-full px-3 py-2 bg-slate-950 rounded-lg border border-slate-800 text-xs text-white" /></div>
                                    <div><label className="text-xs text-slate-400 block mb-1">Price ($ USD) *</label><input type="number" step="0.01" min="0" value={tier.price} onChange={(e) => handleTierChange(idx, "price", parseFloat(e.target.value) || 0)} className="w-full px-3 py-2 bg-slate-950 rounded-lg border border-slate-800 text-xs text-white font-mono" /></div>
                                    <div><label className="text-xs text-slate-400 block mb-1">Capacity *</label><input type="number" min="1" value={tier.totalCapacity} onChange={(e) => handleTierChange(idx, "totalCapacity", parseInt(e.target.value, 10) || 1)} className="w-full px-3 py-2 bg-slate-950 rounded-lg border border-slate-800 text-xs text-white font-mono" /></div>
                                </div>
                                <div><label className="text-xs text-slate-400 block mb-1">Description / Perks</label><input type="text" value={tier.perks} onChange={(e) => handleTierChange(idx, "perks", e.target.value)} className="w-full px-3 py-2 bg-slate-950 rounded-lg border border-slate-800 text-xs text-white" /></div>
                            </div>
                        ))}
                    </div>
                    <div className="flex justify-between pt-4">
                        <button type="button" onClick={() => { setError(null); setStep(1); }} className="px-5 py-2.5 rounded-xl bg-slate-900 text-slate-300 text-xs flex items-center gap-2"><ArrowLeft className="h-4 w-4" /><span>Back</span></button>
                        <button type="button" onClick={goToStep3} className="px-6 py-3 rounded-xl bg-purple-600 text-white font-bold text-xs flex items-center gap-2"><span>Next: Review &amp; Launch</span><ArrowRight className="h-4 w-4" /></button>
                    </div>
                </div>
            )}

            {step === 3 && (
                <form onSubmit={handlePublish} className="space-y-6">
                    <h3 className="text-lg font-bold text-white">Review &amp; Publish Event</h3>
                    <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-4">
                        <div className="flex justify-between items-start">
                            <div>
                                <span className="text-[10px] font-bold text-purple-400 uppercase tracking-widest">{category}</span>
                                <h4 className="text-xl font-bold text-white">{title || "Untitled Event"}</h4>
                                <p className="text-xs text-slate-400">{venueName} • {venueAddress}, {city}</p>
                            </div>
                            <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-950 text-emerald-400 border border-emerald-800">Ready</span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-slate-800">
                            {tiers.map((t, idx) => (
                                <div key={idx} className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex justify-between items-center text-xs">
                                    <div><span className="font-bold text-white">{t.name}</span><span className="text-slate-500 block">Cap: {t.totalCapacity}</span></div>
                                    <span className="font-mono font-bold text-purple-300 text-sm">{formatCurrency(t.price)}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                    <div className="flex justify-between pt-4">
                        <button type="button" onClick={() => { setError(null); setStep(2); }} className="px-5 py-2.5 rounded-xl bg-slate-900 text-slate-300 text-xs flex items-center gap-2"><ArrowLeft className="h-4 w-4" /><span>Back</span></button>
                        <button type="submit" disabled={isSubmitting} className="px-8 py-3.5 rounded-xl bg-gradient-to-r from-purple-600 to-emerald-500 text-white font-black text-sm flex items-center gap-2">
                            <Sparkles className="h-4 w-4" /><span>{isSubmitting ? "Publishing..." : "Publish Live Event"}</span>
                        </button>
                    </div>
                </form>
            )}
        </div>
    );
}
export default EventWizardForm;
