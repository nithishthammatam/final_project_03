"use client";
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Activity } from 'lucide-react';
import { usePathname, useRouter } from 'next/navigation';
import { auth, db } from '@/lib/firebase';
import { signOut, onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { getApiUrl } from '@/lib/config';

export default function Navbar() {
    const pathname = usePathname();
    const router = useRouter();
    const [user, setUser] = useState<any>(null);
    const [homeLink, setHomeLink] = useState('/');
    const [backendOnline, setBackendOnline] = useState<boolean | null>(null);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (currentUser: any) => {
            setUser(currentUser);
            if (currentUser) {
                try {
                    const userDoc = await getDoc(doc(db, "users", currentUser.uid));
                    if (userDoc.exists()) {
                        const role = userDoc.data().role;
                        if (role === 'DOCTOR') setHomeLink('/doctor');
                        else setHomeLink('/patient');
                    } else {
                        setHomeLink('/patient');
                    }
                } catch (e) {
                    console.error("Error fetching role:", e);
                    setHomeLink('/patient');
                }
            } else {
                setHomeLink('/');
            }
        });
        return () => unsubscribe();
    }, []);

    // Real-time backend health check every 30 seconds
    useEffect(() => {
        const checkBackend = async () => {
            try {
                const res = await fetch(getApiUrl('/health'), {
                    method: 'GET',
                    signal: AbortSignal.timeout(5000),
                });
                setBackendOnline(res.ok);
            } catch {
                setBackendOnline(false);
            }
        };
        checkBackend();
        const interval = setInterval(checkBackend, 30000);
        return () => clearInterval(interval);
    }, []);

    const handleLogout = async () => {
        try {
            await signOut(auth);
            router.push('/login');
            setHomeLink('/');
        } catch (error) {
            console.error("Logout Error:", error);
        }
    };

    const navLinks = [
        { name: 'Home', href: homeLink },
        ...(user ? [
            { name: '📊 Analytics', href: '/analytics' },
            { name: '💡 Health Tips', href: '/health-tips' },
            { name: '💬 Messages', href: '/messages' },
            { name: '🧊 3D Viewer', href: '/3d-viewer' }
        ] : []),
    ];

    return (
        <nav className="sticky top-0 z-50 w-full border-b border-white/10 bg-white/5 backdrop-blur-xl supports-[backdrop-filter]:bg-white/5">
            <div className="flex h-20 w-full items-center justify-between px-6 lg:px-8">
                {/* Logo */}
                <Link href="/" className="flex items-center gap-3 group">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-blue-600 to-blue-400 text-white shadow-lg shadow-blue-500/20 transition-transform duration-300 group-hover:scale-105">
                        <Activity className="h-6 w-6" />
                    </div>
                    <span className="text-xl font-bold tracking-tight text-white transition-colors">
                        MediXpert
                    </span>
                </Link>

                <div className="flex items-center gap-4">
                    {/* Navigation Links */}
                    <div className="hidden md:flex items-center gap-1 bg-white/5 p-1 rounded-full border border-white/10 backdrop-blur-md shadow-inner">
                        {navLinks.map((link) => {
                            const isActive = pathname === link.href;
                            return (
                                <Link
                                    key={link.name}
                                    href={link.href}
                                    className={`
                                        relative px-6 py-2 rounded-full text-sm font-medium transition-all duration-300
                                        ${isActive
                                            ? 'bg-blue-500/10 text-blue-400 shadow-sm'
                                            : 'text-gray-300 hover:text-white hover:bg-white/5'
                                        }
                                    `}
                                >
                                    {link.name}
                                </Link>
                            );
                        })}
                    </div>

                    {/* Real-time AI Backend Status */}
                    {user && (
                        <div
                            title={
                                backendOnline === null ? 'Checking AI status...' :
                                    backendOnline ? 'AI Backend Online' : 'AI Backend Offline'
                            }
                            className={`hidden sm:flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full border transition-all duration-500 ${backendOnline === null ? 'border-gray-500/30 text-gray-400 bg-gray-500/10' :
                                backendOnline ? 'border-emerald-500/30 text-emerald-400 bg-emerald-500/10' :
                                    'border-red-500/30 text-red-400 bg-red-500/10'
                                }`}
                        >
                            <span className={`w-1.5 h-1.5 rounded-full ${backendOnline === null ? 'bg-gray-400 animate-pulse' :
                                backendOnline ? 'bg-emerald-400 animate-pulse' :
                                    'bg-red-400'
                                }`} />
                            {backendOnline === null ? 'Checking...' : backendOnline ? 'AI Online' : 'AI Offline'}
                        </div>
                    )}

                    {/* Auth Button */}
                    {user ? (
                        <div className="flex items-center gap-4">
                            <button
                                onClick={handleLogout}
                                className="group relative inline-flex h-10 items-center justify-center overflow-hidden rounded-full bg-red-600/80 px-8 font-medium text-white shadow-lg shadow-red-500/30 transition-all duration-300 hover:bg-red-700 hover:scale-105 hover:shadow-red-500/50"
                            >
                                <span className="relative z-10 text-sm">Logout</span>
                            </button>
                        </div>
                    ) : (
                        <div className="flex items-center gap-4">
                            <Link
                                href="/login"
                                className="group relative inline-flex h-10 items-center justify-center overflow-hidden rounded-full bg-blue-600 px-8 font-medium text-white shadow-lg shadow-blue-500/30 transition-all duration-300 hover:bg-blue-700 hover:scale-105 hover:shadow-blue-500/50"
                            >
                                <span className="relative z-10 text-sm">Get Started</span>
                                <div className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/20 to-transparent transition-transform duration-500 group-hover:translate-x-full" />
                            </Link>
                        </div>
                    )}
                </div>
            </div>
        </nav>
    );
}
