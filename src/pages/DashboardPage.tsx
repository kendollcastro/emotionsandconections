import { useState, useEffect } from 'react';
import { LayoutDashboard, Users, Settings, Bell, Calendar, MapPin, Smile, X, Search, ChevronLeft, ChevronRight, Moon, Sun, Download, LogOut, Shield } from 'lucide-react';
import AnalyticsTab from '../components/AnalyticsTab';
import LocationsTab from '../components/LocationsTab';
import SettingsTab from '../components/dashboard/SettingsTab';
import HomeTab from '../components/dashboard/HomeTab';
import { exportToCSV, generatePDFReport } from '../utils/exportUtils';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { useRealtime } from '../contexts/RealtimeContext';
import { useNavigate } from 'react-router-dom';

const TABS = [
    { id: 'Home', icon: LayoutDashboard },
    { id: 'Analytics', icon: Users },
    { id: 'Locations', icon: MapPin },
    { id: 'Settings', icon: Settings },
];

const FILTERS = ['Today', 'Yesterday', 'Last 7 Days'];



export default function DashboardPage() {
    const { user, companyId } = useAuth();
    const { lastFeedback } = useRealtime();
    const navigate = useNavigate();

    const [feedbackToast, setFeedbackToast] = useState(false);

    // Show toast on new feedback
    useEffect(() => {
        if (lastFeedback) {
            setFeedbackToast(true);
            const timer = setTimeout(() => setFeedbackToast(false), 3000);
            return () => clearTimeout(timer);
        }
    }, [lastFeedback]);

    const [activeTab, setActiveTab] = useState('Home');
    const [activeFilter, setActiveFilter] = useState('Today');
    const [showNotifications, setShowNotifications] = useState(false);
    const [showAddLocation, setShowAddLocation] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [showExportMenu, setShowExportMenu] = useState(false);
    const [isAddingLocation, setIsAddingLocation] = useState(false);
    const [newLocationName, setNewLocationName] = useState('');
    const [newLocationCode, setNewLocationCode] = useState('');
    const [newLocationTerminals, setNewLocationTerminals] = useState<number>(1);
    const [isDarkMode, setIsDarkMode] = useState(false);
    const [showDatePicker, setShowDatePicker] = useState(false);
    const [tempDateRange] = useState('Last 7 Days');

    // Apply dark mode to document
    useEffect(() => {
        if (isDarkMode) {
            document.documentElement.classList.add('dark');
        } else {
            document.documentElement.classList.remove('dark');
        }
    }, [isDarkMode]);

    // Simulate network request for data fetching
    useEffect(() => {
        setIsLoading(true);
        const timer = setTimeout(() => {
            setIsLoading(false);
        }, 1500);
        return () => clearTimeout(timer);
    }, [activeTab, activeFilter]);

    const handleExportCSV = () => {
        const mockData = [
            { Date: '2026-09-12', Branch: 'Downtown Hub', CSAT: '92%', Responses: 2400, Sentiment: 'Healthy' },
            { Date: '2026-09-12', Branch: 'Westside Mall', CSAT: '74%', Responses: 1100, Sentiment: 'Warning' },
            { Date: '2026-09-12', Branch: 'Airport Express', CSAT: '48%', Responses: 540, Sentiment: 'Critical' }
        ];
        exportToCSV(mockData, `PulseBI_Export_${activeFilter.replace(/\s+/g, '_')}`);
        setShowExportMenu(false);
    };

    const handleExportPDF = () => {
        const mockData = [
            { Date: '2026-09-12', Branch: 'Downtown Hub', CSAT: '92%', Responses: 2400, Sentiment: 'Healthy' },
            { Date: '2026-09-12', Branch: 'Westside Mall', CSAT: '74%', Responses: 1100, Sentiment: 'Warning' },
            { Date: '2026-09-12', Branch: 'Airport Express', CSAT: '48%', Responses: 540, Sentiment: 'Critical' }
        ];
        generatePDFReport(mockData, `Pulse BI - ${activeTab} Report (${activeFilter})`, `PulseBI_Report_${activeFilter.replace(/\s+/g, '_')}`);
        setShowExportMenu(false);
    };

    const handleAddLocation = async () => {
        if (!newLocationName.trim() || !user) return;
        setIsAddingLocation(true);
        try {
            let activeCompanyId = companyId;

            // Auto-heal if database was wiped after user account was created
            if (!activeCompanyId) {
                const { data: newComp, error: compErr } = await supabase.from('companies').insert([{
                    name: 'My Company',
                    owner_id: user.id
                }]).select().single();
                if (compErr) throw compErr;
                activeCompanyId = newComp.id;
            }

            if (!activeCompanyId) throw new Error("No company found.");

            const { error } = await supabase.from('locations').insert([{
                company_id: activeCompanyId,
                name: newLocationName.trim(),
                address: newLocationCode.trim() || undefined
            }]);

            if (error) throw error;

            setShowAddLocation(false);
            setNewLocationName('');
            setNewLocationCode('');
            setNewLocationTerminals(1);

            // Force re-render of locations tab
            setActiveFilter(prev => prev === 'Today' ? 'Today ' : 'Today');

            // Hard reload to update AuthContext companyId across the app if it was just created
            if (!companyId) window.location.reload();

        } catch (err) {
            console.error("Error adding location:", err);
            alert("Failed to add location.");
        } finally {
            setIsAddingLocation(false);
        }
    };

    const handleLogout = async () => {
        await supabase.auth.signOut();
        navigate('/login');
    };

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex font-sans transition-colors duration-300 text-slate-900 dark:text-slate-100">
            {/* Sidebar */}
            <aside className="w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col transition-colors duration-300">
                <div className="p-6 flex items-center gap-2 mb-6 text-blue-600 font-bold text-2xl tracking-tight">
                    <div className="w-8 h-8 rounded-lg bg-blue-600 grid place-items-center">
                        <span className="text-white text-sm">CX</span>
                    </div>
                    Pulse BI
                </div>

                <nav className="flex-1 px-4 space-y-2">
                    {TABS.map((tab) => {
                        const Icon = tab.icon;
                        const isActive = activeTab === tab.id;
                        return (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-colors ${isActive
                                    ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400'
                                    : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-200'
                                    }`}
                            >
                                <Icon size={20} />
                                {tab.id}
                            </button>
                        );
                    })}

                    {/* Admin link - only visible for admin users */}
                    {(() => {
                        const adminEmail = import.meta.env.VITE_ADMIN_EMAIL;
                        const isAdmin = adminEmail ? user?.email === adminEmail : true;
                        if (!isAdmin) return null;
                        return (
                            <button
                                onClick={() => navigate('/admin')}
                                className="w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-colors text-rose-500 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/20 mt-4 border-t border-slate-200 dark:border-slate-800 pt-4"
                            >
                                <Shield size={20} />
                                Admin Panel
                            </button>
                        );
                    })()}
                </nav>

                <div className="p-4 border-t border-slate-200 dark:border-slate-800 transition-colors duration-300">
                    <div className="flex items-center gap-3 px-4 py-3 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-xl transition-colors">
                        <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center text-emerald-700 dark:text-emerald-400 font-bold text-sm shrink-0">
                            {user?.email?.charAt(0).toUpperCase() || 'U'}
                        </div>
                        <div className="flex flex-col text-left overflow-hidden">
                            <span className="text-sm font-bold text-slate-900 dark:text-white truncate" title={user?.email || ''}>
                                {user?.email || 'User'}
                            </span>
                            <span className="text-xs text-slate-500 dark:text-slate-400">Account Owner</span>
                        </div>
                    </div>
                    {/* Logout Button */}
                    <button
                        onClick={handleLogout}
                        className="w-full mt-2 flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/20 rounded-lg transition-colors"
                    >
                        <LogOut size={16} />
                        Sign Out
                    </button>
                </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 flex flex-col overflow-hidden relative">
                {/* Header */}
                <header className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-8 py-5 flex justify-between items-center z-10 transition-colors duration-300">
                    <div>
                        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                            {activeTab === 'Home' ? 'Customer Analytics' : activeTab}
                        </h1>
                        <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
                            {activeTab === 'Home' ? 'Real-time performance across all branches' : `Manage your ${activeTab.toLowerCase()} settings and views`}
                        </p>
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="relative">
                            <button
                                onClick={() => setShowExportMenu(!showExportMenu)}
                                className={`p-2 rounded-full transition-colors mr-2 ${showExportMenu ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white' : 'text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'}`}
                            >
                                <Download size={20} />
                            </button>
                            {showExportMenu && (
                                <div className="absolute right-0 mt-3 w-48 bg-white dark:bg-slate-800 rounded-2xl shadow-xl border border-slate-100 dark:border-slate-700 py-2 z-50 animate-in fade-in slide-in-from-top-2">
                                    <button
                                        onClick={handleExportCSV}
                                        className="w-full text-left px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                                    >
                                        Download CSV
                                    </button>
                                    <button
                                        onClick={handleExportPDF}
                                        className="w-full text-left px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                                    >
                                        Download PDF Report
                                    </button>
                                </div>
                            )}
                        </div>
                        <button
                            onClick={() => setIsDarkMode(!isDarkMode)}
                            className="p-2 rounded-full transition-colors text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 mr-2"
                        >
                            {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
                        </button>
                        <div className="flex bg-slate-100 dark:bg-slate-800 p-1 mb-0 rounded-xl transition-colors">
                            {FILTERS.map(filter => (
                                <button
                                    key={filter}
                                    onClick={() => setActiveFilter(filter)}
                                    className={`px-4 py-1.5 font-medium rounded-lg text-sm transition-colors ${activeFilter === filter
                                        ? 'bg-blue-600 text-white shadow-sm'
                                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                                        }`}
                                >
                                    {filter}
                                </button>
                            ))}
                        </div>

                        <div className="relative">
                            <button
                                className={`flex items-center gap-2 px-4 py-2 border rounded-xl font-medium text-sm transition-colors ${activeFilter !== 'Today' && activeFilter !== 'Yesterday' && activeFilter !== 'Last 7 Days'
                                    ? 'bg-blue-50 border-blue-200 text-blue-700'
                                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                                    }`}
                                onClick={() => setShowDatePicker(!showDatePicker)}
                            >
                                <Calendar size={16} />
                                {activeFilter !== 'Today' && activeFilter !== 'Yesterday' && activeFilter !== 'Last 7 Days' ? activeFilter : 'Custom Range'}
                            </button>

                            {/* Custom Range DatePicker Popover */}
                            {showDatePicker && (
                                <div className="absolute top-12 right-0 bg-white dark:bg-slate-800 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 w-[640px] z-50 animate-in fade-in slide-in-from-top-2 overflow-hidden flex">
                                    {/* Left Column (Presets) */}
                                    <div className="w-48 bg-slate-50 dark:bg-slate-900/80 border-r border-slate-100 dark:border-slate-700/50 p-4 space-y-1">
                                        <p className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-3 px-3">Shortcuts</p>
                                        {['Last 7 Days', 'Last 30 Days', 'This Month', 'Last Month', 'Year to Date'].map(preset => (
                                            <button key={preset} className="w-full text-left px-3 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 hover:text-blue-600 dark:hover:text-blue-400 rounded-lg transition-colors">
                                                {preset}
                                            </button>
                                        ))}
                                    </div>

                                    {/* Right Column (Calendars) */}
                                    <div className="flex-1 p-6">
                                        <div className="flex gap-6 mb-6">
                                            {/* Calendar 1 */}
                                            <div className="flex-1">
                                                <div className="flex justify-between items-center mb-4">
                                                    <button className="p-1 text-slate-400 dark:text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors"><ChevronLeft size={16} /></button>
                                                    <span className="font-bold text-slate-900 dark:text-white text-sm">September 2026</span>
                                                    <div className="w-6"></div> {/* Spacer */}
                                                </div>
                                                <div className="grid grid-cols-7 gap-1 text-center text-xs font-bold text-slate-400 dark:text-slate-500 mb-2">
                                                    <div>Su</div><div>Mo</div><div>Tu</div><div>We</div><div>Th</div><div>Fr</div><div>Sa</div>
                                                </div>
                                                <div className="grid grid-cols-7 gap-1 text-center text-sm font-medium text-slate-700 dark:text-slate-300">
                                                    {/* Mock days */}
                                                    <div className="py-1.5 text-slate-300 dark:text-slate-600">30</div>
                                                    <div className="py-1.5 text-slate-300 dark:text-slate-600">31</div>
                                                    {[...Array(10)].map((_, i) => <div key={i} className="py-1.5 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg cursor-pointer">{i + 1}</div>)}
                                                    <div className="py-1.5 bg-blue-600 text-white font-bold rounded-lg shadow-sm">12</div>
                                                    {[...Array(17)].map((_, i) => <div key={i} className="py-1.5 bg-blue-50 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300 rounded-lg cursor-pointer">{i + 13}</div>)}
                                                </div>
                                            </div>

                                            {/* Calendar 2 */}
                                            <div className="flex-1">
                                                <div className="flex justify-between items-center mb-4">
                                                    <div className="w-6"></div> {/* Spacer */}
                                                    <span className="font-bold text-slate-900 dark:text-white text-sm">October 2026</span>
                                                    <button className="p-1 text-slate-400 dark:text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors"><ChevronRight size={16} /></button>
                                                </div>
                                                <div className="grid grid-cols-7 gap-1 text-center text-xs font-bold text-slate-400 dark:text-slate-500 mb-2">
                                                    <div>Su</div><div>Mo</div><div>Tu</div><div>We</div><div>Th</div><div>Fr</div><div>Sa</div>
                                                </div>
                                                <div className="grid grid-cols-7 gap-1 text-center text-sm font-medium text-slate-700 dark:text-slate-300">
                                                    {/* Mock days */}
                                                    {[...Array(23)].map((_, i) => <div key={i} className="py-1.5 bg-blue-50 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300 rounded-lg cursor-pointer">{i + 1}</div>)}
                                                    <div className="py-1.5 bg-blue-600 text-white font-bold rounded-lg shadow-sm">24</div>
                                                    {[...Array(7)].map((_, i) => <div key={i} className="py-1.5 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg cursor-pointer">{i + 25}</div>)}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex justify-between items-center pt-4 border-t border-slate-100 dark:border-slate-700/50">
                                            <div className="text-sm font-bold text-slate-900 dark:text-white">
                                                Selected: <span className="text-blue-600 font-normal">Sep 12, 2026 - Oct 24, 2026</span>
                                            </div>
                                            <div className="flex gap-2">
                                                <button
                                                    onClick={() => setShowDatePicker(false)}
                                                    className="px-4 py-2 text-sm font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl transition-colors"
                                                >
                                                    Cancel
                                                </button>
                                                <button
                                                    onClick={() => {
                                                        setActiveFilter(tempDateRange);
                                                        setShowDatePicker(false);
                                                    }}
                                                    className="px-4 py-2 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-md transition-colors"
                                                >
                                                    Apply Range
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="w-px h-8 bg-slate-200 mx-2"></div>

                        <div className="relative">
                            <button
                                onClick={() => setShowNotifications(!showNotifications)}
                                className={`p-2 rounded-full transition-colors ${showNotifications ? 'bg-slate-100 text-slate-900' : 'text-slate-400 hover:bg-slate-100'
                                    }`}
                            >
                                <Bell size={20} />
                                <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-rose-500 border-2 border-white rounded-full"></span>
                            </button>

                            {/* Notifications Dropdown */}
                            {showNotifications && (
                                <div className="absolute right-0 mt-3 w-80 bg-white rounded-2xl shadow-xl border border-slate-100 py-4 z-50 animate-in fade-in slide-in-from-top-2">
                                    <div className="px-4 pb-3 border-b border-slate-100 flex justify-between items-center">
                                        <h3 className="font-bold text-slate-900">Notifications</h3>
                                        <button className="text-xs font-bold text-blue-600 hover:text-blue-700">Mark all read</button>
                                    </div>
                                    <div className="p-2 flex flex-col gap-1 max-h-64 overflow-y-auto">
                                        <a href="#" className="flex gap-3 p-3 hover:bg-slate-50 rounded-xl transition-colors">
                                            <div className="w-8 h-8 rounded-full bg-rose-50 text-rose-500 flex items-center justify-center shrink-0">
                                                <Smile size={14} className="opacity-50" />
                                            </div>
                                            <div>
                                                <p className="text-sm text-slate-800"><span className="font-bold">Airport Express</span> received 3 negative reviews in the last hour.</p>
                                                <span className="text-xs text-slate-400">10 mins ago</span>
                                            </div>
                                        </a>
                                        <a href="#" className="flex gap-3 p-3 hover:bg-slate-50 rounded-xl transition-colors">
                                            <div className="w-8 h-8 rounded-full bg-emerald-50 text-emerald-500 flex items-center justify-center shrink-0">
                                                <Smile size={14} />
                                            </div>
                                            <div>
                                                <p className="text-sm text-slate-800"><span className="font-bold">Downtown Hub</span> just surpassed 90% CSAT!</p>
                                                <span className="text-xs text-slate-400">2 hours ago</span>
                                            </div>
                                        </a>
                                    </div>
                                </div>
                            )}
                        </div>
                        <div className="w-px h-8 bg-slate-200 mx-2"></div>
                        <button
                            onClick={() => navigate('/admin')}
                            className="flex items-center gap-2 px-4 py-2 text-sm font-bold text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-xl transition-colors border border-blue-200 dark:border-blue-800"
                        >
                            <Shield size={16} />
                            Super Admin
                        </button>
                    </div>
                </header>

                {/* Scrollable Dashboard Content */}
                <div className="flex-1 overflow-auto p-8" onClick={() => showNotifications && setShowNotifications(false)}>
                    {activeTab === 'Home' ? (
                        <HomeTab
                            isLoading={isLoading}
                            activeFilter={activeFilter}
                            setShowAddLocation={setShowAddLocation}
                        />
                    ) : activeTab === 'Settings' ? (
                        <SettingsTab />
                    ) : activeTab === 'Analytics' ? (
                        <AnalyticsTab activeFilter={activeFilter} />
                    ) : activeTab === 'Locations' ? (
                        <LocationsTab activeFilter={activeFilter} onAddLocation={() => setShowAddLocation(true)} />
                    ) : (
                        /* Fallback View */
                        <div className="flex-1 w-full h-full flex flex-col items-center justify-center text-slate-400 animate-in fade-in slide-in-from-bottom-4">
                            <h2 className="text-2xl font-bold text-slate-800 dark:text-white mb-2">{activeTab} View</h2>
                            <p className="text-slate-500 max-w-sm text-center">Module not found.</p>
                            <button onClick={() => setActiveTab('Home')} className="mt-6 px-6 py-2.5 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 font-bold rounded-xl hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors">
                                Back to Dashboard
                            </button>
                        </div>
                    )}
                </div>

                {/* Add Location Modal */}
                {showAddLocation && (
                    <div className="fixed inset-0 bg-slate-900/40 dark:bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in">
                        <div className="bg-white dark:bg-slate-800 rounded-3xl p-8 max-w-md w-full shadow-2xl animate-in zoom-in-95">
                            <div className="flex justify-between items-center mb-6">
                                <h2 className="text-xl font-bold text-slate-900 dark:text-white">Add New Branch</h2>
                                <button
                                    onClick={() => setShowAddLocation(false)}
                                    className="p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full transition-colors"
                                >
                                    <X size={20} />
                                </button>
                            </div>

                            <div className="space-y-4">
                                <div>
                                    <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-1.5">Branch Name</label>
                                    <input
                                        type="text"
                                        placeholder="e.g. Times Square Flagship"
                                        className="w-full px-4 py-2.5 bg-white dark:bg-slate-900/50 rounded-xl border border-slate-200 dark:border-slate-700/50 text-slate-900 dark:text-white focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 outline-none transition-all placeholder:text-slate-400 dark:placeholder:text-slate-500 font-medium"
                                        value={newLocationName}
                                        onChange={(e) => setNewLocationName(e.target.value)}
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-1.5">Location ID / Code</label>
                                    <input
                                        type="text"
                                        placeholder="e.g. NYC-001"
                                        className="w-full px-4 py-2.5 bg-white dark:bg-slate-900/50 rounded-xl border border-slate-200 dark:border-slate-700/50 text-slate-900 dark:text-white focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 outline-none transition-all placeholder:text-slate-400 dark:placeholder:text-slate-500 font-medium uppercase"
                                        value={newLocationCode}
                                        onChange={(e) => setNewLocationCode(e.target.value)}
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-1.5">Assign Terminals</label>
                                    <div className="flex bg-white dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700/50 rounded-xl overflow-hidden focus-within:ring-4 focus-within:ring-blue-500/10 focus-within:border-blue-500 transition-all">
                                        <div className="px-3 bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 flex items-center border-r border-slate-200 dark:border-slate-700/50">
                                            <Search size={16} />
                                        </div>
                                        <input
                                            type="number"
                                            min="1"
                                            max="10"
                                            placeholder="Number of kiosks"
                                            className="w-full px-4 py-2.5 bg-transparent outline-none font-medium text-slate-700 dark:text-white"
                                            value={newLocationTerminals}
                                            onChange={(e) => setNewLocationTerminals(parseInt(e.target.value) || 1)}
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="flex justify-end gap-3 mt-8">
                                <button
                                    onClick={() => setShowAddLocation(false)}
                                    className="px-5 py-2.5 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-300 font-bold rounded-xl transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handleAddLocation}
                                    disabled={!newLocationName.trim() || isAddingLocation}
                                    className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-md shadow-blue-600/20 transition-all hover:shadow-lg hover:shadow-blue-600/30 active:scale-95 disabled:opacity-50"
                                >
                                    {isAddingLocation ? 'Creating...' : 'Create Branch'}
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </main>

            {/* Realtime Feedback Toast */}
            {feedbackToast && lastFeedback && (
                <div className="fixed bottom-6 right-6 z-50 animate-in slide-in-from-bottom-4 fade-in">
                    <div className="bg-emerald-600 text-white px-6 py-4 rounded-2xl shadow-xl flex items-center gap-3">
                        <div className="w-3 h-3 bg-white rounded-full animate-pulse"></div>
                        <span className="font-bold text-sm">New feedback received! Score: {lastFeedback.rating_score}/5</span>
                    </div>
                </div>
            )}
        </div>
    );
}
