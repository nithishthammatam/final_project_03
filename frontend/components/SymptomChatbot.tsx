"use client";
import React, { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, AlertTriangle, CheckCircle, Activity, Video } from 'lucide-react';
import { useRouter } from 'next/navigation';

interface Message {
    id: string;
    text: string;
    isBot: boolean;
    isAction?: boolean;
    actionText?: string;
    actionType?: 'book_call' | 'emergency';
}

export default function SymptomChatbot() {
    const [messages, setMessages] = useState<Message[]>([
        { id: '1', text: 'Hello! I am your MediXpert AI Assistant. Can you briefly describe the main symptom you are experiencing today?', isBot: true }
    ]);
    const [input, setInput] = useState('');
    const [isTyping, setIsTyping] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const router = useRouter();

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages, isTyping]);

    const handleSend = () => {
        if (!input.trim()) return;

        const userMsg: Message = { id: Date.now().toString(), text: input, isBot: false };
        setMessages(prev => [...prev, userMsg]);
        setInput('');
        setIsTyping(true);

        // Simple Triage Logic Simulation
        setTimeout(() => {
            setIsTyping(false);
            const lowerInput = userMsg.text.toLowerCase();
            let botMsg: Message;

            if (lowerInput.includes('chest pain') || lowerInput.includes('shortness of breath') || lowerInput.includes('stroke') || lowerInput.includes('bleeding')) {
                botMsg = {
                    id: (Date.now() + 1).toString(),
                    text: 'These symptoms could indicate a medical emergency. Please seek immediate medical attention or call emergency services.',
                    isBot: true,
                    isAction: true,
                    actionText: 'Find Nearest ER',
                    actionType: 'emergency'
                };
            } else if (lowerInput.includes('fever') || lowerInput.includes('cough') || lowerInput.includes('headache') || lowerInput.includes('pain') || lowerInput.includes('rash')) {
                botMsg = {
                    id: (Date.now() + 1).toString(),
                    text: 'Based on your symptoms, I recommend scheduling a follow-up consultation with a doctor for a proper diagnosis.',
                    isBot: true,
                    isAction: true,
                    actionText: 'Book Video Consultation',
                    actionType: 'book_call'
                };
            } else {
                botMsg = {
                    id: (Date.now() + 1).toString(),
                    text: 'Thank you for sharing. Could you provide a bit more detail about how long this has been happening and how severe it is on a scale of 1-10?',
                    isBot: true
                };
            }
            setMessages(prev => [...prev, botMsg]);
        }, 1500);
    };

    const handleAction = (type: string) => {
        if (type === 'emergency') {
            alert('Calling emergency services or redirecting to ER map... (Simulation)');
        } else if (type === 'book_call') {
            alert('Please navigate to the Consultations tab to request an appointment.');
        }
    };

    return (
        <div className="bg-black/20 border border-white/10 rounded-2xl overflow-hidden flex flex-col h-[500px]">
            {/* Header */}
            <div className="bg-blue-900/30 border-b border-blue-500/20 p-4 flex items-center gap-3">
                <div className="bg-blue-500 p-2 rounded-lg">
                    <Bot size={20} className="text-white" />
                </div>
                <div>
                    <h3 className="font-bold text-white text-sm">MediXpert AI Assistant</h3>
                    <p className="text-[10px] text-blue-300">Intelligent Symptom Triage</p>
                </div>
            </div>

            {/* Chat Area */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin scrollbar-thumb-white/10">
                {messages.map((msg) => (
                    <div key={msg.id} className={`flex ${msg.isBot ? 'justify-start' : 'justify-end'}`}>
                        <div className={`flex gap-3 max-w-[80%] ${msg.isBot ? 'flex-row' : 'flex-row-reverse'}`}>
                            <div className={`shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${msg.isBot ? 'bg-blue-500/20 text-blue-400' : 'bg-emerald-500/20 text-emerald-400'}`}>
                                {msg.isBot ? <Bot size={14} /> : <User size={14} />}
                            </div>
                            <div className="flex flex-col gap-2">
                                <div className={`p-3 rounded-2xl text-sm ${msg.isBot ? 'bg-white/10 text-gray-200 rounded-tl-sm' : 'bg-emerald-600/80 text-white rounded-tr-sm'}`}>
                                    {msg.text}
                                </div>
                                {msg.isAction && (
                                    <button
                                        onClick={() => handleAction(msg.actionType!)}
                                        className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition ${msg.actionType === 'emergency' ? 'bg-red-500/20 text-red-400 hover:bg-red-500/30 border border-red-500/30' : 'bg-purple-500/20 text-purple-400 hover:bg-purple-500/30 border border-purple-500/30'}`}
                                    >
                                        {msg.actionType === 'emergency' ? <AlertTriangle size={14} /> : <Video size={14} />}
                                        {msg.actionText}
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                ))}
                {isTyping && (
                    <div className="flex justify-start">
                        <div className="flex gap-3 max-w-[80%]">
                            <div className="shrink-0 w-8 h-8 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center">
                                <Bot size={14} />
                            </div>
                            <div className="p-4 rounded-2xl bg-white/10 rounded-tl-sm flex gap-1 items-center">
                                <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                                <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                                <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                            </div>
                        </div>
                    </div>
                )}
                <div ref={messagesEndRef} />
            </div>

            {/* Input Area */}
            <div className="p-4 bg-black/40 border-t border-white/5">
                <div className="flex gap-2">
                    <input
                        type="text"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                        placeholder="Type your symptoms here..."
                        className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-blue-500 text-white placeholder-gray-500"
                    />
                    <button
                        onClick={handleSend}
                        disabled={!input.trim() || isTyping}
                        className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white p-3 rounded-xl transition flex items-center justify-center w-12 shrink-0 shadow-lg shadow-blue-500/20"
                    >
                        <Send size={18} />
                    </button>
                </div>
            </div>
        </div>
    );
}
