import { useState, useEffect, useCallback } from 'react';
import { Search, Bell, HelpCircle, Shield, Briefcase, BarChart2, Settings, LifeBuoy, Plus, BriefcaseBusiness, MessageSquareQuote, LayoutDashboard, X, Globe, Save, CheckCircle2, AlertCircle, LogOut, Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer } from 'recharts';
import CustomerTable from '../components/CustomerTable';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { useNavigate } from 'react-router-dom';

export default function AdminPage() {
    const { t, i18n } = useTranslation();
    const [activeTab, setActiveTab] = useState('Overview');
    const [showNewCompany, setShowNewCompany] = useState(false);
    const [showNotifications, setShowNotifications] = useState(false);
    const [showLangMenu, setShowLangMenu] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [showSearch, setShowSearch] = useState(false);

    // Real KPI data
    const [totalCompanies, setTotalCompanies] = useState(0);
    const [totalFeedback, setTotalFeedback] = useState(0);
    const [isLoadingKpis, setIsLoadingKpis] = useState(true);

    const { user } = useAuth();
    const navigate = useNavigate();

    const changeLanguage = (lng: string) => {
        i18n.changeLanguage(lng);
        setShowLangMenu(false);
    };

    const fetchKpis = useCallback(async () => {
        setIsLoadingKpis(true);
        try {
            // Total companies
            const { count: compCount } = await supabase
                .from('companies')
                .select('id', { count: 'exact', head: true });

            setTotalCompanies(compCount || 0);

            // Total feedback
            const { count: fbCount } = await supabase
                .from('feedback')
                .select('id', { count: 'exact', head: true });

            setTotalFeedback(fbCount || 0);
        } catch (err) {
            console.error("Admin KPI fetch error:", err);
        } finally {
            setIsLoadingKpis(false);
        }
    }, []);

    useEffect(() => {
        fetchKpis();
    }, [fetchKpis]);

    return (
        <div className="min-h-screen flex font-sans bg-slate-50">
            {/* Dark Sidebar */}
            <aside className="w-64 bg-[#0f172a] text-slate-300 flex flex-col h-screen sticky top-0">
                <div className="p-6 flex items-center gap-3 mb-4">
                    <div className="w-8 h-8 rounded-lg bg-blue-600 grid place-items-center text-white">
                        <Shield size={18} />
                    </div>
                    <div className="flex flex-col">
                        <span className="text-white font-bold text-lg leading-tight tracking-tight">SuperAdmin</span>
                        <span className="text-[10px] text-slate-400 font-medium tracking-widest uppercase">Master Control</span>
                    </div>
                </div>

                <nav className="flex-1 px-4 space-y-1">
                    <button onClick={() => setActiveTab('Overview')} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-colors text-sm ${activeTab === 'Overview' ? 'bg-blue-600 text-white shadow-md' : 'hover:bg-slate-800 hover:text-white'}`}>
                        <LayoutDashboard size={18} />
                        {t('admin.nav_overview')}
                    </button>
                    <button onClick={() => setActiveTab('Companies')} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-colors text-sm ${activeTab === 'Companies' ? 'bg-blue-600 text-white shadow-md' : 'hover:bg-slate-800 hover:text-white'}`}>
                        <Briefcase size={18} />
                        {t('admin.nav_companies')}
                    </button>
                    <button onClick={() => setActiveTab('Analytics')} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-colors text-sm ${activeTab === 'Analytics' ? 'bg-blue-600 text-white shadow-md' : 'hover:bg-slate-800 hover:text-white'}`}>
                        <BarChart2 size={18} />
                        {t('admin.nav_analytics')}
                    </button>
                    <button onClick={() => setActiveTab('Settings')} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-colors text-sm mt-4 ${activeTab === 'Settings' ? 'bg-blue-600 text-white shadow-md' : 'hover:bg-slate-800 hover:text-white'}`}>
                        <Settings size={18} />
                        {t('admin.nav_settings')}
                    </button>
                    <button onClick={() => setActiveTab('Support')} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-colors text-sm ${activeTab === 'Support' ? 'bg-blue-600 text-white shadow-md' : 'hover:bg-slate-800 hover:text-white'}`}>
                        <LifeBuoy size={18} />
                        {t('admin.nav_support')}
                    </button>
                </nav>

                <div className="p-6">
                    <div className="bg-slate-800/50 rounded-2xl p-4 border border-slate-700/50">
                        <div className="flex justify-between items-center mb-2">
                            <span className="text-xs font-semibold text-slate-400">System Health</span>
                            <span className="text-xs font-bold text-emerald-400">99.3%</span>
                        </div>
                        <div className="h-1.5 w-full bg-slate-700 rounded-full overflow-hidden">
                            <div className="h-full bg-emerald-500 rounded-full" style={{ width: '99.3%' }}></div>
                        </div>
                        <div className="mt-2 text-[10px] text-slate-500 text-right">Uptime</div>
                    </div>
                </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 flex flex-col h-screen overflow-hidden">
                {/* Top Header */}
                <header className="bg-white border-b border-slate-200 px-8 py-4 flex justify-between items-center z-10 shrink-0 relative">
                    <div className="relative w-96">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                        <input
                            type="text"
                            placeholder="Global search for companies, transactions, logs..."
                            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all text-slate-700"
                            value={searchTerm}
                            onChange={(e) => {
                                setSearchTerm(e.target.value);
                                setShowSearch(true);
                            }}
                            onFocus={() => setShowSearch(true)}
                        />

                        {/* Search Results Dropdown */}
                        {showSearch && searchTerm.length > 0 && (
                            <>
                                <div className="fixed inset-0 z-40" onClick={() => setShowSearch(false)}></div>
                                <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden z-50 animate-in fade-in slide-in-from-top-2">
                                    <div className="p-2">
                                        <div className="px-3 py-2 text-xs font-bold text-slate-400 uppercase tracking-wider">Companies</div>
                                        <a href="#" className="flex items-center gap-3 px-3 py-2 hover:bg-slate-50 rounded-xl transition-colors">
                                            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-xs">AC</div>
                                            <div>
                                                <div className="text-sm font-bold text-slate-900">Acme Corp</div>
                                                <div className="text-xs text-slate-500">Enterprise Plan • 12 Locations</div>
                                            </div>
                                        </a>
                                        <div className="px-3 py-2 text-xs font-bold text-slate-400 uppercase tracking-wider mt-2">Terminals</div>
                                        <a href="#" className="flex items-center gap-3 px-3 py-2 hover:bg-slate-50 rounded-xl transition-colors">
                                            <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center">
                                                <LayoutDashboard size={14} />
                                            </div>
                                            <div>
                                                <div className="text-sm font-bold text-slate-900">Terminal #A-492</div>
                                                <div className="text-xs text-slate-500">Acme Corp • Seattle Downtown</div>
                                            </div>
                                        </a>
                                    </div>
                                    <div className="p-3 bg-slate-50 border-t border-slate-100 text-center">
                                        <button className="text-xs font-bold text-blue-600 hover:text-blue-700">View all results for "{searchTerm}"</button>
                                    </div>
                                </div>
                            </>
                        )}
                    </div>

                    <div className="flex items-center gap-4">
                        <div className="flex items-center gap-4 text-slate-400 relative">
                            {/* Language Switcher */}
                            <div className="relative">
                                <button
                                    onClick={() => setShowLangMenu(!showLangMenu)}
                                    className={`flex items-center gap-2 px-3 py-2 rounded-xl transition-colors ${showLangMenu ? 'bg-blue-50 text-blue-600' : 'hover:bg-slate-50 hover:text-slate-600'}`}
                                >
                                    <Globe size={18} />
                                    <span className="text-sm font-medium uppercase">{i18n.language.split('-')[0]}</span>
                                </button>

                                {showLangMenu && (
                                    <>
                                        <div className="fixed inset-0 z-40" onClick={() => setShowLangMenu(false)}></div>
                                        <div className="absolute top-full right-0 mt-2 w-40 bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden z-50 animate-in fade-in slide-in-from-top-2">
                                            <div className="py-2">
                                                <button
                                                    onClick={() => changeLanguage('en')}
                                                    className={`w-full text-left px-4 py-2.5 text-sm transition-colors ${i18n.language.startsWith('en') ? 'bg-blue-50 text-blue-700 font-bold' : 'text-slate-600 hover:bg-slate-50'}`}
                                                >
                                                    🇬🇧 English
                                                </button>
                                                <button
                                                    onClick={() => changeLanguage('es')}
                                                    className={`w-full text-left px-4 py-2.5 text-sm transition-colors ${i18n.language.startsWith('es') ? 'bg-blue-50 text-blue-700 font-bold' : 'text-slate-600 hover:bg-slate-50'}`}
                                                >
                                                    🇪🇸 Español
                                                </button>
                                            </div>
                                        </div>
                                    </>
                                )}
                            </div>

                            <button
                                onClick={() => setShowNotifications(!showNotifications)}
                                className={`transition-colors relative p-2 rounded-xl ${showNotifications ? 'bg-blue-50 text-blue-600' : 'hover:text-slate-600 hover:bg-slate-50'}`}
                            >
                                <Bell size={20} />
                                <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-rose-500 rounded-full border border-white"></span>
                            </button>

                            {/* Notifications Dropdown */}
                            {showNotifications && (
                                <>
                                    <div className="fixed inset-0 z-40" onClick={() => setShowNotifications(false)}></div>
                                    <div className="absolute top-full right-12 mt-2 w-80 bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden z-50 animate-in fade-in slide-in-from-top-2">
                                        <div className="flex justify-between items-center p-4 border-b border-slate-100 bg-slate-50/50">
                                            <h3 className="font-bold text-slate-900">Notifications</h3>
                                            <button className="text-xs font-bold text-blue-600 hover:text-blue-700">Mark all read</button>
                                        </div>
                                        <div className="max-h-96 overflow-y-auto">
                                            {/* Notification Item */}
                                            <div className="p-4 border-b border-slate-50 hover:bg-slate-50 transition-colors cursor-pointer opacity-100">
                                                <div className="flex gap-3">
                                                    <div className="w-8 h-8 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                                                        <Shield size={14} />
                                                    </div>
                                                    <div>
                                                        <p className="text-sm text-slate-900 font-medium"><span className="font-bold">Security Alert:</span> Multiple failed login attempts detected on Starbucks Admin account.</p>
                                                        <p className="text-xs text-slate-500 mt-1">10 minutes ago</p>
                                                    </div>
                                                </div>
                                            </div>
                                            {/* Notification Item */}
                                            <div className="p-4 border-b border-slate-50 hover:bg-slate-50 transition-colors cursor-pointer opacity-70">
                                                <div className="flex gap-3">
                                                    <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                                                        <BriefcaseBusiness size={14} />
                                                    </div>
                                                    <div>
                                                        <p className="text-sm text-slate-900 font-medium">New tenant <span className="font-bold">TechCorp Inc.</span> successfully completed payment and onboarding.</p>
                                                        <p className="text-xs text-slate-500 mt-1">2 hours ago</p>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </>
                            )}

                            <button className="hover:text-slate-600 hover:bg-slate-50 p-2 rounded-xl transition-colors">
                                <HelpCircle size={20} />
                            </button>
                        </div>
                        <div className="w-px h-8 bg-slate-200"></div>
                        <div className="flex items-center gap-4">
                            <div className="flex flex-col items-end">
                                <span className="text-sm font-bold text-slate-900 truncate max-w-[150px]" title={user?.email || ''}>
                                    {user?.email || 'SuperAdmin'}
                                </span>
                                <span className="text-[10px] font-bold text-slate-500 tracking-wider">SYSTEM OWNER</span>
                            </div>
                            <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-bold text-sm">
                                {user?.email?.charAt(0).toUpperCase() || 'A'}
                            </div>
                            <button
                                onClick={() => navigate('/dashboard')}
                                className="flex items-center gap-2 px-3 py-2 ml-2 text-slate-500 hover:text-blue-600 hover:bg-blue-50 bg-slate-100 rounded-xl transition-colors text-sm font-bold shadow-sm"
                                title="Go to App Dashboard"
                            >
                                <LayoutDashboard size={18} /> Enter App
                            </button>
                            <button
                                onClick={async () => {
                                    await supabase.auth.signOut();
                                    navigate('/login');
                                }}
                                className="p-2 ml-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors"
                                title="Log Out"
                            >
                                <LogOut size={20} />
                            </button>
                        </div>
                    </div>
                </header>

                {/* Scrollable Content */}
                <div className="flex-1 overflow-auto p-8">
                    <div className="max-w-7xl mx-auto">

                        {/* Conditional Views */}
                        {activeTab === 'Overview' && (
                            <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
                                {/* Page Title & Action */}
                                <div className="flex justify-between items-end mb-8">
                                    <div>
                                        <h1 className="text-2xl font-bold text-slate-900">Platform Overview</h1>
                                        <p className="text-slate-500 text-sm mt-1">High-level metrics across all registered tenants.</p>
                                    </div>
                                    <button onClick={() => setShowNewCompany(true)} className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-sm transition-colors shadow-sm">
                                        <Plus size={18} />
                                        Add New Company
                                    </button>
                                </div>

                                {/* Admin KPIs Row */}
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                                    <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 flex flex-col gap-4">
                                        <span className="text-xs font-bold text-slate-500 tracking-wider uppercase">Total Companies</span>
                                        <div className="flex items-end gap-3">
                                            {isLoadingKpis ? (
                                                <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
                                            ) : (
                                                <span className="text-3xl font-extrabold text-slate-900 tracking-tight">{totalCompanies}</span>
                                            )}
                                        </div>
                                    </div>

                                    <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 flex flex-col gap-4">
                                        <span className="text-xs font-bold text-slate-500 tracking-wider uppercase">Active Companies</span>
                                        <div className="flex justify-between items-center">
                                            <div className="flex items-center gap-4">
                                                {isLoadingKpis ? (
                                                    <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
                                                ) : (
                                                    <span className="text-3xl font-extrabold text-slate-900 tracking-tight">{totalCompanies}</span>
                                                )}
                                                <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center text-blue-600">
                                                    <BriefcaseBusiness size={20} />
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100 flex flex-col gap-4">
                                        <span className="text-xs font-bold text-slate-500 tracking-wider uppercase">Total Feedback Volume</span>
                                        <div className="flex justify-between items-start">
                                            {isLoadingKpis ? (
                                                <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
                                            ) : (
                                                <span className="text-3xl font-extrabold text-slate-900 tracking-tight">{totalFeedback.toLocaleString()}</span>
                                            )}
                                            <div className="w-10 h-10 rounded-full bg-purple-50 flex items-center justify-center text-purple-600">
                                                <MessageSquareQuote size={20} />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                <h2 className="text-lg font-bold text-slate-800 mb-4">Recent Activity</h2>
                                <CustomerTable />
                            </div>
                        )}

                        {activeTab === 'Companies' && (
                            <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
                                <div className="flex justify-between items-end mb-8">
                                    <div>
                                        <h1 className="text-2xl font-bold text-slate-900">Company Management</h1>
                                        <p className="text-slate-500 text-sm mt-1">Manage platform partners, subscriptions and usage metrics.</p>
                                    </div>
                                    <button onClick={() => setShowNewCompany(true)} className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-sm transition-colors shadow-sm">
                                        <Plus size={18} />
                                        Add New Company
                                    </button>
                                </div>
                                <CustomerTable />
                            </div>
                        )}

                        {activeTab === 'Analytics' && (
                            <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
                                <div className="mb-6">
                                    <h2 className="text-2xl font-bold text-slate-900">{t('admin.analytics_title')}</h2>
                                    <p className="text-slate-500 text-sm">{t('admin.analytics_subtitle')}</p>
                                </div>
                                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                                    {/* Revenue Chart */}
                                    <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
                                        <h3 className="text-sm font-bold text-slate-800 mb-6">Platform Revenue Growth</h3>
                                        <div className="h-72 w-full">
                                            <ResponsiveContainer width="100%" height="100%">
                                                <AreaChart data={[
                                                    { month: 'Jan', revenue: 42000 },
                                                    { month: 'Feb', revenue: 48000 },
                                                    { month: 'Mar', revenue: 51000 },
                                                    { month: 'Apr', revenue: 64000 },
                                                    { month: 'May', revenue: 75000 },
                                                    { month: 'Jun', revenue: 89000 },
                                                ]}>
                                                    <defs>
                                                        <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                                                            <stop offset="5%" stopColor="#2563eb" stopOpacity={0.3} />
                                                            <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                                                        </linearGradient>
                                                    </defs>
                                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                                    <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} dy={10} />
                                                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} tickFormatter={(val) => `$${val / 1000}k`} />
                                                    <RechartsTooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                                                    <Area type="monotone" dataKey="revenue" stroke="#2563eb" strokeWidth={3} fillOpacity={1} fill="url(#colorRevenue)" />
                                                </AreaChart>
                                            </ResponsiveContainer>
                                        </div>
                                    </div>

                                    {/* CSAT Chart */}
                                    <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
                                        <h3 className="text-sm font-bold text-slate-800 mb-6">Global CSAT Average</h3>
                                        <div className="h-72 w-full">
                                            <ResponsiveContainer width="100%" height="100%">
                                                <AreaChart data={[
                                                    { month: 'Jan', csat: 4.1 },
                                                    { month: 'Feb', csat: 4.2 },
                                                    { month: 'Mar', csat: 4.4 },
                                                    { month: 'Apr', csat: 4.3 },
                                                    { month: 'May', csat: 4.6 },
                                                    { month: 'Jun', csat: 4.8 },
                                                ]}>
                                                    <defs>
                                                        <linearGradient id="colorCsat" x1="0" y1="0" x2="0" y2="1">
                                                            <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                                                            <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                                                        </linearGradient>
                                                    </defs>
                                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                                    <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} dy={10} />
                                                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} domain={[0, 5]} />
                                                    <RechartsTooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                                                    <Area type="monotone" dataKey="csat" stroke="#10b981" strokeWidth={3} fillOpacity={1} fill="url(#colorCsat)" />
                                                </AreaChart>
                                            </ResponsiveContainer>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {activeTab === 'Settings' && (
                            <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
                                <div className="mb-6">
                                    <h2 className="text-2xl font-bold text-slate-900">{t('admin.settings_title')}</h2>
                                    <p className="text-slate-500 text-sm">{t('admin.settings_subtitle')}</p>
                                </div>

                                <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-sm max-w-3xl">
                                    <div className="p-6 border-b border-slate-100">
                                        <h3 className="text-lg font-bold text-slate-900">Global Configuration</h3>
                                        <p className="text-sm text-slate-500 mt-1">Manage platform-wide settings and integrations.</p>
                                    </div>
                                    <div className="p-6 space-y-6">
                                        <div>
                                            <label className="block text-sm font-bold text-slate-700 mb-2">Platform Name</label>
                                            <input type="text" defaultValue="FeedbackFlow Pro" className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none transition-all text-sm font-medium" />
                                        </div>
                                        <div>
                                            <label className="block text-sm font-bold text-slate-700 mb-2">Google Gemini API Key (AI Analysis)</label>
                                            <input type="password" defaultValue="AIzaSyBxxxxxxxxxxxxxxxxxxxxxxx" className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none transition-all text-sm font-medium" />
                                        </div>
                                        <div className="grid grid-cols-2 gap-6">
                                            <div>
                                                <label className="block text-sm font-bold text-slate-700 mb-2">Default Currency</label>
                                                <select className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none text-sm font-medium">
                                                    <option>USD ($)</option>
                                                    <option>EUR (€)</option>
                                                </select>
                                            </div>
                                            <div>
                                                <label className="block text-sm font-bold text-slate-700 mb-2">System Timezone</label>
                                                <select className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none text-sm font-medium">
                                                    <option>UTC (Coordinated Universal Time)</option>
                                                    <option>EST (Eastern Standard Time)</option>
                                                </select>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-end">
                                        <button className="flex items-center gap-2 px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-sm transition-colors">
                                            <Save size={16} />
                                            Save Configuration
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}

                        {activeTab === 'Support' && (
                            <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
                                <div className="mb-6">
                                    <h2 className="text-2xl font-bold text-slate-900">{t('admin.support_title')}</h2>
                                    <p className="text-slate-500 text-sm">{t('admin.support_subtitle')}</p>
                                </div>

                                <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
                                    <table className="w-full text-left border-collapse">
                                        <thead>
                                            <tr className="bg-slate-50 border-b border-slate-100 text-xs uppercase tracking-wider text-slate-500">
                                                <th className="p-4 font-bold">Ticket ID</th>
                                                <th className="p-4 font-bold">Tenant</th>
                                                <th className="p-4 font-bold">Subject</th>
                                                <th className="p-4 font-bold">Status</th>
                                                <th className="p-4 font-bold">Date</th>
                                            </tr>
                                        </thead>
                                        <tbody className="text-sm">
                                            <tr className="border-b border-slate-50 hover:bg-slate-50 transition-colors cursor-pointer">
                                                <td className="p-4 font-mono text-slate-500">#TK-8492</td>
                                                <td className="p-4 font-bold text-slate-900">Starbucks Downtown</td>
                                                <td className="p-4 text-slate-600">Kiosk terminal offilne in location B</td>
                                                <td className="p-4">
                                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-700">
                                                        <AlertCircle size={12} /> Open
                                                    </span>
                                                </td>
                                                <td className="p-4 text-slate-500">10 mins ago</td>
                                            </tr>
                                            <tr className="border-b border-slate-50 hover:bg-slate-50 transition-colors cursor-pointer">
                                                <td className="p-4 font-mono text-slate-500">#TK-8491</td>
                                                <td className="p-4 font-bold text-slate-900">Acme Corp</td>
                                                <td className="p-4 text-slate-600">Billing details update request</td>
                                                <td className="p-4">
                                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700">
                                                        <CheckCircle2 size={12} /> Resolved
                                                    </span>
                                                </td>
                                                <td className="p-4 text-slate-500">Yesterday</td>
                                            </tr>
                                            <tr className="border-b border-slate-50 hover:bg-slate-50 transition-colors cursor-pointer">
                                                <td className="p-4 font-mono text-slate-500">#TK-8490</td>
                                                <td className="p-4 font-bold text-slate-900">TechFit Gyms</td>
                                                <td className="p-4 text-slate-600">How to export responses to CSV?</td>
                                                <td className="p-4">
                                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700">
                                                        <CheckCircle2 size={12} /> Resolved
                                                    </span>
                                                </td>
                                                <td className="p-4 text-slate-500">2 days ago</td>
                                            </tr>
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}

                        {/* Footer */}
                        <footer className="mt-12 flex justify-between items-center pt-6 border-t border-slate-200">
                            <div className="flex items-center gap-4">
                                <div className="flex items-center gap-2">
                                    <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
                                    <span className="text-xs font-bold text-slate-700 tracking-wider">SYSTEM API: NORMAL</span>
                                </div>
                                <span className="text-xs text-slate-400 flex items-center gap-1">
                                    <LayoutDashboard size={12} /> Last synced: 2 minutes ago
                                </span>
                            </div>
                            <div className="flex gap-6 text-xs text-slate-500 font-medium">
                                <a href="#" className="hover:text-slate-900">Privacy Policy</a>
                                <a href="#" className="hover:text-slate-900">Terms of Service</a>
                                <span className="text-slate-400">v2.4.0-stable</span>
                            </div>
                        </footer>

                    </div>
                </div>

                {/* Add New Company Modal */}
                {showNewCompany && (
                    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                        <div className="bg-white rounded-3xl w-full max-w-2xl overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200">
                            <div className="flex justify-between items-center p-6 border-b border-slate-100">
                                <h2 className="text-xl font-bold text-slate-900">Register New Company</h2>
                                <button
                                    onClick={() => setShowNewCompany(false)}
                                    className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors"
                                >
                                    <X size={20} />
                                </button>
                            </div>

                            <form className="p-8">
                                <div className="space-y-6">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <div>
                                            <label className="block text-sm font-bold text-slate-700 mb-2">Company Name</label>
                                            <input type="text" placeholder="e.g. Acme Corp" className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 outline-none transition-all text-sm font-medium" />
                                        </div>
                                        <div>
                                            <label className="block text-sm font-bold text-slate-700 mb-2">Industry</label>
                                            <select className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 outline-none transition-all text-sm font-medium appearance-none">
                                                <option value="" disabled selected>Select Industry</option>
                                                <option value="retail">Retail & E-commerce</option>
                                                <option value="food">Food & Beverage</option>
                                                <option value="tech">Technology</option>
                                                <option value="healthcare">Healthcare</option>
                                                <option value="other">Other</option>
                                            </select>
                                        </div>
                                    </div>

                                    <div>
                                        <label className="block text-sm font-bold text-slate-700 mb-2">Primary Admin Email</label>
                                        <input type="email" placeholder="admin@acmecorp.com" className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 outline-none transition-all text-sm font-medium" />
                                        <p className="text-xs text-slate-500 mt-2">An invitation link will be sent to this email to create the admin account.</p>
                                    </div>

                                    <div>
                                        <label className="block text-sm font-bold text-slate-700 mb-3">Subscription Plan</label>
                                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                            {/* Plan Cards */}
                                            <label className="cursor-pointer">
                                                <input type="radio" name="plan" className="peer sr-only" />
                                                <div className="p-4 rounded-xl border-2 border-slate-200 peer-checked:border-blue-600 peer-checked:bg-blue-50 transition-all hover:bg-slate-50">
                                                    <div className="font-bold text-slate-900 mb-1">Starter</div>
                                                    <div className="text-sm font-medium text-slate-500">Up to 3 locations</div>
                                                </div>
                                            </label>
                                            <label className="cursor-pointer">
                                                <input type="radio" name="plan" className="peer sr-only" defaultChecked />
                                                <div className="p-4 rounded-xl border-2 border-slate-200 peer-checked:border-blue-600 peer-checked:bg-blue-50 transition-all hover:bg-slate-50 relative overflow-hidden">
                                                    <div className="absolute top-0 right-0 bg-blue-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-bl-lg">POPULAR</div>
                                                    <div className="font-bold text-slate-900 mb-1">Professional</div>
                                                    <div className="text-sm font-medium text-slate-500">Up to 15 locations</div>
                                                </div>
                                            </label>
                                            <label className="cursor-pointer">
                                                <input type="radio" name="plan" className="peer sr-only" />
                                                <div className="p-4 rounded-xl border-2 border-slate-200 peer-checked:border-blue-600 peer-checked:bg-blue-50 transition-all hover:bg-slate-50">
                                                    <div className="font-bold text-slate-900 mb-1">Enterprise</div>
                                                    <div className="text-sm font-medium text-slate-500">Unlimited</div>
                                                </div>
                                            </label>
                                        </div>
                                    </div>
                                </div>

                                <div className="mt-10 flex justify-end gap-3 pt-6 border-t border-slate-100">
                                    <button
                                        type="button"
                                        onClick={() => setShowNewCompany(false)}
                                        className="px-6 py-3 font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors text-sm"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setShowNewCompany(false)}
                                        className="px-6 py-3 font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-colors shadow-md shadow-blue-600/20 text-sm"
                                    >
                                        Create Company
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}

            </main>
        </div>
    );
}
