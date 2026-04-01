import { useState, useEffect, useRef } from 'react';
import { MapPin, Search, Filter, MoreVertical, TrendingUp, TrendingDown, Clock, MessageSquare, Smile, Loader2, Smartphone, X, Copy, Check, Trash2 } from 'lucide-react';
import EmptyState from './EmptyState';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

interface LocationData {
    id: string;
    name: string;
    code: string;
    health: 'HEALTHY' | 'WARNING' | 'CRITICAL';
    score: number;
    responses: number | string;
    trend: string;
    waitTime: string;
    activeTerminals: number;
}

export default function LocationsTab({ activeFilter, onAddLocation }: { activeFilter: string; onAddLocation?: () => void }) {
    const { companyId } = useAuth();
    const [locations, setLocations] = useState<LocationData[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState('ALL');
    const [selectedLocation, setSelectedLocation] = useState<LocationData | null>(null);
    const [openMenuId, setOpenMenuId] = useState<string | null>(null);
    const [deletingId, setDeletingId] = useState<string | null>(null);
    const menuRef = useRef<HTMLDivElement>(null);

    // Pairing State
    const [pairingCode, setPairingCode] = useState<string | null>(null);
    const [isGeneratingCode, setIsGeneratingCode] = useState(false);
    const [copied, setCopied] = useState(false);

    const handleGeneratePairingCode = async (locId: string) => {
        if (!companyId) return;
        setIsGeneratingCode(true);
        try {
            const code = Math.random().toString(36).substring(2, 8).toUpperCase();
            const expiresAt = new Date();
            expiresAt.setMinutes(expiresAt.getMinutes() + 15);

            const { error } = await supabase.from('device_pairings').insert([{
                company_id: companyId,
                location_id: locId,
                pairing_code: code,
                expires_at: expiresAt.toISOString(),
                is_used: false
            }]);

            if (error) throw error;
            setPairingCode(code);
        } catch (err) {
            console.error("Failed to generate code", err);
            alert("Failed to generate code.");
        } finally {
            setIsGeneratingCode(false);
        }
    };

    const handleDeleteLocation = async (locId: string) => {
        if (!confirm('Are you sure you want to delete this location? All associated feedback will be lost.')) return;
        setDeletingId(locId);
        try {
            const { error } = await supabase.from('locations').delete().eq('id', locId);
            if (error) throw error;
            setLocations(prev => prev.filter(l => l.id !== locId));
            setOpenMenuId(null);
        } catch (err) {
            console.error("Failed to delete location", err);
            alert("Failed to delete location.");
        } finally {
            setDeletingId(null);
        }
    };

    // Close dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
                setOpenMenuId(null);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    useEffect(() => {
        let mounted = true;

        const fetchLocations = async () => {
            console.log("[LocationsTab] fetchLocations started");
            setIsLoading(true);

            // Failsafe to prevent infinite spinning
            const failsafe = setTimeout(() => {
                if (mounted && isLoading) {
                    console.warn("[LocationsTab] Failsafe triggered: Forced isLoading to false after 4s timeout.");
                    setIsLoading(false);
                }
            }, 4000);

            try {
                console.log("[LocationsTab] fetching from Supabase...");
                // Fetch locations and left join with feedback for stats
                const { data: locData, error: locError } = await supabase
                    .from('locations')
                    .select(`
                        id, name, address,
                        feedback(rating_score)
                    `);

                if (locError) {
                    console.error("[LocationsTab] Supabase error:", locError);
                    throw locError;
                }

                console.log("[LocationsTab] data retrieved length:", locData?.length);

                if (locData) {
                    const aggregated: LocationData[] = locData.map(loc => {
                        const feedback = loc.feedback as any[] || [];
                        const responsesCount = feedback.length;

                        let csatScore = 0;
                        if (responsesCount > 0) {
                            // CSAT Calculation: % of 4s and 5s
                            const positiveCount = feedback.filter(f => f.rating_score >= 4).length;
                            csatScore = Math.round((positiveCount / responsesCount) * 100);
                        }

                        let health: 'HEALTHY' | 'WARNING' | 'CRITICAL' = 'HEALTHY';
                        if (csatScore < 60 && responsesCount > 0) health = 'CRITICAL';
                        else if (csatScore < 80 && responsesCount > 0) health = 'WARNING';

                        return {
                            id: loc.id,
                            name: loc.name,
                            code: loc.address || `LOC-${loc.id.substring(0, 4).toUpperCase()}`,
                            health: responsesCount === 0 ? 'HEALTHY' : health, // Default healthy if no data
                            score: csatScore,
                            responses: responsesCount,
                            trend: csatScore >= 80 ? '+2.4%' : '-1.2%', // Mock trend for now
                            waitTime: '4m', // Mock wait time
                            activeTerminals: 1
                        };
                    });

                    if (mounted) setLocations(aggregated);
                }

            } catch (err) {
                console.error("[LocationsTab] Failed to fetch locations", err);
            } finally {
                if (mounted) {
                    console.log("[LocationsTab] fetchLocations finished, exiting load state.");
                    setIsLoading(false);
                    clearTimeout(failsafe);
                }
            }
        };

        fetchLocations();

        return () => {
            mounted = false;
        };
    }, [activeFilter]);

    const filteredLocations = locations.filter(loc => {
        const matchesSearch = loc.name.toLowerCase().includes(searchQuery.toLowerCase()) || loc.code.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesStatus = statusFilter === 'ALL' || loc.health === statusFilter;
        return matchesSearch && matchesStatus;
    });

    if (isLoading) {
        return (
            <div className="w-full flex justify-center py-20">
                <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
            </div>
        );
    }

    if (selectedLocation) {
        // Detailed View
        const isHealthy = selectedLocation.health === 'HEALTHY';
        const isWarning = selectedLocation.health === 'WARNING';

        const colorClasses = isHealthy ? 'text-emerald-700 bg-emerald-50 border-emerald-100' :
            isWarning ? 'text-amber-700 bg-amber-50 border-amber-100' :
                'text-rose-700 bg-rose-50 border-rose-100';

        const barColor = isHealthy ? 'bg-emerald-500' :
            isWarning ? 'bg-amber-500' :
                'bg-rose-500';

        return (
            <div className="max-w-7xl mx-auto w-full animate-in fade-in slide-in-from-right-4 space-y-6">

                {/* Header Back & Toolbar */}
                <div className="flex items-center gap-4 mb-8">
                    <button
                        onClick={() => setSelectedLocation(null)}
                        className="p-3 bg-white dark:bg-slate-800 rounded-full shadow-sm hover:shadow-md border border-slate-100 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 transition-all focus:outline-none"
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
                    </button>
                    <div>
                        <h2 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-3">
                            {selectedLocation.name}
                            <span className={`px-2.5 py-1 text-xs font-extrabold uppercase rounded-lg tracking-wide ${colorClasses}`}>
                                {selectedLocation.health}
                            </span>
                        </h2>
                        <span className="font-mono text-sm text-slate-500 dark:text-slate-400 font-medium bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md mt-1 inline-block">ID: {selectedLocation.code}</span>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Left Column: Stats */}
                    <div className="lg:col-span-1 space-y-6">

                        {/* KPI Main */}
                        <div className="bg-white dark:bg-slate-800 rounded-3xl p-8 shadow-sm border border-slate-100 dark:border-slate-700 transition-colors duration-300">
                            <h3 className="text-sm font-bold text-slate-500 dark:text-slate-400 mb-6 uppercase tracking-wider">Overall Health</h3>
                            <div className="flex items-end justify-between mb-3">
                                <span className="text-5xl font-black text-slate-900 dark:text-white tracking-tight">{selectedLocation.score}<span className="text-2xl text-slate-400 dark:text-slate-500 font-medium">/100</span></span>
                                <div className="flex items-center gap-1.5 bg-emerald-50 text-emerald-600 px-3 py-1.5 rounded-xl border border-emerald-100/50">
                                    <TrendingUp size={16} strokeWidth={2.5} />
                                    <span className="font-bold text-sm tracking-tight">{selectedLocation.trend}</span>
                                </div>
                            </div>
                            <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden mb-6">
                                <div className={`h-full rounded-full ${barColor}`} style={{ width: `${selectedLocation.score}%` }}></div>
                            </div>

                            <div className="space-y-4 pt-6 border-t border-slate-100 dark:border-slate-700">
                                <div className="flex justify-between items-center">
                                    <span className="text-slate-500 dark:text-slate-400 font-medium">Responses ({activeFilter.toLowerCase()})</span>
                                    <span className="font-bold text-slate-900 dark:text-white text-lg">{selectedLocation.responses}</span>
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="text-slate-500 dark:text-slate-400 font-medium">Avg Wait Time</span>
                                    <span className="font-bold text-slate-900 dark:text-white text-lg">{selectedLocation.waitTime}</span>
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="text-slate-500 dark:text-slate-400 font-medium">Active Terminals</span>
                                    <div className="flex gap-1.5">
                                        {[...Array(5)].map((_, i) => (
                                            <div key={i} className={`w-3 h-8 rounded-full ${i < selectedLocation.activeTerminals ? 'bg-blue-500' : 'bg-slate-100 dark:bg-slate-700'}`}></div>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            {/* Pairing Button */}
                            <button
                                onClick={() => handleGeneratePairingCode(selectedLocation.id)}
                                disabled={isGeneratingCode}
                                className="w-full mt-8 flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 dark:bg-slate-700 dark:hover:bg-slate-600 text-white font-bold py-3.5 px-4 rounded-xl transition-all disabled:opacity-50"
                            >
                                {isGeneratingCode ? <Loader2 className="animate-spin" size={18} /> : <Smartphone size={18} />}
                                Pair New Kiosk Terminal
                            </button>

                        </div>

                    </div>

                    {/* Right Column: Recent Feedback */}
                    <div className="lg:col-span-2">
                        <div className="bg-white dark:bg-slate-800 rounded-3xl p-8 shadow-sm border border-slate-100 dark:border-slate-700 h-full transition-colors duration-300">
                            <div className="flex justify-between items-center mb-8">
                                <h3 className="text-xl font-bold text-slate-900 dark:text-white">Recent Terminal Activity</h3>
                                <button className="text-blue-600 font-bold text-sm hover:underline">View All</button>
                            </div>

                            <div className="space-y-4">
                                {[('T-01')].map((activity, i) => ( // simplified mock
                                    <div key={i} className="group flex items-start gap-4 p-4 rounded-2xl hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors border border-transparent hover:border-slate-100 dark:hover:border-slate-600">
                                        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 bg-slate-100 dark:bg-slate-700 text-slate-400`}>
                                            <Smile size={24} strokeWidth={2} className="opacity-80" />
                                        </div>
                                        <div className="flex-1 min-w-0 pt-1">
                                            <div className="flex items-center justify-between mb-1">
                                                <div className="flex items-center gap-2">
                                                    <span className="font-bold text-slate-900 dark:text-slate-100">Activity</span>
                                                    <span className="text-xs text-slate-500 dark:text-slate-400 font-medium px-2 py-0.5 bg-slate-100 dark:bg-slate-800 rounded-md">Terminal {activity}</span>
                                                </div>
                                                <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Just now</span>
                                            </div>
                                            <p className="text-sm text-slate-600 dark:text-slate-300">"Great experience."</p>

                                            <div className="mt-3 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                                <button className="text-xs font-bold text-blue-600 bg-blue-50 dark:bg-blue-900/30 hover:bg-blue-100 dark:hover:bg-blue-900/50 px-3 py-1.5 rounded-lg transition-colors">Reply</button>
                                                <button className="text-xs font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 px-3 py-1.5 rounded-lg transition-colors">Details</button>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Pairing Code Modal */}
                {pairingCode && (
                    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                        <div className="bg-white dark:bg-slate-800 rounded-3xl p-8 max-w-sm w-full mx-auto shadow-2xl animate-in zoom-in-95 border border-transparent dark:border-slate-700">
                            <div className="flex justify-between items-center mb-2">
                                <h3 className="text-xl font-bold text-slate-900 dark:text-white">Terminal Pairing Code</h3>
                                <button onClick={() => { setPairingCode(null); setCopied(false); }} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300">
                                    <X size={20} />
                                </button>
                            </div>
                            <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">Enter this 6-digit PIN on the new tablet to link it to {selectedLocation.name}. Valid for 15 minutes.</p>

                            <div className="bg-slate-100 dark:bg-slate-900 rounded-xl p-6 flex flex-col items-center justify-center mb-6 border border-slate-200 dark:border-slate-700">
                                <span className="text-4xl font-mono tracking-[0.25em] font-extrabold text-slate-900 dark:text-white mb-4">
                                    {pairingCode}
                                </span>
                                <button
                                    onClick={() => {
                                        navigator.clipboard.writeText(pairingCode);
                                        setCopied(true);
                                        setTimeout(() => setCopied(false), 2000);
                                    }}
                                    className="flex items-center gap-2 text-sm font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/30 px-4 py-2 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors"
                                >
                                    {copied ? <Check size={16} /> : <Copy size={16} />}
                                    {copied ? 'Copied to clipboard' : 'Copy Code'}
                                </button>
                            </div>

                            <button
                                onClick={() => { setPairingCode(null); setCopied(false); }}
                                className="w-full py-3 bg-slate-900 dark:bg-slate-700 text-white font-bold rounded-xl hover:bg-slate-800 dark:hover:bg-slate-600 transition-colors"
                            >
                                Done
                            </button>
                        </div>
                    </div>
                )}

            </div>
        );
    }

    return (
        <div className="max-w-7xl mx-auto w-full animate-in fade-in slide-in-from-bottom-4 space-y-6">

            {/* Toolbar */}
            <div className="flex flex-col md:flex-row gap-4 justify-between items-center bg-white dark:bg-slate-800 p-4 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 transition-colors duration-300">

                {/* Search */}
                <div className="flex items-center w-full md:max-w-md border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden focus-within:ring-4 focus-within:ring-blue-500/10 focus-within:border-blue-500 transition-all bg-slate-50 dark:bg-slate-900">
                    <div className="pl-4 text-slate-400 dark:text-slate-500">
                        <Search size={18} />
                    </div>
                    <input
                        type="text"
                        placeholder="Search branches by name or ID..."
                        className="w-full px-3 py-2.5 outline-none bg-transparent font-medium text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                </div>

                {/* Filters */}
                <div className="flex items-center gap-3 w-full md:w-auto overflow-x-auto pb-2 md:pb-0">
                    <div className="flex items-center gap-2 text-slate-500 mr-2 shrink-0">
                        <Filter size={16} />
                        <span className="text-sm font-bold">Status:</span>
                    </div>
                    {['ALL', 'HEALTHY', 'WARNING', 'CRITICAL'].map(status => (
                        <button
                            key={status}
                            onClick={() => setStatusFilter(status)}
                            className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all shrink-0 ${statusFilter === status
                                ? 'bg-slate-800 dark:bg-slate-600 text-white shadow-md'
                                : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600'
                                }`}
                        >
                            {status}
                        </button>
                    ))}
                </div>
            </div>

            {/* Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredLocations.map(location => {

                    const isHealthy = location.health === 'HEALTHY';
                    const isWarning = location.health === 'WARNING';

                    const colorClasses = isHealthy ? 'text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/30 border-emerald-100 dark:border-emerald-800/50' :
                        isWarning ? 'text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/30 border-amber-100 dark:border-amber-800/50' :
                            'text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-900/30 border-rose-100 dark:border-rose-800/50';

                    const barColor = isHealthy ? 'bg-emerald-500' :
                        isWarning ? 'bg-amber-500' :
                            'bg-rose-500';

                    const isPositiveTrend = location.trend.startsWith('+');

                    return (
                        <div key={location.id} className="bg-white dark:bg-slate-800 rounded-3xl p-6 shadow-sm border border-slate-100 dark:border-slate-700 hover:shadow-xl hover:-translate-y-1 dark:hover:border-slate-600 transition-all duration-300 relative group flex flex-col cursor-pointer" onClick={() => setSelectedLocation(location)}>

                            <div className="absolute top-6 right-6" ref={openMenuId === location.id ? menuRef : null}>
                                <button
                                    className="text-slate-400 hover:text-slate-900 dark:hover:text-white opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700"
                                    onClick={(e) => { e.stopPropagation(); setOpenMenuId(openMenuId === location.id ? null : location.id); }}
                                >
                                    <MoreVertical size={20} />
                                </button>
                                {openMenuId === location.id && (
                                    <div className="absolute right-0 top-8 w-44 bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-slate-100 dark:border-slate-700 py-1 z-50 animate-in fade-in slide-in-from-top-2">
                                        <button
                                            onClick={(e) => { e.stopPropagation(); handleDeleteLocation(location.id); }}
                                            disabled={deletingId === location.id}
                                            className="w-full flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/20 transition-colors disabled:opacity-50"
                                        >
                                            {deletingId === location.id ? <Loader2 className="animate-spin" size={16} /> : <Trash2 size={16} />}
                                            Delete Location
                                        </button>
                                    </div>
                                )}
                            </div>

                            <div className="flex items-start gap-4 mb-6">
                                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border ${colorClasses}`}>
                                    <MapPin size={24} />
                                </div>
                                <div className="pt-1">
                                    <div className="flex items-center gap-2 mb-1">
                                        <h3 className="font-bold text-slate-900 dark:text-white text-lg leading-tight">{location.name}</h3>
                                        <span className={`px-2 py-0.5 text-[10px] font-extrabold uppercase rounded-md tracking-wide ${colorClasses}`}>
                                            {location.health}
                                        </span>
                                    </div>
                                    <span className="font-mono text-xs text-slate-500 dark:text-slate-400 font-medium bg-slate-100 dark:bg-slate-700 px-2 py-0.5 rounded-md">ID: {location.code}</span>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4 mb-6">
                                <div className="bg-slate-50 dark:bg-slate-700/50 rounded-2xl p-4 border border-slate-100 dark:border-slate-600 group-hover:bg-white dark:group-hover:bg-slate-700 group-hover:border-slate-200 dark:group-hover:border-slate-500 transition-colors">
                                    <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 mb-1.5">
                                        <MessageSquare size={14} />
                                        <span className="text-xs font-bold uppercase tracking-wider">Responses</span>
                                    </div>
                                    <p className="text-xl font-bold text-slate-900 dark:text-white">{location.responses}</p>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-1 uppercase text-[10px]">{activeFilter}</p>
                                </div>

                                <div className="bg-slate-50 dark:bg-slate-700/50 rounded-2xl p-4 border border-slate-100 dark:border-slate-600 group-hover:bg-white dark:group-hover:bg-slate-700 group-hover:border-slate-200 dark:group-hover:border-slate-500 transition-colors">
                                    <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 mb-1.5">
                                        <Clock size={14} />
                                        <span className="text-xs font-bold uppercase tracking-wider">Avg Wait</span>
                                    </div>
                                    <p className="text-xl font-bold text-slate-900 dark:text-white">{location.waitTime}</p>
                                    <p className="flex items-center gap-1 text-xs font-bold mt-1">
                                        {isPositiveTrend ?
                                            <><TrendingUp size={12} className="text-emerald-500" /> <span className="text-emerald-600">{location.trend}</span></> :
                                            <><TrendingDown size={12} className="text-rose-500" /> <span className="text-rose-600">{location.trend}</span></>
                                        }
                                    </p>
                                </div>
                            </div>

                            <div className="mt-auto">
                                <div className="flex justify-between items-end mb-2">
                                    <span className="text-sm font-bold text-slate-500 dark:text-slate-400">CSAT Health Score</span>
                                    <span className="text-2xl font-black text-slate-900 dark:text-white">{location.score}<span className="text-base text-slate-500 dark:text-slate-400 font-medium">/100</span></span>
                                </div>
                                <div className="h-2 w-full bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                                    <div className={`h-full rounded-full ${barColor}`} style={{ width: `${location.score}%` }}></div>
                                </div>
                                <div className="mt-4 flex justify-between items-center text-xs font-bold text-slate-500 dark:text-slate-400">
                                    <span>Terminals: {location.activeTerminals} Active</span>
                                    <button className="text-blue-600 dark:text-blue-400 font-bold px-3 py-1.5 rounded-lg group-hover:bg-blue-50 dark:group-hover:bg-blue-900/30 transition-colors pointer-events-none">View Details →</button>
                                </div>
                            </div>

                        </div>
                    );
                })}
            </div>

            {/* Empty State: No Locations in Database */}
            {locations.length === 0 && !isLoading && (
                <EmptyState
                    title="No Branches Available"
                    description="You haven't setup any physical locations yet. Start by adding your first branch to connect a Kiosk terminal."
                    icon={<MapPin size={32} />}
                    actionLabel="Add New Location"
                    onAction={onAddLocation || (() => { })}
                />
            )}

            {/* Empty State: Filter Returned Zero Results */}
            {locations.length > 0 && filteredLocations.length === 0 && !isLoading && (
                <EmptyState
                    title="No branches found"
                    description="We couldn't find any locations matching your current search or filters. Try adjusting your criteria."
                    icon={<Search size={32} />}
                    actionLabel="Clear Filters"
                    onAction={() => {
                        setSearchQuery('');
                        setStatusFilter('ALL');
                    }}
                />
            )}

        </div>
    );
}
