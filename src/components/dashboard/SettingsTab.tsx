import { useState, useEffect } from 'react';
import { ChevronDown, Gift, Trash2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';

export interface FollowupOption {
    id: string;
    category: 'Positive' | 'Negative';
    label: string;
}

export default function SettingsTab() {
    const { companyId } = useAuth();
    
    const [settingsTab, setSettingsTab] = useState('Profile');
    const [gamificationEnabled, setGamificationEnabled] = useState(true);
    const [followupOptions, setFollowupOptions] = useState<FollowupOption[]>([]);
    const [newOptionLabel, setNewOptionLabel] = useState('');
    const [newOptionCategory, setNewOptionCategory] = useState<'Positive' | 'Negative'>('Negative');
    const [isConfigLoading, setIsConfigLoading] = useState(false);

    // Fetch dynamic fallback options on mount
    useEffect(() => {
        if (!companyId) return;
        const fetchOptions = async () => {
            const { data, error } = await supabase
                .from('followup_options')
                .select('*')
                .eq('is_active', true)
                .order('category')
                .order('label');

            if (data && !error) {
                setFollowupOptions(data);
            }
        };
        fetchOptions();
    }, [companyId]);

    const handleAddOption = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newOptionLabel.trim() || !companyId) return;

        setIsConfigLoading(true);
        const { data, error } = await supabase
            .from('followup_options')
            .insert([{ company_id: companyId, category: newOptionCategory, label: newOptionLabel.trim() }])
            .select();

        if (data && !error) {
            setFollowupOptions([...followupOptions, data[0]]);
            setNewOptionLabel('');
        }
        setIsConfigLoading(false);
    };

    const handleDeleteOption = async (id: string) => {
        const { error } = await supabase
            .from('followup_options')
            .update({ is_active: false })
            .eq('id', id);

        if (!error) {
            setFollowupOptions(followupOptions.filter(opt => opt.id !== id));
        }
    };

    return (
                        <div className="max-w-5xl mx-auto w-full animate-in fade-in slide-in-from-bottom-4">
                            <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-sm border border-slate-100 dark:border-slate-700 overflow-hidden transition-colors duration-300">
                                <div className="flex border-b border-slate-100 dark:border-slate-700">
                                    <button
                                        onClick={() => setSettingsTab('Profile')}
                                        className={`px-8 py-4 font-bold text-sm transition-colors ${settingsTab === 'Profile' ? 'text-blue-600 dark:text-blue-400 border-b-2 border-blue-600 dark:border-blue-400' : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}
                                    >
                                        Profile Details
                                    </button>
                                    <button
                                        onClick={() => setSettingsTab('Survey Config')}
                                        className={`px-8 py-4 font-bold text-sm transition-colors ${settingsTab === 'Survey Config' ? 'text-blue-600 dark:text-blue-400 border-b-2 border-blue-600 dark:border-blue-400' : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}
                                    >
                                        Survey Config
                                    </button>
                                    <button
                                        onClick={() => setSettingsTab('Notifications')}
                                        className={`px-8 py-4 font-bold text-sm transition-colors ${settingsTab === 'Notifications' ? 'text-blue-600 dark:text-blue-400 border-b-2 border-blue-600 dark:border-blue-400' : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}
                                    >
                                        Notifications
                                    </button>
                                    <button
                                        onClick={() => setSettingsTab('Billing')}
                                        className={`px-8 py-4 font-bold text-sm transition-colors ${settingsTab === 'Billing' ? 'text-blue-600 dark:text-blue-400 border-b-2 border-blue-600 dark:border-blue-400' : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}
                                    >
                                        Billing & Plans
                                    </button>
                                </div>

                                <div className="p-8 md:p-12">
                                    {settingsTab === 'Profile' && (
                                        <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
                                            <div className="flex items-center gap-6 mb-10 pb-10 border-b border-slate-100 dark:border-slate-700">
                                                <div className="w-24 h-24 bg-emerald-100 dark:bg-emerald-900/30 rounded-full flex items-center justify-center text-emerald-700 dark:text-emerald-400 font-extrabold text-3xl shadow-inner">
                                                    AJ
                                                </div>
                                                <div>
                                                    <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">Alex Johnson</h3>
                                                    <p className="text-slate-500 dark:text-slate-400 text-sm font-medium mb-4">System Administrator</p>
                                                    <div className="flex gap-3">
                                                        <button className="px-4 py-2 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 text-sm font-bold rounded-xl transition-colors">
                                                            Change Avatar
                                                        </button>
                                                        <button className="px-4 py-2 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/30 text-sm font-bold rounded-xl transition-colors">
                                                            Remove
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>

                                            <form className="space-y-6 max-w-2xl">
                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                                    <div>
                                                        <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">First Name</label>
                                                        <input type="text" defaultValue="Alex" className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700/50 rounded-xl focus:bg-white dark:focus:bg-slate-800 focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 outline-none transition-all font-medium text-slate-900 dark:text-white" />
                                                    </div>
                                                    <div>
                                                        <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Last Name</label>
                                                        <input type="text" defaultValue="Johnson" className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700/50 rounded-xl focus:bg-white dark:focus:bg-slate-800 focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 outline-none transition-all font-medium text-slate-900 dark:text-white" />
                                                    </div>
                                                </div>

                                                <div>
                                                    <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Email Address</label>
                                                    <input type="email" defaultValue="alex.johnson@enterprise.com" className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700/50 rounded-xl focus:bg-white dark:focus:bg-slate-800 focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 outline-none transition-all font-medium text-slate-900 dark:text-white" />
                                                </div>

                                                <div>
                                                    <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Role</label>
                                                    <input type="text" defaultValue="System Administrator" disabled className="w-full px-4 py-3 bg-slate-100 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/50 rounded-xl outline-none font-medium text-slate-500 dark:text-slate-400 cursor-not-allowed" />
                                                    <p className="text-xs text-slate-400 dark:text-slate-500 mt-2 font-medium">To change your role, please contact the primary account owner.</p>
                                                </div>

                                                {/* Language & Region */}
                                                <div className="pt-6 mt-6 border-t border-slate-100 dark:border-slate-700">
                                                    <h4 className="text-lg font-bold text-slate-900 dark:text-white mb-6">Language & Region</h4>
                                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                                        <div>
                                                            <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Display Language</label>
                                                            <div className="relative">
                                                                <select className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700/50 rounded-xl focus:bg-white dark:focus:bg-slate-800 focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 outline-none transition-all font-medium text-slate-900 dark:text-white appearance-none cursor-pointer">
                                                                    <option value="en">English (US)</option>
                                                                    <option value="es">Español</option>
                                                                    <option value="pt">Português</option>
                                                                </select>
                                                                <div className="absolute inset-y-0 right-4 flex items-center pointer-events-none text-slate-400">
                                                                    <ChevronDown size={16} />
                                                                </div>
                                                            </div>
                                                            <p className="text-xs text-slate-400 dark:text-slate-500 mt-2 font-medium">Select your preferred language for the dashboard interface.</p>
                                                        </div>
                                                        <div>
                                                            <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Timezone</label>
                                                            <div className="relative">
                                                                <select className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700/50 rounded-xl focus:bg-white dark:focus:bg-slate-800 focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 outline-none transition-all font-medium text-slate-900 dark:text-white appearance-none cursor-pointer">
                                                                    <option value="utc">Universal Time (UTC)</option>
                                                                    <option value="est">Eastern Time (EST)</option>
                                                                    <option value="cst">Central Time (CST)</option>
                                                                    <option value="pst">Pacific Time (PST)</option>
                                                                </select>
                                                                <div className="absolute inset-y-0 right-4 flex items-center pointer-events-none text-slate-400">
                                                                    <ChevronDown size={16} />
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Premium Features */}
                                                <div className="pt-6 mt-6 border-t border-slate-100 dark:border-slate-700">
                                                    <div className="flex items-center justify-between mb-2">
                                                        <h4 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                                                            <Gift className="text-blue-500" size={20} />
                                                            Premium Features
                                                        </h4>
                                                        <span className="text-[10px] font-bold px-2 py-1 bg-gradient-to-r from-amber-200 to-yellow-400 text-yellow-900 rounded-md uppercase tracking-wide shadow-sm">
                                                            PRO
                                                        </span>
                                                    </div>

                                                    <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700/50 rounded-2xl">
                                                        <div className="pr-4">
                                                            <h5 className="font-bold text-slate-900 dark:text-white text-sm mb-1">Gamified Survey Rewards</h5>
                                                            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium max-w-sm leading-relaxed">Boost engagement by offering customers a chance to spin the roulette wheel for a guaranteed or random reward upon survey completion.</p>
                                                        </div>
                                                        <button
                                                            type="button"
                                                            onClick={() => setGamificationEnabled(!gamificationEnabled)}
                                                            className={`w-12 h-6 rounded-full flex items-center transition-colors p-1 flex-shrink-0 ${gamificationEnabled ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-600'}`}
                                                        >
                                                            <div className={`w-4 h-4 rounded-full bg-white shadow-sm transform transition-transform ${gamificationEnabled ? 'translate-x-6' : 'translate-x-0'}`}></div>
                                                        </button>
                                                    </div>
                                                </div>

                                                <div className="pt-8 mt-8 border-t border-slate-100 dark:border-slate-700 flex justify-end gap-3">
                                                    <button type="button" className="px-6 py-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-300 font-bold rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors">
                                                        Discard Changes
                                                    </button>
                                                    <button type="button" className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-md shadow-blue-600/20 transition-all hover:shadow-lg hover:shadow-blue-600/30">
                                                        Save Preferences
                                                    </button>
                                                </div>
                                            </form>
                                        </div>
                                    )}

                                    {settingsTab === 'Survey Config' && (
                                        <div className="animate-in fade-in slide-in-from-bottom-2 duration-300 max-w-4xl">
                                            <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">Dynamic Follow-up Questions</h3>
                                            <p className="text-slate-500 dark:text-slate-400 text-sm font-medium mb-8">Manage the reasons customers can select when they leave a positive or negative review on the Kiosk.</p>

                                            {/* Add New Option Form */}
                                            <form onSubmit={handleAddOption} className="bg-slate-50 dark:bg-slate-900/50 p-6 rounded-2xl border border-slate-200 dark:border-slate-700/50 mb-10">
                                                <h4 className="font-bold text-slate-900 dark:text-white mb-4">Add New Option</h4>
                                                <div className="flex flex-col md:flex-row gap-4 items-end">
                                                    <div className="w-full md:w-1/3">
                                                        <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Review Type</label>
                                                        <select
                                                            value={newOptionCategory}
                                                            onChange={(e) => setNewOptionCategory(e.target.value as 'Positive' | 'Negative')}
                                                            className="w-full px-4 py-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-slate-900 dark:text-white"
                                                        >
                                                            <option value="Positive">Positive (Excellent, Good)</option>
                                                            <option value="Negative">Negative (Average, Bad)</option>
                                                        </select>
                                                    </div>
                                                    <div className="w-full md:w-full">
                                                        <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Label to show on Kiosk</label>
                                                        <input
                                                            type="text"
                                                            required
                                                            placeholder="e.g., Clean Bathrooms, Fast Service..."
                                                            value={newOptionLabel}
                                                            onChange={(e) => setNewOptionLabel(e.target.value)}
                                                            className="w-full px-4 py-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-slate-900 dark:text-white placeholder:text-slate-400"
                                                        />
                                                    </div>
                                                    <button
                                                        type="submit"
                                                        disabled={isConfigLoading || !newOptionLabel.trim()}
                                                        className="w-full md:w-auto px-6 py-3 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white font-bold rounded-xl shadow-md transition-all disabled:opacity-50 whitespace-nowrap"
                                                    >
                                                        {isConfigLoading ? 'Saving...' : 'Add Option'}
                                                    </button>
                                                </div>
                                            </form>

                                            {/* List Configuration grouped by Category */}
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                                {/* Negative Reasons Lists */}
                                                <div>
                                                    <h4 className="font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                                                        <span className="w-3 h-3 rounded-full bg-rose-500"></span>
                                                        Negative Options
                                                    </h4>
                                                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl overflow-hidden shadow-sm">
                                                        {followupOptions.filter(opt => opt.category === 'Negative').length === 0 ? (
                                                            <div className="p-6 text-center text-slate-500 text-sm">No negative options set.</div>
                                                        ) : (
                                                            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                                                                {followupOptions.filter(opt => opt.category === 'Negative').map((opt) => (
                                                                    <li key={opt.id} className="p-4 flex justify-between items-center hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                                                                        <span className="font-medium text-slate-700 dark:text-slate-200">{opt.label}</span>
                                                                        <button
                                                                            onClick={() => handleDeleteOption(opt.id)}
                                                                            className="p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/20 rounded-lg transition-colors"
                                                                        >
                                                                            <Trash2 size={16} />
                                                                        </button>
                                                                    </li>
                                                                ))}
                                                            </ul>
                                                        )}
                                                    </div>
                                                </div>

                                                {/* Positive Reasons Lists */}
                                                <div>
                                                    <h4 className="font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                                                        <span className="w-3 h-3 rounded-full bg-emerald-500"></span>
                                                        Positive Options
                                                    </h4>
                                                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl overflow-hidden shadow-sm">
                                                        {followupOptions.filter(opt => opt.category === 'Positive').length === 0 ? (
                                                            <div className="p-6 text-center text-slate-500 text-sm">No positive options set.</div>
                                                        ) : (
                                                            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                                                                {followupOptions.filter(opt => opt.category === 'Positive').map((opt) => (
                                                                    <li key={opt.id} className="p-4 flex justify-between items-center hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                                                                        <span className="font-medium text-slate-700 dark:text-slate-200">{opt.label}</span>
                                                                        <button
                                                                            onClick={() => handleDeleteOption(opt.id)}
                                                                            className="p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/20 rounded-lg transition-colors"
                                                                        >
                                                                            <Trash2 size={16} />
                                                                        </button>
                                                                    </li>
                                                                ))}
                                                            </ul>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    {settingsTab === 'Notifications' && (
                                        <div className="animate-in fade-in slide-in-from-bottom-2 duration-300 max-w-2xl">
                                            <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">Notification Preferences</h3>
                                            <p className="text-slate-500 dark:text-slate-400 text-sm font-medium mb-8">Manage how and when you receive alerts from Pulse BI.</p>

                                            <div className="space-y-6">
                                                {/* Toggle 1 */}
                                                <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-900/50 rounded-2xl border border-slate-100 dark:border-slate-700/50">
                                                    <div>
                                                        <h4 className="font-bold text-slate-900 dark:text-white">Push Notifications</h4>
                                                        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">Receive immediate critical alerts directly on your device.</p>
                                                    </div>
                                                    <div className="relative inline-block w-12 mr-2 align-middle select-none transition duration-200 ease-in cursor-pointer">
                                                        <input type="checkbox" name="toggle" id="toggle1" className="toggle-checkbox absolute block w-6 h-6 rounded-full bg-white dark:bg-slate-400 border-4 appearance-none cursor-pointer" defaultChecked />
                                                        <label htmlFor="toggle1" className="toggle-label block overflow-hidden h-6 rounded-full bg-blue-600 dark:bg-blue-500 cursor-pointer"></label>
                                                    </div>
                                                </div>

                                                {/* Toggle 2 */}
                                                <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-900/50 rounded-2xl border border-slate-100 dark:border-slate-700/50">
                                                    <div>
                                                        <h4 className="font-bold text-slate-900 dark:text-white">Negative Review Alerts</h4>
                                                        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">Get an email whenever a customer leaves a "Bad" rating.</p>
                                                    </div>
                                                    <div className="relative inline-block w-12 mr-2 align-middle select-none transition duration-200 ease-in cursor-pointer">
                                                        <input type="checkbox" name="toggle" id="toggle2" className="toggle-checkbox absolute block w-6 h-6 rounded-full bg-white dark:bg-slate-400 border-4 appearance-none cursor-pointer" defaultChecked />
                                                        <label htmlFor="toggle2" className="toggle-label block overflow-hidden h-6 rounded-full bg-blue-600 dark:bg-blue-500 cursor-pointer"></label>
                                                    </div>
                                                </div>

                                                {/* Toggle 3 */}
                                                <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-900/50 rounded-2xl border border-slate-100 dark:border-slate-700/50">
                                                    <div>
                                                        <h4 className="font-bold text-slate-900 dark:text-white">Weekly Analytics Report</h4>
                                                        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">A digest of your branch health sent every Monday morning.</p>
                                                    </div>
                                                    <div className="relative inline-block w-12 mr-2 align-middle select-none transition duration-200 ease-in cursor-pointer">
                                                        <input type="checkbox" name="toggle" id="toggle3" className="toggle-checkbox absolute block w-6 h-6 rounded-full bg-white dark:bg-slate-400 border-4 appearance-none cursor-pointer" />
                                                        <label htmlFor="toggle3" className="toggle-label block overflow-hidden h-6 rounded-full bg-slate-300 dark:bg-slate-700 cursor-pointer"></label>
                                                    </div>
                                                </div>
                                            </div>

                                            <style>{`
                                                .toggle-checkbox:checked { right: 0; border-color: #2563eb; }
                                                .toggle-checkbox:checked + .toggle-label { background-color: #2563eb; }
                                                .toggle-checkbox { top: 0; bottom: 0; right: 24px; border-color: #cbd5e1; transition: all 0.2s ease-in; }
                                            `}</style>
                                        </div>
                                    )}

                                    {settingsTab === 'Billing' && (
                                        <div className="animate-in fade-in slide-in-from-bottom-2 duration-300 max-w-4xl">
                                            <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">Billing & Subscription</h3>
                                            <p className="text-slate-500 dark:text-slate-400 text-sm font-medium mb-8">Manage your subscription, invoices, and payment methods.</p>

                                            <div className="bg-blue-50 dark:bg-slate-800/80 border border-blue-100 dark:border-slate-700 rounded-3xl p-8 mb-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                                                <div>
                                                    <span className="inline-block px-3 py-1 bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-400 font-bold text-xs rounded-lg mb-3">CURRENT PLAN</span>
                                                    <h4 className="text-2xl font-bold text-slate-900 dark:text-white mb-1">Enterprise Plus</h4>
                                                    <p className="text-slate-600 dark:text-slate-400 font-medium">Billed annually • $499/mo • Next cycle: Oct 1, 2026</p>
                                                </div>
                                                <button className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-md shadow-blue-600/20 transition-all hover:shadow-lg">
                                                    Change Plan
                                                </button>
                                            </div>

                                            <h4 className="font-bold text-slate-900 dark:text-white mb-4">Payment Method</h4>
                                            <div className="flex items-center justify-between p-5 bg-white dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700/50 rounded-2xl mb-10">
                                                <div className="flex items-center gap-4">
                                                    <div className="w-12 h-8 bg-slate-100 dark:bg-slate-800 rounded-lg flex items-center justify-center font-bold text-slate-600 dark:text-slate-400 text-xs border border-slate-200 dark:border-slate-600">
                                                        VISA
                                                    </div>
                                                    <div>
                                                        <p className="font-bold text-slate-900 dark:text-white">Visa ending in 4242</p>
                                                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Expires 12/28</p>
                                                    </div>
                                                </div>
                                                <button className="text-blue-600 dark:text-blue-400 font-bold text-sm hover:text-blue-700 dark:hover:text-blue-300 transition-colors">
                                                    Update
                                                </button>
                                            </div>

                                            <h4 className="font-bold text-slate-900 dark:text-white mb-4">Invoice History</h4>
                                            <div className="border border-slate-200 dark:border-slate-700 rounded-2xl overflow-hidden">
                                                <table className="w-full text-left">
                                                    <thead className="bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
                                                        <tr>
                                                            <th className="px-5 py-4 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Date</th>
                                                            <th className="px-5 py-4 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Amount</th>
                                                            <th className="px-5 py-4 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Status</th>
                                                            <th className="px-5 py-4 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-right">Invoice</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                                                        {[
                                                            { date: 'Sep 1, 2026', amount: '$499.00', status: 'Paid' },
                                                            { date: 'Aug 1, 2026', amount: '$499.00', status: 'Paid' },
                                                            { date: 'Jul 1, 2026', amount: '$499.00', status: 'Paid' },
                                                        ].map((invoice, i) => (
                                                            <tr key={i} className="hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors">
                                                                <td className="px-5 py-4 text-sm font-medium text-slate-900 dark:text-white">{invoice.date}</td>
                                                                <td className="px-5 py-4 text-sm font-medium text-slate-600 dark:text-slate-400">{invoice.amount}</td>
                                                                <td className="px-5 py-4 text-sm">
                                                                    <span className="px-2 py-1 bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 rounded-md font-bold text-[10px] uppercase">
                                                                        {invoice.status}
                                                                    </span>
                                                                </td>
                                                                <td className="px-5 py-4 text-right">
                                                                    <button className="text-blue-600 dark:text-blue-400 font-bold text-sm hover:text-blue-700 dark:hover:text-blue-300 transition-colors">
                                                                        Download
                                                                    </button>
                                                                </td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
    );
}
