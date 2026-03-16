"use client";
import React, { useState, useEffect } from 'react';
import Navbar from '@/components/Navbar';
import { Layers, ZoomIn, Box, Rotate3D, Activity, EyeOff, Image as ImageIcon } from 'lucide-react';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { db, auth } from '@/lib/firebase';
import { onAuthStateChanged } from 'firebase/auth';

export default function Viewer3DPage() {
    const [layer, setLayer] = useState(5);
    const [rotationX, setRotationX] = useState(0);
    const [rotationY, setRotationY] = useState(0);

    // Firebase Data
    const [user, setUser] = useState<any>(null);
    const [records, setRecords] = useState<any[]>([]);
    const [selectedRecord, setSelectedRecord] = useState<any>(null);

    const totalSlices = 10;

    // Auth & Data Fetching
    useEffect(() => {
        const unsubscribeAuth = onAuthStateChanged(auth, (currentUser) => {
            setUser(currentUser);
            if (currentUser) {
                const q = query(
                    collection(db, "medical_records"),
                    where("patientId", "==", currentUser.uid)
                );
                const unsubRecords = onSnapshot(q, (snapshot) => {
                    const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
                    // Only keep records that have an actual image URL
                    const visualRecords = docs.filter((r: any) => r.fileUrl || r.file_url)
                        .sort((a: any, b: any) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime());
                    setRecords(visualRecords);
                    if (visualRecords.length > 0 && !selectedRecord) {
                        setSelectedRecord(visualRecords[0]);
                    }
                });
                return () => unsubRecords();
            }
        });
        return () => unsubscribeAuth();
    }, [selectedRecord]);

    // Allow continuous rotation by click & drag
    const handleMouseMove = (e: React.MouseEvent) => {
        if (e.buttons === 1) {
            setRotationY(prev => prev + e.movementX * 0.5);
            setRotationX(prev => Math.max(-180, Math.min(180, prev + e.movementY * 0.5)));
        }
    };

    const imageUrl = selectedRecord?.fileUrl || selectedRecord?.file_url;

    return (
        <div className="min-h-screen bg-[#020617] text-white flex flex-col font-sans overflow-hidden">
            <Navbar />

            <main className="flex-1 w-full max-w-7xl mx-auto p-4 flex flex-col md:flex-row gap-6">
                {/* Left Panel: Controls */}
                <div className="w-full md:w-80 flex flex-col gap-4">
                    <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
                        <div className="flex items-center gap-3 mb-6">
                            <div className="bg-blue-500/20 p-3 rounded-xl">
                                <Box className="text-blue-400" size={24} />
                            </div>
                            <div>
                                <h1 className="text-xl font-bold">Volumetric View</h1>
                                <p className="text-xs text-gray-400">Interactive 3D Scan Slices</p>
                            </div>
                        </div>

                        {/* File Selector */}
                        <div className="mb-6">
                            <label className="text-sm font-semibold text-gray-400 uppercase tracking-widest text-[10px] mb-2 block">
                                Select Patient Scan
                            </label>
                            {records.length === 0 ? (
                                <div className="bg-white/5 p-3 rounded-lg text-sm text-gray-400 text-center border border-white/10">
                                    No scans uploaded yet.
                                </div>
                            ) : (
                                <select
                                    className="w-full bg-black/50 border border-white/10 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-blue-500"
                                    value={selectedRecord?.id || ''}
                                    onChange={(e) => {
                                        const rec = records.find(r => r.id === e.target.value);
                                        if (rec) setSelectedRecord(rec);
                                    }}
                                >
                                    {records.map(r => (
                                        <option key={r.id} value={r.id}>
                                            {r.type || 'X-Ray'} - {new Date(r.uploadedAt).toLocaleDateString()}
                                        </option>
                                    ))}
                                </select>
                            )}
                        </div>

                        {/* Slice Controller */}
                        <div className="mb-8">
                            <div className="flex justify-between items-center mb-2">
                                <label className="text-sm font-semibold flex items-center gap-2">
                                    <Layers size={16} className="text-gray-400" />
                                    Active Slice depth
                                </label>
                                <span className="bg-blue-600 px-2 py-0.5 rounded text-xs font-bold">{layer}/{totalSlices}</span>
                            </div>
                            <input
                                type="range"
                                min="1"
                                max={totalSlices}
                                value={layer}
                                onChange={(e) => setLayer(parseInt(e.target.value))}
                                className="w-full accent-blue-500 h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer"
                            />
                        </div>

                        {/* Presets */}
                        <div className="space-y-3">
                            <label className="text-sm font-semibold text-gray-400 uppercase tracking-widest text-[10px]">View Angles</label>
                            <button onClick={() => { setRotationX(0); setRotationY(0); }} className="w-full bg-white/5 hover:bg-white/10 border border-white/10 p-3 rounded-xl flex items-center gap-3 transition">
                                <EyeOff size={16} className="text-gray-400" />
                                <span className="text-sm font-medium">Frontal Plane (2D)</span>
                            </button>
                            <button onClick={() => { setRotationX(60); setRotationY(45); }} className="w-full bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/30 text-blue-400 p-3 rounded-xl flex items-center gap-3 transition">
                                <Rotate3D size={16} />
                                <span className="text-sm font-bold">Isometric 3D</span>
                            </button>
                            <button onClick={() => { setRotationX(90); setRotationY(0); }} className="w-full bg-white/5 hover:bg-white/10 border border-white/10 p-3 rounded-xl flex items-center gap-3 transition">
                                <ZoomIn size={16} className="text-gray-400" />
                                <span className="text-sm font-medium">Top-Down Profile</span>
                            </button>
                        </div>
                    </div>

                    <div className="bg-gradient-to-br from-indigo-900/30 to-purple-900/10 border border-indigo-500/20 rounded-2xl p-6 flex-1">
                        <Activity className="text-indigo-400 mb-3" size={20} />
                        <h3 className="font-bold text-sm text-indigo-100 mb-2">Real-Time Metadata</h3>
                        <div className="space-y-2 text-xs text-gray-400">
                            <p className="flex justify-between"><span>Type:</span> <span className="text-white font-mono">{selectedRecord?.type || 'Unknown'}</span></p>
                            <p className="flex justify-between"><span>Date:</span> <span className="text-white font-mono">{selectedRecord ? new Date(selectedRecord.uploadedAt).toLocaleDateString() : 'N/A'}</span></p>
                            <p className="flex justify-between"><span>Confidence:</span> <span className="text-white font-mono">{selectedRecord?.aiConfidence ? `${selectedRecord.aiConfidence}%` : 'N/A'}</span></p>
                            <p className="flex flex-col mt-2 pt-2 border-t border-white/10">
                                <span>AI Analysis:</span>
                                <span className={`font-mono font-bold mt-1 ${selectedRecord?.aiPrediction && selectedRecord.aiPrediction !== 'NORMAL' ? 'text-red-400' : 'text-emerald-400'}`}>
                                    {selectedRecord?.aiPrediction || 'No Anomalies'}
                                </span>
                            </p>
                        </div>
                    </div>
                </div>

                {/* Right Panel: 3D Workspace */}
                <div
                    className="flex-1 bg-black/60 border border-white/10 rounded-3xl relative overflow-hidden cursor-move shadow-2xl shadow-blue-900/20 flex flex-col items-center justify-center min-h-[500px]"
                    onMouseMove={handleMouseMove}
                >
                    <div className="absolute top-4 left-4 text-[10px] text-gray-500 font-mono uppercase tracking-widest z-50">
                        Interactive WebGL Viewer <br /> Click & Drag to Rotate
                    </div>

                    {!imageUrl ? (
                        <div className="text-gray-500 flex flex-col items-center">
                            <ImageIcon size={48} className="mb-4 opacity-30" />
                            <p>No image available to render 3D volume.</p>
                        </div>
                    ) : (
                        <div className="absolute inset-0 m-auto w-72 h-72" style={{ perspective: '1000px' }}>
                            <div
                                className="w-full h-full relative transition-transform duration-100"
                                style={{
                                    transformStyle: 'preserve-3d',
                                    transform: `rotateX(${rotationX}deg) rotateY(${rotationY}deg)`
                                }}
                            >
                                {/* Render the actual patient scan duplicated across Z-slices for volumetric effect */}
                                {Array.from({ length: totalSlices }).map((_, i) => {
                                    const currentLayer = i + 1;
                                    const isActive = currentLayer === layer;
                                    // z-translation based on slice index
                                    const zPos = (i - totalSlices / 2) * 20;

                                    return (
                                        <div
                                            key={i}
                                            className="absolute inset-0 border rounded-xl overflow-hidden shadow-[0_0_20px_rgba(0,0,0,0.8)] transition-all duration-300 pointer-events-none"
                                            style={{
                                                transform: `translateZ(${zPos}px)`,
                                                borderColor: isActive ? '#3b82f6' : 'rgba(255,255,255,0.05)',
                                                opacity: isActive ? 1 : 0.15,
                                                zIndex: isActive ? 50 : 10,
                                                backgroundImage: `url(${imageUrl})`,
                                                backgroundSize: 'cover',
                                                backgroundPosition: 'center',
                                                // Create a slight parallax filter effect by making non-active layers darker/blurry
                                                filter: isActive ? 'brightness(1.2) contrast(1.1)' : 'brightness(0.5) blur(1px)'
                                            }}
                                        >
                                            {/* X/Y Crosshairs for active layer focus */}
                                            {isActive && (
                                                <>
                                                    <div className="absolute inset-x-0 top-1/2 h-px bg-blue-500/50" />
                                                    <div className="absolute inset-y-0 left-1/2 w-px bg-blue-500/50" />
                                                </>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
}

