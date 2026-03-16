"use client";
import React, { useState, useEffect } from 'react';
import Navbar from '@/components/Navbar';
import { BookOpen, HeartPulse, Activity, Brain, ShieldAlert, ArrowRight, Sun, Droplets, Apple } from 'lucide-react';

export default function HealthBlogs() {
    return (
        <div className="min-h-screen bg-[#050B14] text-white selection:bg-blue-500/30 font-sans">
            <Navbar />

            <main className="max-w-7xl mx-auto px-6 py-12">
                {/* Header */}
                <div className="mb-12">
                    <h1 className="text-4xl md:text-5xl font-black mb-4 bg-clip-text text-transparent bg-gradient-to-r from-blue-400 via-indigo-400 to-purple-400">
                        Health & Wellness Hub
                    </h1>
                    <p className="text-gray-400 text-lg max-w-2xl">
                        AI-curated daily health advice, medical news, and proactive wellness tips tailored to keep you informed and healthy.
                    </p>
                </div>

                {/* Daily Quick Tips */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
                    <div className="bg-gradient-to-br from-yellow-500/10 to-orange-500/10 border border-yellow-500/20 rounded-2xl p-6 relative overflow-hidden group hover:border-yellow-500/40 transition-all duration-300">
                        <div className="absolute top-0 right-0 -mt-4 -mr-4 w-24 h-24 bg-yellow-500/20 blur-2xl rounded-full" />
                        <Sun className="text-yellow-400 mb-4 h-8 w-8" />
                        <h3 className="font-bold text-lg text-yellow-100 mb-2">Vitamin D Sync</h3>
                        <p className="text-yellow-200/70 text-sm">Aim for 15-30 minutes of midday sunlight to boost bone health and immune function safely.</p>
                    </div>

                    <div className="bg-gradient-to-br from-blue-500/10 to-cyan-500/10 border border-blue-500/20 rounded-2xl p-6 relative overflow-hidden group hover:border-blue-500/40 transition-all duration-300">
                        <div className="absolute top-0 right-0 -mt-4 -mr-4 w-24 h-24 bg-blue-500/20 blur-2xl rounded-full" />
                        <Droplets className="text-blue-400 mb-4 h-8 w-8" />
                        <h3 className="font-bold text-lg text-blue-100 mb-2">Hydration Baseline</h3>
                        <p className="text-blue-200/70 text-sm">Drink at least 8 glasses of water. Remember, fatigue and mild headaches are early signs of dehydration.</p>
                    </div>

                    <div className="bg-gradient-to-br from-emerald-500/10 to-teal-500/10 border border-emerald-500/20 rounded-2xl p-6 relative overflow-hidden group hover:border-emerald-500/40 transition-all duration-300">
                        <div className="absolute top-0 right-0 -mt-4 -mr-4 w-24 h-24 bg-emerald-500/20 blur-2xl rounded-full" />
                        <Apple className="text-emerald-400 mb-4 h-8 w-8" />
                        <h3 className="font-bold text-lg text-emerald-100 mb-2">Heart-Healthy Diet</h3>
                        <p className="text-emerald-200/70 text-sm">Incorporate Omega-3 rich foods like salmon and flaxseeds twice a week to lower cardiovascular risks.</p>
                    </div>
                </div>

                {/* Featured Articles Section */}
                <div className="flex items-center justify-between mb-8">
                    <h2 className="text-2xl font-bold flex items-center gap-3">
                        <BookOpen className="text-indigo-400" />
                        Curated Medical Insights
                    </h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {/* Article 1 */}
                    <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden hover:bg-white/10 transition-all duration-300 group cursor-pointer">
                        <div className="h-48 bg-gradient-to-br from-blue-900 to-indigo-900 relative overflow-hidden">
                            <HeartPulse className="absolute inset-0 m-auto text-blue-500/20 w-32 h-32 transform group-hover:scale-110 transition-transform duration-500" />
                        </div>
                        <div className="p-6">
                            <span className="text-xs font-bold text-blue-400 uppercase tracking-wider mb-2 block">Cardiology</span>
                            <h3 className="text-xl font-bold mb-3 text-white group-hover:text-blue-300 transition-colors">Understanding Silent Heart Attacks</h3>
                            <p className="text-gray-400 text-sm mb-4 line-clamp-3">
                                Not all heart attacks come with crushing chest pain. Learn the subtle warning signs like unusual fatigue, mild shortness of breath, and jaw discomfort that you shouldn't ignore.
                            </p>
                            <div className="flex items-center text-sm font-semibold text-blue-400 group-hover:text-blue-300">
                                Read Full Article <ArrowRight className="ml-2 w-4 h-4 group-hover:translate-x-1 transition-transform" />
                            </div>
                        </div>
                    </div>

                    {/* Article 2 */}
                    <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden hover:bg-white/10 transition-all duration-300 group cursor-pointer">
                        <div className="h-48 bg-gradient-to-br from-purple-900 to-fuchsia-900 relative overflow-hidden">
                            <Brain className="absolute inset-0 m-auto text-purple-500/20 w-32 h-32 transform group-hover:scale-110 transition-transform duration-500" />
                        </div>
                        <div className="p-6">
                            <span className="text-xs font-bold text-purple-400 uppercase tracking-wider mb-2 block">Neurology</span>
                            <h3 className="text-xl font-bold mb-3 text-white group-hover:text-purple-300 transition-colors">How Sleep Cleanses the Brain</h3>
                            <p className="text-gray-400 text-sm mb-4 line-clamp-3">
                                Deep sleep triggers the glymphatic system, washing away toxic proteins linked to Alzheimer's disease. Discover scientifically proven habits to improve your sleep architecture.
                            </p>
                            <div className="flex items-center text-sm font-semibold text-purple-400 group-hover:text-purple-300">
                                Read Full Article <ArrowRight className="ml-2 w-4 h-4 group-hover:translate-x-1 transition-transform" />
                            </div>
                        </div>
                    </div>

                    {/* Article 3 */}
                    <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden hover:bg-white/10 transition-all duration-300 group cursor-pointer">
                        <div className="h-48 bg-gradient-to-br from-emerald-900 to-teal-900 relative overflow-hidden">
                            <ShieldAlert className="absolute inset-0 m-auto text-emerald-500/20 w-32 h-32 transform group-hover:scale-110 transition-transform duration-500" />
                        </div>
                        <div className="p-6">
                            <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider mb-2 block">Immunology</span>
                            <h3 className="text-xl font-bold mb-3 text-white group-hover:text-emerald-300 transition-colors">The Truth About Immunity Boosters</h3>
                            <p className="text-gray-400 text-sm mb-4 line-clamp-3">
                                From vitamin C to zinc, cut through the noise of supplement marketing. Learn what actually supports your immune system according to the latest clinical immunology studies.
                            </p>
                            <div className="flex items-center text-sm font-semibold text-emerald-400 group-hover:text-emerald-300">
                                Read Full Article <ArrowRight className="ml-2 w-4 h-4 group-hover:translate-x-1 transition-transform" />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Newsletter / Notifications Sign Up */}
                <div className="mt-16 bg-gradient-to-r from-blue-900/30 to-purple-900/30 border border-white/10 rounded-3xl p-8 md:p-12 text-center md:text-left flex flex-col md:flex-row items-center justify-between gap-8">
                    <div className="max-w-xl">
                        <h2 className="text-2xl md:text-3xl font-bold mb-3">Get Personalized Medical Alerts</h2>
                        <p className="text-gray-400">Subscribe to receive push notifications for significant medical breakthroughs, seasonal outbreak warnings, and health updates tailored to your profile.</p>
                    </div>
                    <div className="w-full md:w-auto">
                        <button className="w-full md:w-auto px-8 py-4 bg-white text-blue-900 font-bold rounded-xl shadow-lg hover:shadow-white/20 hover:scale-105 transition-all duration-300">
                            Enable AI Health Alerts
                        </button>
                    </div>
                </div>
            </main>
        </div>
    );
}
