"use client";
import React, { useState, useEffect, useRef } from 'react';
import Navbar from '@/components/Navbar';
import { collection, query, orderBy, onSnapshot, addDoc, serverTimestamp, doc, getDoc, where } from 'firebase/firestore';
import { db, auth } from '@/lib/firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { Send, User as UserIcon, ShieldPlus } from 'lucide-react';

export default function MessagesPage() {
    const [user, setUser] = useState<any>(null);
    const [userRole, setUserRole] = useState<string>('PATIENT');
    const [messages, setMessages] = useState<any[]>([]);
    const [newMessage, setNewMessage] = useState('');
    const [loading, setLoading] = useState(true);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    // Global chat room for simplicity in this demo ("Global Medical Support")
    const chatId = "global_support_chat";

    useEffect(() => {
        const unsubscribeAuth = onAuthStateChanged(auth, async (currentUser) => {
            if (currentUser) {
                setUser(currentUser);
                try {
                    const snap = await getDoc(doc(db, "users", currentUser.uid));
                    if (snap.exists()) {
                        setUserRole(snap.data().role || 'PATIENT');
                    }
                } catch (e) {
                    console.error("Error fetching user role", e);
                }
            } else {
                setUser(null);
            }
            setLoading(false);
        });
        return () => unsubscribeAuth();
    }, []);

    useEffect(() => {
        if (!user) return;

        // Listen to messages in the global chat collection
        const q = query(collection(db, `chats/${chatId}/messages`), orderBy('timestamp', 'asc'));

        const unsubscribeMessages = onSnapshot(q, (snapshot) => {
            const msgs = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
            setMessages(msgs);
            setTimeout(() => {
                messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
            }, 100);
        });

        return () => unsubscribeMessages();
    }, [user]);

    const handleSendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newMessage.trim() || !user) return;

        try {
            await addDoc(collection(db, `chats/${chatId}/messages`), {
                text: newMessage,
                senderId: user.uid,
                senderEmail: user.email,
                role: userRole,
                timestamp: serverTimestamp()
            });
            setNewMessage('');
        } catch (error) {
            console.error("Error sending message: ", error);
        }
    };

    if (loading) return <div className="min-h-screen bg-[#050B14] text-white flex items-center justify-center">Loading Messages...</div>;

    if (!user) {
        return (
            <div className="min-h-screen bg-[#050B14] text-white">
                <Navbar />
                <div className="flex flex-col items-center justify-center p-12">
                    <h2 className="text-2xl font-bold mb-4">Please log in to view messages.</h2>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#050B14] text-white flex flex-col font-sans">
            <Navbar />

            <main className="flex-1 max-w-5xl w-full mx-auto p-4 md:p-6 flex flex-col h-[calc(100vh-80px)]">
                {/* Header */}
                <div className="bg-white/5 border border-white/10 rounded-t-2xl p-4 flex items-center gap-4">
                    <div className="bg-blue-500/20 p-3 rounded-full">
                        <ShieldPlus className="text-blue-400" size={24} />
                    </div>
                    <div>
                        <h1 className="text-xl font-bold text-white">Medical Support & Follow-ups</h1>
                        <p className="text-xs text-gray-400">Secure real-time messaging channel</p>
                    </div>
                </div>

                {/* Messages Area */}
                <div className="flex-1 bg-black/40 border-x border-white/10 p-4 overflow-y-auto flex flex-col gap-4">
                    {messages.length === 0 ? (
                        <div className="flex-1 flex flex-col items-center justify-center text-gray-500">
                            <ShieldPlus size={48} className="mb-4 text-gray-600/50" />
                            <p>No messages yet. Send a message to start the consultation.</p>
                        </div>
                    ) : (
                        messages.map((msg) => {
                            const isMe = msg.senderId === user.uid;
                            const isDoctor = msg.role === 'DOCTOR';

                            return (
                                <div key={msg.id} className={`flex flex-col max-w-[80%] ${isMe ? 'self-end items-end' : 'self-start items-start'}`}>
                                    <div className="flex items-center gap-2 mb-1 px-1">
                                        <span className="text-[10px] uppercase font-bold text-gray-400">
                                            {isMe ? 'You' : (isDoctor ? 'Doctor / Provider' : 'Patient')}
                                        </span>
                                        {isDoctor && !isMe && <span className="text-[10px] bg-blue-500/20 text-blue-400 px-2 py-0.5 rounded-full font-bold">STAFF</span>}
                                    </div>
                                    <div className={`px-4 py-3 rounded-2xl ${isMe ? 'bg-blue-600 text-white rounded-tr-none' : (isDoctor ? 'bg-emerald-600/30 border border-emerald-500/30 text-emerald-50 rounded-tl-none' : 'bg-white/10 text-white rounded-tl-none')}`}>
                                        <p className="text-sm">{msg.text}</p>
                                    </div>
                                    {msg.timestamp && (
                                        <span className="text-[10px] text-gray-500 mt-1 px-1">
                                            {new Date(msg.timestamp.toDate ? msg.timestamp.toDate() : msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                        </span>
                                    )}
                                </div>
                            );
                        })
                    )}
                    <div ref={messagesEndRef} />
                </div>

                {/* Input Box */}
                <div className="bg-white/5 border border-white/10 rounded-b-2xl p-4">
                    <form onSubmit={handleSendMessage} className="flex gap-3">
                        <input
                            type="text"
                            value={newMessage}
                            onChange={(e) => setNewMessage(e.target.value)}
                            placeholder={userRole === 'DOCTOR' ? "Reply to patient..." : "Type your message to the medical team..."}
                            className="flex-1 bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-blue-500 transition-colors"
                        />
                        <button
                            type="submit"
                            disabled={!newMessage.trim()}
                            className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white px-6 rounded-xl font-bold flex items-center justify-center transition-all duration-300"
                        >
                            <Send size={18} />
                        </button>
                    </form>
                </div>
            </main>
        </div>
    );
}
