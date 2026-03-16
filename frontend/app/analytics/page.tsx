"use client";
import React, { useState, useEffect } from 'react';
import Navbar from '@/components/Navbar';
import { db, auth } from '@/lib/firebase';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { useRouter } from 'next/navigation';
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
    PieChart, Pie, Cell, Legend, LineChart, Line
} from 'recharts';
import { Activity, Brain, Heart, FileText, Users, TrendingUp, Clock, CheckCircle } from 'lucide-react';

const COLORS = ['#3b82f6', '#ef4444', '#a855f7', '#10b981', '#f59e0b'];

export default function AnalyticsDashboard() {
    const [records, setRecords] = useState<any[]>([]);
    const [appointments, setAppointments] = useState<any[]>([]);
    const [userProfile, setUserProfile] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const router = useRouter();

    useEffect(() => {
        const unsubscribe = auth.onAuthStateChanged(async user => {
            if (!user) { router.push('/login'); return; }
        });
        return () => unsubscribe();
    }, [router]);

    useEffect(() => {
        const q = query(collection(db, "medical_records"));
        const unsub = onSnapshot(q, snap => {
            setRecords(snap.docs.map(d => ({ id: d.id, ...d.data() })));
            setLoading(false);
        });
        return () => unsub();
    }, []);

    useEffect(() => {
        const q = query(collection(db, "appointments"));
        const unsub = onSnapshot(q, snap => {
            setAppointments(snap.docs.map(d => ({ id: d.id, ...d.data() })));
        });
        return () => unsub();
    }, []);

    // --- Computed Analytics ---
    const xrayRecords = records.filter(r => r.type === 'XRAY' || !r.type);
    const ecgRecords = records.filter(r => r.type === 'ECG');
    const brainRecords = records.filter(r => r.type === 'BRAIN');
    const reviewedRecords = records.filter(r => r.status === 'REVIEWED');
    const pendingRecords = records.filter(r => r.status === 'PENDING_REVIEW');

    // Scan type pie chart
    const scanTypeData = [
        { name: 'X-Ray', value: xrayRecords.length },
        { name: 'ECG', value: ecgRecords.length },
        { name: 'Brain MRI', value: brainRecords.length },
    ].filter(d => d.value > 0);

    // Review status pie
    const reviewStatusData = [
        { name: 'Reviewed', value: reviewedRecords.length },
        { name: 'Pending', value: pendingRecords.length },
    ].filter(d => d.value > 0);

    // X-ray prediction breakdown
    const xrayNormal = xrayRecords.filter(r => r.aiPrediction === 'NORMAL').length;
    const xrayPneumonia = xrayRecords.filter(r => r.aiPrediction === 'PNEUMONIA').length;
    const xrayBreakdown = [
        { name: 'Normal', value: xrayNormal },
        { name: 'Pneumonia', value: xrayPneumonia },
    ];

    // Monthly scan volume (last 6 months)
    const getMonthlyCounts = () => {
        const months: Record<string, number> = {};
        const now = new Date();
        for (let i = 5; i >= 0; i--) {
            const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
            const key = d.toLocaleString('default', { month: 'short', year: '2-digit' });
            months[key] = 0;
        }
        records.forEach(r => {
            if (!r.uploadedAt) return;
            const d = new Date(r.uploadedAt);
            const key = d.toLocaleString('default', { month: 'short', year: '2-digit' });
            if (months[key] !== undefined) months[key]++;
        });
        return Object.entries(months).map(([month, count]) => ({ month, count }));
    };
    const monthlyData = getMonthlyCounts();

    // Appointment stats
    const pendingAppts = appointments.filter(a => a.status === 'PENDING').length;
    const scheduledAppts = appointments.filter(a => a.status === 'SCHEDULED').length;

    // Average confidence across x-ray scans
    const avgConfidence = xrayRecords.length > 0
        ? (xrayRecords.reduce((sum, r) => sum + (parseFloat(r.aiConfidence) || 0), 0) / xrayRecords.length).toFixed(1)
        : 'N/A';

    const StatCard = ({ icon, label, value, sub, color }: any) => (
        <div className={`bg-gradient-to-br ${color} border border-white/10 rounded-2xl p-6 flex items-center gap-5`}>
            <div className="p-3 bg-white/10 rounded-xl shrink-0">{icon}</div>
            <div>
                <p className="text-gray-300 text-sm">{label}</p>
                <p className="text-3xl font-bold text-white">{value}</p>
                {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
            </div>
        </div>
    );

    return (
        <div className="min-h-screen bg-[#050505] text-white">
            <Navbar />
            <main className="max-w-7xl mx-auto px-4 py-10 space-y-10">
                <div>
                    <h1 className="text-3xl font-bold text-white mb-1">📊 Analytics Dashboard</h1>
                    <p className="text-gray-400 text-sm">Real-time insights across all scans, patients, and appointments.</p>
                </div>

                {loading ? (
                    <div className="text-center text-gray-500 py-20">Loading analytics...</div>
                ) : (
                    <>
                        {/* ---- Stat Cards ---- */}
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
                            <StatCard icon={<FileText size={24} className="text-blue-400" />} label="Total Scans" value={records.length} sub={`${pendingRecords.length} pending review`} color="from-blue-900/30 to-blue-800/10" />
                            <StatCard icon={<CheckCircle size={24} className="text-emerald-400" />} label="Reviewed" value={reviewedRecords.length} sub={`${records.length > 0 ? ((reviewedRecords.length / records.length) * 100).toFixed(0) : 0}% completion rate`} color="from-emerald-900/30 to-emerald-800/10" />
                            <StatCard icon={<Clock size={24} className="text-yellow-400" />} label="Appointments" value={appointments.length} sub={`${pendingAppts} pending, ${scheduledAppts} scheduled`} color="from-yellow-900/30 to-yellow-800/10" />
                            <StatCard icon={<TrendingUp size={24} className="text-purple-400" />} label="AI Accuracy" value={`${avgConfidence}%`} sub="Avg X-Ray confidence" color="from-purple-900/30 to-purple-800/10" />
                        </div>

                        {/* ---- Secondary Cards ---- */}
                        <div className="grid grid-cols-3 gap-5">
                            <StatCard icon={<Activity size={22} className="text-blue-300" />} label="X-Ray Scans" value={xrayRecords.length} color="from-blue-900/20 to-black/20" />
                            <StatCard icon={<Heart size={22} className="text-red-400" />} label="ECG Scans" value={ecgRecords.length} color="from-red-900/20 to-black/20" />
                            <StatCard icon={<Brain size={22} className="text-purple-400" />} label="Brain MRI Scans" value={brainRecords.length} color="from-purple-900/20 to-black/20" />
                        </div>

                        {/* ---- Charts Row 1 ---- */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {/* Monthly Scan Volume */}
                            <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
                                <h3 className="font-bold text-lg mb-4 text-blue-400">📈 Monthly Scan Volume</h3>
                                <ResponsiveContainer width="100%" height={220}>
                                    <BarChart data={monthlyData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                                        <XAxis dataKey="month" tick={{ fill: '#9ca3af', fontSize: 12 }} />
                                        <YAxis tick={{ fill: '#9ca3af', fontSize: 12 }} allowDecimals={false} />
                                        <Tooltip
                                            contentStyle={{ background: '#1a1a2e', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, color: '#fff' }}
                                        />
                                        <Bar dataKey="count" name="Scans" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>

                            {/* Scan Type Breakdown */}
                            <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
                                <h3 className="font-bold text-lg mb-4 text-purple-400">🔬 Scan Type Distribution</h3>
                                {scanTypeData.length > 0 ? (
                                    <ResponsiveContainer width="100%" height={220}>
                                        <PieChart>
                                            <Pie data={scanTypeData} cx="50%" cy="50%" innerRadius={55} outerRadius={90} dataKey="value" paddingAngle={3}>
                                                {scanTypeData.map((_, index) => (
                                                    <Cell key={index} fill={COLORS[index % COLORS.length]} />
                                                ))}
                                            </Pie>
                                            <Tooltip contentStyle={{ background: '#1a1a2e', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, color: '#fff' }} />
                                            <Legend wrapperStyle={{ color: '#9ca3af', fontSize: 12 }} />
                                        </PieChart>
                                    </ResponsiveContainer>
                                ) : (
                                    <div className="h-[220px] flex items-center justify-center text-gray-500">No scan data yet</div>
                                )}
                            </div>
                        </div>

                        {/* ---- Charts Row 2 ---- */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {/* X-Ray Prediction Breakdown */}
                            <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
                                <h3 className="font-bold text-lg mb-4 text-blue-400">🫁 X-Ray Prediction Breakdown</h3>
                                {xrayBreakdown.some(d => d.value > 0) ? (
                                    <ResponsiveContainer width="100%" height={220}>
                                        <BarChart data={xrayBreakdown} layout="vertical" margin={{ top: 5, right: 20, left: 20, bottom: 5 }}>
                                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                                            <XAxis type="number" tick={{ fill: '#9ca3af', fontSize: 12 }} allowDecimals={false} />
                                            <YAxis type="category" dataKey="name" tick={{ fill: '#9ca3af', fontSize: 12 }} />
                                            <Tooltip contentStyle={{ background: '#1a1a2e', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, color: '#fff' }} />
                                            <Bar dataKey="value" name="Cases">
                                                {xrayBreakdown.map((entry, index) => (
                                                    <Cell key={index} fill={entry.name === 'Normal' ? '#10b981' : '#ef4444'} />
                                                ))}
                                            </Bar>
                                        </BarChart>
                                    </ResponsiveContainer>
                                ) : (
                                    <div className="h-[220px] flex items-center justify-center text-gray-500">No X-Ray data yet</div>
                                )}
                            </div>

                            {/* Review Status */}
                            <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
                                <h3 className="font-bold text-lg mb-4 text-emerald-400">✅ Review Status Overview</h3>
                                {reviewStatusData.length > 0 ? (
                                    <ResponsiveContainer width="100%" height={220}>
                                        <PieChart>
                                            <Pie data={reviewStatusData} cx="50%" cy="50%" outerRadius={90} dataKey="value" paddingAngle={4}>
                                                <Cell fill="#10b981" />
                                                <Cell fill="#f59e0b" />
                                            </Pie>
                                            <Tooltip contentStyle={{ background: '#1a1a2e', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, color: '#fff' }} />
                                            <Legend wrapperStyle={{ color: '#9ca3af', fontSize: 12 }} />
                                        </PieChart>
                                    </ResponsiveContainer>
                                ) : (
                                    <div className="h-[220px] flex items-center justify-center text-gray-500">No review data yet</div>
                                )}
                            </div>
                        </div>

                        {/* ---- Recent Records Table ---- */}
                        <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
                            <h3 className="font-bold text-lg mb-4 text-white">🗂 Recent Scan Records</h3>
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm text-left">
                                    <thead>
                                        <tr className="text-gray-400 text-xs uppercase border-b border-white/10">
                                            <th className="pb-3 pr-4">File</th>
                                            <th className="pb-3 pr-4">Patient</th>
                                            <th className="pb-3 pr-4">Type</th>
                                            <th className="pb-3 pr-4">Prediction</th>
                                            <th className="pb-3 pr-4">Status</th>
                                            <th className="pb-3">Date</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-white/5">
                                        {records.slice(0, 10).map(record => (
                                            <tr key={record.id} className="hover:bg-white/5 transition">
                                                <td className="py-3 pr-4 font-medium text-white truncate max-w-[150px]">{record.fileName}</td>
                                                <td className="py-3 pr-4 text-gray-300">{record.patientName || 'Unknown'}</td>
                                                <td className="py-3 pr-4">
                                                    <span className={`px-2 py-1 rounded-full text-[10px] font-bold uppercase ${record.type === 'ECG' ? 'bg-red-500/20 text-red-400' : record.type === 'BRAIN' ? 'bg-purple-500/20 text-purple-400' : 'bg-blue-500/20 text-blue-400'}`}>
                                                        {record.type || 'XRAY'}
                                                    </span>
                                                </td>
                                                <td className="py-3 pr-4 font-semibold text-white">{record.aiPrediction || record.primaryFinding || '—'}</td>
                                                <td className="py-3 pr-4">
                                                    <span className={`px-2 py-1 rounded-full text-[10px] font-bold uppercase ${record.status === 'REVIEWED' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-yellow-500/20 text-yellow-400'}`}>
                                                        {record.status}
                                                    </span>
                                                </td>
                                                <td className="py-3 text-gray-400 text-xs">{new Date(record.uploadedAt).toLocaleDateString()}</td>
                                            </tr>
                                        ))}
                                        {records.length === 0 && (
                                            <tr><td colSpan={6} className="py-8 text-center text-gray-500">No records found.</td></tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </>
                )}
            </main>
        </div>
    );
}
