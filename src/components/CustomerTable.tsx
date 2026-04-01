import { useState, useEffect, useCallback } from 'react';
import { MoreVertical, ExternalLink, Loader2 } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface Company {
    id: string;
    name: string;
    created_at: string;
    owner_email: string;
    locations_count: number;
    feedback_count: number;
    avg_score: number;
}

export default function CustomerTable() {
    const [companies, setCompanies] = useState<Company[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [activeFilter, setActiveFilter] = useState('All');
    const [openMenuId, setOpenMenuId] = useState<string | null>(null);
    const [searchTerm, setSearchTerm] = useState('');

    const fetchCompanies = useCallback(async () => {
        setIsLoading(true);
        try {
            // Fetch all companies
            const { data: companiesData, error: compError } = await supabase
                .from('companies')
                .select('id, name, created_at, owner_id')
                .order('created_at', { ascending: false });

            if (compError) throw compError;
            if (!companiesData) { setCompanies([]); return; }

            // Enrich each company with stats
            const enriched: Company[] = await Promise.all(
                companiesData.map(async (comp) => {
                    // Get locations count
                    const { count: locCount } = await supabase
                        .from('locations')
                        .select('id', { count: 'exact', head: true })
                        .eq('company_id', comp.id);

                    // Get feedback count via locations
                    const { data: locs } = await supabase
                        .from('locations')
                        .select('id')
                        .eq('company_id', comp.id);

                    const locIds = (locs || []).map(l => l.id);
                    let feedbackCount = 0;
                    let avgScore = 0;

                    if (locIds.length > 0) {
                        const { count: fbCount } = await supabase
                            .from('feedback')
                            .select('id', { count: 'exact', head: true })
                            .in('location_id', locIds);

                        feedbackCount = fbCount || 0;

                        // Get average score
                        const { data: feedbacks } = await supabase
                            .from('feedback')
                            .select('rating_score')
                            .in('location_id', locIds)
                            .limit(100);

                        if (feedbacks && feedbacks.length > 0) {
                            avgScore = Math.round(
                                (feedbacks.reduce((s, f) => s + Number(f.rating_score), 0) / feedbacks.length) * 20
                            );
                        }
                    }

                    return {
                        id: comp.id.substring(0, 8).toUpperCase(),
                        name: comp.name,
                        created_at: comp.created_at,
                        owner_email: comp.owner_id?.substring(0, 8) || 'N/A',
                        locations_count: locCount || 0,
                        feedback_count: feedbackCount,
                        avg_score: avgScore,
                    };
                })
            );

            setCompanies(enriched);
        } catch (err) {
            console.error("Failed to fetch companies:", err);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchCompanies();
    }, [fetchCompanies]);

    const filteredCompanies = companies.filter(c => {
        const matchesSearch = c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            c.id.toLowerCase().includes(searchTerm.toLowerCase());
        return matchesSearch;
    });

    if (isLoading) {
        return (
            <div className="flex justify-center py-16">
                <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-6">
            {/* Table Controls */}
            <div className="flex justify-between items-center">
                <div className="flex items-center gap-1 bg-slate-100/50 p-1.5 rounded-xl border border-slate-200/50">
                    <button
                        onClick={() => setActiveFilter('All')}
                        className={`px-5 py-1.5 font-bold rounded-lg text-sm transition-colors ${activeFilter === 'All' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'}`}
                    >
                        All ({companies.length})
                    </button>
                </div>
                <div className="flex gap-3">
                    <input
                        type="text"
                        placeholder="Search companies..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="px-4 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 w-64"
                    />
                </div>
            </div>

            {/* Table */}
            <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className="border-b border-slate-100">
                            <th className="py-6 px-8 text-[10px] font-extrabold text-slate-400 uppercase tracking-widest">Company</th>
                            <th className="py-6 px-8 text-[10px] font-extrabold text-slate-400 uppercase tracking-widest">Locations</th>
                            <th className="py-6 px-8 text-[10px] font-extrabold text-slate-400 uppercase tracking-widest">Feedback</th>
                            <th className="py-6 px-8 text-[10px] font-extrabold text-slate-400 uppercase tracking-widest">Avg Score</th>
                            <th className="py-6 px-8 text-[10px] font-extrabold text-slate-400 uppercase tracking-widest">Created</th>
                            <th className="py-6 px-8 text-[10px] font-extrabold text-slate-400 uppercase tracking-widest text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                        {filteredCompanies.length === 0 ? (
                            <tr>
                                <td colSpan={6} className="py-12 text-center text-slate-400 text-sm">
                                    No companies found. Companies are created when users register.
                                </td>
                            </tr>
                        ) : (
                            filteredCompanies.map((company) => (
                                <tr key={company.id} className="hover:bg-slate-50/50 transition-colors group">
                                    <td className="py-5 px-8">
                                        <div className="flex items-center gap-4">
                                            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold">
                                                {company.name.charAt(0).toUpperCase()}
                                            </div>
                                            <div>
                                                <div className="font-extrabold text-slate-900 group-hover:text-blue-600 transition-colors leading-tight">{company.name}</div>
                                                <div className="text-[11px] font-bold text-slate-400 mt-0.5 tracking-wide">ID: {company.id}</div>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="py-5 px-8">
                                        <span className="text-sm font-bold text-slate-700">{company.locations_count}</span>
                                    </td>
                                    <td className="py-5 px-8">
                                        <span className="text-sm font-bold text-slate-700">{company.feedback_count.toLocaleString()}</span>
                                    </td>
                                    <td className="py-5 px-8">
                                        <div className="flex items-center gap-2">
                                            <div className="h-2 w-16 bg-slate-100 rounded-full overflow-hidden">
                                                <div
                                                    className={`h-full rounded-full ${company.avg_score >= 80 ? 'bg-emerald-500' : company.avg_score >= 60 ? 'bg-amber-500' : 'bg-rose-500'}`}
                                                    style={{ width: `${company.avg_score}%` }}
                                                ></div>
                                            </div>
                                            <span className="text-sm font-bold text-slate-700">{company.avg_score}%</span>
                                        </div>
                                    </td>
                                    <td className="py-5 px-8">
                                        <div className="text-[13px] font-bold text-slate-500">
                                            {new Date(company.created_at).toLocaleDateString()}
                                        </div>
                                    </td>
                                    <td className="py-5 px-8">
                                        <div className="flex justify-end gap-1 relative">
                                            <button className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors">
                                                <ExternalLink size={16} />
                                            </button>
                                            <button
                                                onClick={() => setOpenMenuId(openMenuId === company.id ? null : company.id)}
                                                className={`p-2 rounded-lg transition-colors ${openMenuId === company.id ? 'bg-slate-200 text-slate-900' : 'text-slate-400 hover:text-slate-900 hover:bg-slate-100'}`}
                                            >
                                                <MoreVertical size={16} />
                                            </button>

                                            {openMenuId === company.id && (
                                                <>
                                                    <div className="fixed inset-0 z-40" onClick={() => setOpenMenuId(null)}></div>
                                                    <div className="absolute top-10 right-0 w-48 bg-white rounded-xl shadow-xl border border-slate-100 py-2 z-50 animate-in fade-in slide-in-from-top-2">
                                                        <button className="w-full text-left px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-2">
                                                            <ExternalLink size={14} /> View Details
                                                        </button>
                                                    </div>
                                                </>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {/* Footer */}
            <div className="flex justify-between items-center text-[13px] font-bold text-slate-400 mt-2">
                <div>Showing {filteredCompanies.length} of {companies.length} companies</div>
            </div>
        </div>
    );
}
