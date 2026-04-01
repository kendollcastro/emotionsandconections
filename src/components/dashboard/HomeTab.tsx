import { useState, useEffect, useCallback } from 'react';
import { Users, MessageSquare, Smile, MapPin, Plus } from 'lucide-react';
import KPICard from '../KPICard';
import HourlyTrendChart from '../HourlyTrendChart';
import { KPICardSkeleton, ChartSkeleton } from '../SkeletonLoaders';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { useRealtime } from '../../contexts/RealtimeContext';

interface HomeTabProps {
    isLoading: boolean;
    activeFilter: string;
    setShowAddLocation: (show: boolean) => void;
}

interface BranchHealth {
    id: string;
    name: string;
    responses: number;
    score: number;
    health: 'HEALTHY' | 'WARNING' | 'CRITICAL';
}

export default function HomeTab({ isLoading: parentLoading, activeFilter, setShowAddLocation }: HomeTabProps) {
    const { companyId } = useAuth();
    const { refreshTrigger } = useRealtime();

    const [isLoading, setIsLoading] = useState(true);
    const [overallCsat, setOverallCsat] = useState(0);
    const [totalResponses, setTotalResponses] = useState(0);
    const [positivePercentage, setPositivePercentage] = useState(0);
    const [branches, setBranches] = useState<BranchHealth[]>([]);

    const getDateFilter = useCallback(() => {
        const now = new Date();
        if (activeFilter === 'Today') {
            const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
            return start.toISOString();
        } else if (activeFilter === 'Yesterday') {
            const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
            const end = new Date(now.getFullYear(), now.getMonth(), now.getDate());
            return { start: start.toISOString(), end: end.toISOString() };
        } else {
            const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7);
            return start.toISOString();
        }
    }, [activeFilter]);

    const fetchData = useCallback(async () => {
        if (!companyId) return;
        setIsLoading(true);
        try {
            const dateFilter = getDateFilter();
            let feedbackQuery = supabase
                .from('feedback')
                .select('rating_score, location_id, created_at, locations!inner(id, name, company_id)')
                .eq('locations.company_id', companyId);

            if (typeof dateFilter === 'string') {
                feedbackQuery = feedbackQuery.gte('created_at', dateFilter);
            } else {
                feedbackQuery = feedbackQuery.gte('created_at', dateFilter.start).lt('created_at', dateFilter.end);
            }

            const { data: feedbackData } = await feedbackQuery;

            if (feedbackData && feedbackData.length > 0) {
                const total = feedbackData.length;
                const positiveCount = feedbackData.filter(f => f.rating_score >= 4).length;
                const avgScore = feedbackData.reduce((sum, f) => sum + Number(f.rating_score), 0) / total;

                setTotalResponses(total);
                setPositivePercentage(Math.round((positiveCount / total) * 100));
                setOverallCsat(Math.round((avgScore / 5) * 100));

                // Group by location
                const locationMap: Record<string, { name: string; scores: number[] }> = {};
                feedbackData.forEach((f: any) => {
                    const locId = f.location_id;
                    const locName = f.locations?.name || 'Unknown';
                    if (!locationMap[locId]) locationMap[locId] = { name: locName, scores: [] };
                    locationMap[locId].scores.push(Number(f.rating_score));
                });

                const branchHealth: BranchHealth[] = Object.entries(locationMap).map(([id, data]) => {
                    const avg = data.scores.reduce((a, b) => a + b, 0) / data.scores.length;
                    const score = Math.round((avg / 5) * 100);
                    let health: 'HEALTHY' | 'WARNING' | 'CRITICAL' = 'HEALTHY';
                    if (score < 60) health = 'CRITICAL';
                    else if (score < 80) health = 'WARNING';
                    return { id, name: data.name, responses: data.scores.length, score, health };
                }).sort((a, b) => b.responses - a.responses).slice(0, 5);

                setBranches(branchHealth);
            } else {
                setTotalResponses(0);
                setOverallCsat(0);
                setPositivePercentage(0);
                setBranches([]);
            }
        } catch (err) {
            console.error("HomeTab fetch error:", err);
        } finally {
            setIsLoading(false);
        }
    }, [companyId, getDateFilter]);

    useEffect(() => {
        fetchData();
    }, [fetchData, refreshTrigger]);

    const combinedLoading = parentLoading || isLoading;

    const healthColor = (health: string) => {
        if (health === 'HEALTHY') return { bg: 'bg-emerald-50 dark:bg-emerald-900/30', text: 'text-emerald-600 dark:text-emerald-400', bar: 'bg-emerald-500', badge: 'bg-emerald-50 text-emerald-700' };
        if (health === 'WARNING') return { bg: 'bg-amber-50 dark:bg-amber-900/30', text: 'text-amber-600 dark:text-amber-400', bar: 'bg-amber-500', badge: 'bg-amber-50 text-amber-700' };
        return { bg: 'bg-rose-50 dark:bg-rose-900/30', text: 'text-rose-600 dark:text-rose-400', bar: 'bg-rose-500', badge: 'bg-rose-50 text-rose-700' };
    };

    return (
        <div className="max-w-7xl mx-auto flex flex-col xl:flex-row gap-8 animate-in fade-in">
            {/* Left Column (Main KPIs & Chart) */}
            <div className="flex-1 flex flex-col gap-8">
                {/* KPI Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {combinedLoading ? (
                        <>
                            <KPICardSkeleton />
                            <KPICardSkeleton />
                            <KPICardSkeleton />
                        </>
                    ) : (
                        <>
                            <KPICard
                                title="Overall CSAT"
                                value={`${overallCsat}%`}
                                trendValue={overallCsat >= 80 ? '+2.4%' : '-1.2%'}
                                trendType={overallCsat >= 80 ? 'positive' : 'negative'}
                                subtitle={`For ${activeFilter}`}
                                icon={<div className="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center text-blue-600"><Users size={16} /></div>}
                            />
                            <KPICard
                                title="Responses"
                                value={totalResponses.toLocaleString()}
                                trendValue={totalResponses > 0 ? `${positivePercentage}% positive` : 'No data'}
                                trendType={positivePercentage >= 70 ? 'positive' : 'negative'}
                                subtitle={`For ${activeFilter}`}
                                icon={<div className="w-8 h-8 rounded-full bg-orange-50 flex items-center justify-center text-orange-500"><MessageSquare size={16} /></div>}
                            />
                            <KPICard
                                title="Net Sentiment"
                                value={totalResponses > 0 ? `${positivePercentage >= 50 ? '+' : ''}${((positivePercentage - 50) / 10).toFixed(1)}` : 'N/A'}
                                trendValue={positivePercentage >= 70 ? 'Healthy' : positivePercentage >= 50 ? 'Fair' : 'Needs Attention'}
                                trendType={positivePercentage >= 70 ? 'positive' : 'negative'}
                                subtitle="Weighted average score"
                                icon={
                                    <div className="flex items-center gap-1 bg-slate-50 p-1.5 rounded-full border border-slate-100">
                                        <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center"><Smile size={12} /></div>
                                        <div className="w-5 h-5 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center"><Smile size={12} className="opacity-50" /></div>
                                        <div className="w-5 h-5 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center"><Smile size={12} className="opacity-50" /></div>
                                    </div>
                                }
                            />
                        </>
                    )}
                </div>

                {/* Chart */}
                {combinedLoading ? (
                    <ChartSkeleton />
                ) : (
                    <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-sm border border-slate-100 dark:border-slate-700 h-[400px] flex flex-col transition-colors duration-300">
                        <div className="flex justify-between items-center mb-6">
                            <div>
                                <h2 className="text-lg font-bold text-slate-900 dark:text-white">Hourly Satisfaction Trend</h2>
                                <p className="text-sm text-slate-500 dark:text-slate-400">Live feedback density across current operating hours</p>
                            </div>
                            <div className="flex items-center gap-4 text-xs font-bold text-slate-500">
                                <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-blue-600"></span> {activeFilter}</div>
                                <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-slate-300"></span> Avg</div>
                            </div>
                        </div>
                        <div className="flex-1">
                            <HourlyTrendChart />
                        </div>
                    </div>
                )}
            </div>

            {/* Right Column (Branch Health) */}
            <div className="w-full xl:w-80 flex flex-col">
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-lg font-bold text-slate-900 dark:text-white">Branch Health</h2>
                    <button className="text-blue-600 text-sm font-bold hover:text-blue-700">View Map</button>
                </div>

                <div className="flex flex-col gap-4">
                    {combinedLoading ? (
                        [...Array(3)].map((_, i) => (
                            <div key={i} className="bg-white dark:bg-slate-800 rounded-2xl p-5 shadow-sm border border-slate-100 dark:border-slate-700 animate-pulse">
                                <div className="flex items-center gap-3 mb-3">
                                    <div className="w-10 h-10 rounded-xl bg-slate-200 dark:bg-slate-700"></div>
                                    <div className="flex-1">
                                        <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-24 mb-2"></div>
                                        <div className="h-3 bg-slate-200 dark:bg-slate-700 rounded w-16"></div>
                                    </div>
                                </div>
                                <div className="h-2 bg-slate-200 dark:bg-slate-700 rounded-full mt-4"></div>
                            </div>
                        ))
                    ) : branches.length > 0 ? (
                        branches.map(branch => {
                            const colors = healthColor(branch.health);
                            return (
                                <div key={branch.id} className="bg-white dark:bg-slate-800 rounded-2xl p-5 shadow-sm border border-slate-100 dark:border-slate-700 hover:shadow-md dark:hover:border-slate-600 transition-all cursor-pointer">
                                    <div className="flex items-start justify-between mb-3">
                                        <div className="flex items-center gap-3">
                                            <div className={`w-10 h-10 rounded-xl ${colors.bg} ${colors.text} flex items-center justify-center`}>
                                                <MapPin size={20} />
                                            </div>
                                            <div>
                                                <h3 className="font-bold text-slate-900 dark:text-white">{branch.name}</h3>
                                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{branch.responses} responses {activeFilter.toLowerCase()}</p>
                                            </div>
                                        </div>
                                        <span className={`text-[10px] font-bold px-2 py-1 ${colors.badge} rounded-md`}>{branch.health}</span>
                                    </div>
                                    <div className="mt-4">
                                        <div className="flex justify-between text-xs mb-1">
                                            <span className="font-medium text-slate-500 dark:text-slate-400">Health Score</span>
                                            <span className="font-bold text-slate-900 dark:text-white">{branch.score}/100</span>
                                        </div>
                                        <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                                            <div className={`h-full ${colors.bar} rounded-full`} style={{ width: `${branch.score}%` }}></div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })
                    ) : (
                        <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-sm border border-slate-100 dark:border-slate-700 text-center text-slate-500 dark:text-slate-400">
                            <MapPin size={32} className="mx-auto mb-3 opacity-50" />
                            <p className="text-sm font-medium">No branch data yet</p>
                            <p className="text-xs mt-1">Add locations and collect feedback to see health metrics.</p>
                        </div>
                    )}

                    {/* Add New Location Button */}
                    <button
                        onClick={() => setShowAddLocation(true)}
                        className="mt-2 w-full py-4 border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-2xl flex items-center justify-center gap-2 text-slate-500 dark:text-slate-400 font-bold hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200 transition-colors hover:border-blue-300 dark:hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400"
                    >
                        <Plus size={18} />
                        Add New Location
                    </button>
                </div>
            </div>

        </div>
    );
}
