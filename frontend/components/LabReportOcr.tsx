"use client";
import React, { useState } from 'react';
import { FileSearch, Scan, FileImage, CheckCircle, AlertTriangle, Activity } from 'lucide-react';

export default function LabReportOcr() {
    const [file, setFile] = useState<File | null>(null);
    const [scanning, setScanning] = useState(false);
    const [results, setResults] = useState<any | null>(null);

    const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            setFile(e.target.files[0]);
            setResults(null);
        }
    };

    const handleScan = () => {
        if (!file) return;
        setScanning(true);

        // Simulate complex OCR parsing
        setTimeout(() => {
            setScanning(false);
            setResults({
                hemoglobin: { value: 13.5, unit: 'g/dL', status: 'normal', range: '13.2-16.6' },
                rbc: { value: 4.8, unit: 'M/uL', status: 'normal', range: '4.32-5.72' },
                cholesterol: { value: 240, unit: 'mg/dL', status: 'high', range: '< 200' },
                glucose: { value: 110, unit: 'mg/dL', status: 'borderline', range: '70-99' },
                platelets: { value: 250, unit: 'K/uL', status: 'normal', range: '150-450' },
                wbc: { value: 6.5, unit: 'K/uL', status: 'normal', range: '3.4-9.6' }
            });
        }, 3000);
    };

    return (
        <div className="bg-white/5 border border-white/10 rounded-2xl p-6 lg:p-8 relative overflow-hidden h-full">
            <h2 className="text-xl font-bold flex items-center gap-2 mb-2 text-blue-300">
                <FileSearch className="text-blue-500" /> Medical Document OCR
            </h2>
            <p className="text-gray-400 text-sm mb-6">Upload an image or PDF of your lab results. Our AI will automatically extract and analyze the key biomarkers.</p>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Upload & Preview Side */}
                <div className="flex flex-col gap-4">
                    {!file ? (
                        <label className="border-2 border-dashed border-blue-500/30 rounded-xl p-12 text-center hover:bg-blue-500/5 transition cursor-pointer flex flex-col items-center justify-center min-h-[300px]">
                            <input type="file" onChange={handleUpload} className="hidden" accept="image/*,application/pdf" />
                            <FileImage size={48} className="text-blue-500/50 mb-4" />
                            <p className="text-blue-400 font-bold mb-2">Click to Upload Lab Report</p>
                            <p className="text-xs text-gray-500">Supports JPG, PNG, PDF</p>
                        </label>
                    ) : (
                        <div className="relative rounded-xl border border-white/10 overflow-hidden bg-black flex items-center justify-center min-h-[300px]">
                            <img src={URL.createObjectURL(file)} alt="Document Preview" className="w-full h-full object-cover opacity-60" />

                            {/* Scanning Animation */}
                            {scanning && (
                                <>
                                    <div className="absolute inset-0 bg-blue-500/20 mix-blend-overlay"></div>
                                    <div className="absolute top-0 w-full h-1 bg-blue-400 shadow-[0_0_20px_#60a5fa] animate-scan-line"></div>
                                    <div className="absolute inset-0 flex items-center justify-center flex-col z-10">
                                        <Scan size={48} className="text-blue-400 animate-pulse mb-4" />
                                        <p className="text-blue-400 font-bold tracking-widest uppercase text-sm animate-pulse shadow-black drop-shadow-md">Running OCR Extraction...</p>
                                    </div>
                                </>
                            )}
                        </div>
                    )}

                    {file && !scanning && !results && (
                        <div className="flex gap-4 mt-2">
                            <button onClick={() => setFile(null)} className="flex-1 bg-white/5 hover:bg-white/10 text-white font-bold py-3 rounded-xl transition">Cancel</button>
                            <button onClick={handleScan} className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl flex justify-center items-center gap-2 transition shadow-lg shadow-blue-500/20"><Scan size={18} /> Extract Data</button>
                        </div>
                    )}
                </div>

                {/* Results Side */}
                <div className="flex flex-col">
                    {results ? (
                        <div className="bg-black/40 border border-white/10 rounded-xl p-6 h-full animate-fade-in shadow-xl shadow-black/50">
                            <div className="flex justify-between items-center border-b border-white/10 pb-4 mb-4">
                                <h3 className="font-bold flex items-center gap-2 text-white"><Activity className="text-emerald-400" /> Analysis Results</h3>
                                <span className="bg-emerald-500/20 text-emerald-400 text-[10px] uppercase font-bold px-2 py-1 rounded">Extracted Successfully</span>
                            </div>

                            <div className="space-y-4">
                                {Object.entries(results).map(([key, data]: [string, any]) => (
                                    <div key={key} className="flex items-center justify-between p-3 bg-white/5 rounded-lg border border-white/5">
                                        <div>
                                            <p className="text-sm font-bold text-gray-300 capitalize">{key}</p>
                                            <p className="text-[10px] text-gray-500">Ref: {data.range} {data.unit}</p>
                                        </div>
                                        <div className="text-right flex items-center gap-3">
                                            <div className="flex flex-col items-end">
                                                <p className="text-lg font-black text-white">{data.value} <span className="text-[10px] font-normal text-gray-400">{data.unit}</span></p>
                                            </div>
                                            {data.status === 'normal' ? (
                                                <CheckCircle size={18} className="text-emerald-400" />
                                            ) : data.status === 'high' ? (
                                                <AlertTriangle size={18} className="text-red-400" />
                                            ) : (
                                                <AlertTriangle size={18} className="text-yellow-400" />
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <div className="mt-6 p-4 bg-blue-900/20 border border-blue-500/20 rounded-lg">
                                <p className="text-xs text-blue-300 leading-relaxed italic border-l-2 border-blue-500 pl-3">
                                    "Your cholesterol is significantly above the normal range and glucose is borderline. We strongly advise sharing these extracted results with your primary care provider."
                                </p>
                            </div>
                        </div>
                    ) : (
                        <div className="h-full border-2 border-dashed border-white/10 rounded-xl flex flex-col items-center justify-center p-8 text-center bg-black/20">
                            <Activity size={48} className="text-gray-600 mb-4 opacity-50" />
                            <p className="text-gray-500 italic">Extracted biomarkers will appear here after scanning the document.</p>
                        </div>
                    )}
                </div>
            </div>

            <style dangerouslySetInnerHTML={{
                __html: `
                @keyframes scan-line {
                    0% { top: 0%; }
                    50% { top: 98%; }
                    100% { top: 0%; }
                }
                .animate-scan-line {
                    animation: scan-line 3s linear infinite;
                }
            `}} />
        </div>
    );
}
