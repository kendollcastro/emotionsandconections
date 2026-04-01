import { useState, useEffect, useRef } from 'react';
import { Search, MapPin, Grid, BarChart2, Settings as SettingsIcon, LogOut, ArrowRight, User } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';

type Action = {
    id: string;
    title: string;
    icon: React.ReactNode;
    subtitle?: string;
    action: () => void;
    category?: string;
};

export default function CommandPalette() {
    const [isOpen, setIsOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [selectedIndex, setSelectedIndex] = useState(0);
    const inputRef = useRef<HTMLInputElement>(null);
    const navigate = useNavigate();

    // Toggle palette on Cmd+K or Ctrl+K
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
                e.preventDefault();
                setIsOpen(open => !open);
            }
            if (e.key === 'Escape' && isOpen) {
                setIsOpen(false);
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen]);

    // Reset state when opened
    useEffect(() => {
        if (isOpen) {
            setQuery('');
            setSelectedIndex(0);
            setTimeout(() => inputRef.current?.focus(), 100);
        }
    }, [isOpen]);

    const ACTIONS: Action[] = [
        // Navigation Actions
        {
            id: 'nav-home',
            title: 'Go to Home',
            subtitle: 'Dashboard Main View',
            category: 'Navigation',
            icon: <Grid size={16} />,
            action: () => { navigate('/dashboard'); setIsOpen(false); }
        },
        {
            id: 'nav-analytics',
            title: 'Go to Analytics',
            subtitle: 'Detailed Feedback Breakdown',
            category: 'Navigation',
            icon: <BarChart2 size={16} />,
            action: () => { navigate('/dashboard'); setIsOpen(false); } // Requires triggering tab state in real implementation
        },
        {
            id: 'nav-locations',
            title: 'Go to Locations',
            subtitle: 'Branch Health Grid',
            category: 'Navigation',
            icon: <MapPin size={16} />,
            action: () => { navigate('/dashboard'); setIsOpen(false); }
        },
        {
            id: 'nav-settings',
            title: 'Go to Settings',
            subtitle: 'Profile, Notifications, Billing',
            category: 'Navigation',
            icon: <SettingsIcon size={16} />,
            action: () => { navigate('/dashboard'); setIsOpen(false); }
        },

        // Fast Actions
        {
            id: 'action-add-location',
            title: 'Add New Location',
            category: 'Actions',
            icon: <MapPin size={16} />,
            action: () => { navigate('/dashboard'); setIsOpen(false); }
        },
        {
            id: 'action-export',
            title: 'Export Recent Report',
            subtitle: 'Download CSV',
            category: 'Actions',
            icon: <ArrowRight size={16} />,
            action: () => { alert('Exporting...'); setIsOpen(false); }
        },
        {
            id: 'action-logout',
            title: 'Log Out',
            category: 'Account',
            icon: <LogOut size={16} />,
            action: async () => {
                setIsOpen(false);
                await supabase.auth.signOut();
                navigate('/login');
            }
        },
        {
            id: 'action-admin',
            title: 'Switch to Master Admin',
            subtitle: 'SuperAdmin controls',
            category: 'Account',
            icon: <User size={16} />,
            action: () => { navigate('/admin'); setIsOpen(false); }
        }
    ];

    const filteredActions = query === ''
        ? ACTIONS
        : ACTIONS.filter(action =>
            action.title.toLowerCase().includes(query.toLowerCase()) ||
            (action.subtitle && action.subtitle.toLowerCase().includes(query.toLowerCase())) ||
            (action.category && action.category.toLowerCase().includes(query.toLowerCase()))
        );

    // Group actions by category
    const groupedActions = filteredActions.reduce((acc, action) => {
        const category = action.category || 'Other';
        if (!acc[category]) acc[category] = [];
        acc[category].push(action);
        return acc;
    }, {} as Record<string, Action[]>);

    // Flatten logic for keyboard navigation
    const flatActions = Object.values(groupedActions).flat();

    // Handle keyboard navigation inside the list
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (!isOpen) return;

            if (e.key === 'ArrowDown') {
                e.preventDefault();
                setSelectedIndex(prev => (prev + 1) % flatActions.length);
            }
            if (e.key === 'ArrowUp') {
                e.preventDefault();
                setSelectedIndex(prev => (prev - 1 + flatActions.length) % flatActions.length);
            }
            if (e.key === 'Enter') {
                e.preventDefault();
                if (flatActions[selectedIndex]) {
                    flatActions[selectedIndex].action();
                }
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, flatActions, selectedIndex]);

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[100] flex items-start justify-center pt-[15vh]">
            <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setIsOpen(false)}></div>
            <div className="relative w-full max-w-xl bg-white rounded-2xl shadow-2xl overflow-hidden border border-slate-100 animate-in fade-in zoom-in-95 duration-200">
                {/* Input */}
                <div className="flex items-center gap-3 px-4 py-4 border-b border-slate-100">
                    <Search className="text-slate-400" size={20} />
                    <input
                        ref={inputRef}
                        type="text"
                        placeholder="Type a command or search..."
                        className="flex-1 bg-transparent text-lg text-slate-900 placeholder:text-slate-400 outline-none p-0"
                        value={query}
                        onChange={(e) => {
                            setQuery(e.target.value);
                            setSelectedIndex(0);
                        }}
                    />
                    <div className="flex items-center gap-1.5 shrink-0 px-2 py-1 bg-slate-100 text-slate-500 rounded text-xs font-bold border border-slate-200 shadow-sm">
                        <span>ESC</span>
                    </div>
                </div>

                {/* Results List */}
                <div className="max-h-[60vh] overflow-y-auto p-2 scrollbar-none">
                    {Object.entries(groupedActions).map(([category, actions]) => (
                        <div key={category} className="mb-2">
                            <div className="px-3 py-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                                {category}
                            </div>
                            <div className="space-y-1">
                                {actions.map((action) => {
                                    const actionIndex = flatActions.findIndex(a => a.id === action.id);
                                    const isSelected = selectedIndex === actionIndex;
                                    return (
                                        <div
                                            key={action.id}
                                            onClick={() => action.action()}
                                            className={`flex items-center justify-between px-3 py-3 rounded-xl cursor-pointer transition-colors ${isSelected ? 'bg-blue-600 text-white shadow-md' : 'hover:bg-slate-50 text-slate-700'
                                                }`}
                                            onMouseEnter={() => setSelectedIndex(actionIndex)}
                                        >
                                            <div className="flex items-center gap-3">
                                                <div className={`p-1.5 rounded-lg ${isSelected ? 'bg-blue-500 text-white' : 'bg-slate-100 text-slate-500'}`}>
                                                    {action.icon}
                                                </div>
                                                <div className="flex flex-col">
                                                    <span className={`text-sm font-bold ${isSelected ? 'text-white' : 'text-slate-900'}`}>{action.title}</span>
                                                    {action.subtitle && (
                                                        <span className={`text-xs ${isSelected ? 'text-blue-200' : 'text-slate-400'}`}>{action.subtitle}</span>
                                                    )}
                                                </div>
                                            </div>
                                            {isSelected && (
                                                <span className="text-xs font-bold text-blue-200">Enter</span>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    ))}

                    {flatActions.length === 0 && (
                        <div className="px-4 py-8 text-center text-slate-500 text-sm">
                            No results found for "{query}"
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
