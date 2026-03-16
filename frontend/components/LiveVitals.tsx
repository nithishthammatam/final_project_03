"use client";
import React, { useState, useEffect } from 'react';
import { Activity, Heart, Thermometer, Droplet, Moon, Watch } from 'lucide-react';

export default function LiveVitals() {
    const [vitals, setVitals] = useState({
        heartRate: 72,
        spo2: 98,
        temp: 98.6,
        stress: 45
    });

    const [isConnected, setIsConnected] = useState(false);
    const [isConnecting, setIsConnecting] = useState(false);

    // Simulate live wearable data
    useEffect(() => {
        if (!isConnected) return;

        const interval = setInterval(() => {
            setVitals(prev => ({
                heartRate: prev.heartRate + (Math.random() > 0.5 ? 1 : -1) * Math.floor(Math.random() * 3),
                spo2: Math.min(100, Math.max(95, prev.spo2 + (Math.random() > 0.8 ? (Math.random() > 0.5 ? 1 : -1) : 0))),
                temp: prev.temp + (Math.random() > 0.7 ? (Math.random() > 0.5 ? 0.1 : -0.1) : 0),
                stress: Math.max(10, Math.min(100, prev.stress + (Math.random() > 0.5 ? 2 : -2)))
            }));
        }, 3000); // UI updates every 3 seconds

        return () => clearInterval(interval);
    }, [isConnected]);

    const handleConnect = () => {
        setIsConnecting(true);
        setTimeout(() => {
            setIsConnecting(false);
            setIsConnected(true);
        }, 2000); // 2 second fake connection
    };

    return (
        <div className="bg-black/20 border border-white/10 rounded-2xl p-6 mb-8 relative overflow-hidden">
            {/* Background Glow */}
            <div className="absolute -top-20 -right-20 w-64 h-64 bg-emerald-500/10 rounded-full blur-[100px] pointer-events-none" />
            <div className="absolute -bottom-20 -left-20 w-64 h-64 bg-blue-500/10 rounded-full blur-[100px] pointer-events-none" />

            <div className="flex justify-between items-center mb-6 relative z-10">
                <div>
                    <h3 className="text-xl font-bold flex items-center gap-2 text-white"><Watch className={isConnected ? "text-emerald-400" : "text-gray-400"} /> Wearable Sync</h3>
                    {isConnected ? (
                        <p className="text-xs text-emerald-400 font-bold mt-1 tracking-wider uppercase flex items-center gap-1">
                            <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" /> Live Data Streaming
                        </p>
                    ) : (
                        <p className="text-xs text-gray-400 font-bold mt-1 tracking-wider uppercase">
                            Device Disconnected
                        </p>
                    )}
                </div>
                <div className="text-right">
                    <p className="text-xs text-gray-400 uppercase tracking-widest font-bold">Device</p>
                    <p className="text-sm font-bold text-white">{isConnected ? "Apple Watch Ultra" : "None"}</p>
                </div>
            </div>

            {!isConnected ? (
                <div className="flex flex-col items-center justify-center p-8 bg-white/5 border border-white/10 rounded-xl relative z-10">
                    <Watch size={48} className="text-gray-500 mb-4" />
                    <p className="text-gray-300 font-medium mb-2">Please connect your device</p>
                    <p className="text-xs text-gray-500 mb-6 text-center max-w-sm">Pair your smartwatch or fitness tracker to enable live health monitoring and vitals streaming.</p>
                    <button
                        onClick={handleConnect}
                        disabled={isConnecting}
                        className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg font-bold text-sm transition disabled:opacity-50 flex items-center gap-2"
                    >
                        {isConnecting ? (
                            <><Activity size={16} className="animate-spin" /> Connecting...</>
                        ) : (
                            <><Activity size={16} /> Connect Device</>
                        )}
                    </button>
                </div>
            ) : (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 relative z-10">
                    {/* Heart Rate */}
                    <div className="bg-white/5 border border-white/10 rounded-xl p-4 flex flex-col justify-between">
                        <div className="flex justify-between items-start mb-4">
                            <Heart className="text-pink-500" size={20} fill="currentColor" />
                            <Activity className="text-pink-500 opacity-50" size={16} />
                        </div>
                        <div>
                            <p className="text-xs text-gray-400 uppercase font-bold tracking-wider">Heart Rate</p>
                            <div className="flex items-end gap-1">
                                <h4 className="text-3xl font-black text-white">{vitals.heartRate}</h4>
                                <span className="text-xs text-pink-400 font-bold mb-1">BPM</span>
                            </div>
                        </div>
                    </div>

                    {/* Blood Oxygen */}
                    <div className="bg-white/5 border border-white/10 rounded-xl p-4 flex flex-col justify-between">
                        <div className="flex justify-between items-start mb-4">
                            <Droplet className="text-blue-400" size={20} fill="currentColor" />
                            <Activity className="text-blue-400 opacity-50" size={16} />
                        </div>
                        <div>
                            <p className="text-xs text-gray-400 uppercase font-bold tracking-wider">Blood Oxygen</p>
                            <div className="flex items-end gap-1">
                                <h4 className="text-3xl font-black text-white">{vitals.spo2}</h4>
                                <span className="text-xs text-blue-400 font-bold mb-1">%</span>
                            </div>
                        </div>
                    </div>

                    {/* Body Temperature */}
                    <div className="bg-white/5 border border-white/10 rounded-xl p-4 flex flex-col justify-between">
                        <div className="flex justify-between items-start mb-4">
                            <Thermometer className="text-orange-400" size={20} />
                            <Activity className="text-orange-400 opacity-50" size={16} />
                        </div>
                        <div>
                            <p className="text-xs text-gray-400 uppercase font-bold tracking-wider">Temperature</p>
                            <div className="flex items-end gap-1">
                                <h4 className="text-3xl font-black text-white">{vitals.temp.toFixed(1)}</h4>
                                <span className="text-xs text-orange-400 font-bold mb-1">°F</span>
                            </div>
                        </div>
                    </div>

                    {/* HRV / Stress */}
                    <div className="bg-white/5 border border-white/10 rounded-xl p-4 flex flex-col justify-between">
                        <div className="flex justify-between items-start mb-4">
                            <Moon className="text-purple-400" size={20} fill="currentColor" />
                            <Activity className="text-purple-400 opacity-50" size={16} />
                        </div>
                        <div>
                            <p className="text-xs text-gray-400 uppercase font-bold tracking-wider">Stress Level</p>
                            <div className="flex items-end gap-1">
                                <h4 className="text-3xl font-black text-white">{vitals.stress}</h4>
                                <span className="text-xs text-purple-400 font-bold mb-1">/ 100</span>
                            </div>
                            <div className="w-full h-1 bg-white/10 rounded-full mt-2 overflow-hidden">
                                <div className="h-full bg-gradient-to-r from-emerald-400 via-yellow-400 to-red-400" style={{ width: `${vitals.stress}%` }} />
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
