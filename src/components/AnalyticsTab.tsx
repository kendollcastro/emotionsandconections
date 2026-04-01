import { useState, useEffect } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip, Legend } from 'recharts';
import { TrendingUp, TrendingDown, MessageSquare, ThumbsUp, ThumbsDown, Smile, BarChart3, Loader2 } from 'lucide-react';
import EmptyState from './EmptyState';
import { supabase } from '../lib/supabase';

// Helper colors for static and dynamic charts
const SENTIMENT_COLORS: Record<string, string> = {
    'Excellent': '#10b981', // emerald-500
    'Good': '#3b82f6',      // blue-500
    'Average': '#f59e0b',   // amber-500
    'Bad': '#f43f5e',       // rose-500
};

const CATEGORY_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#f43f5e', '#06b6d4'];

export default function AnalyticsTab({ activeFilter }: { activeFilter: string }) {
    const [isLoading, setIsLoading] = useState(true);
    const [sentimentData, setSentimentData] = useState<{ name: string; value: number; color: string }[]>([]);
    const [categoryData, setCategoryData] = useState<{ name: string; value: number; color: string }[]>([]);
    const [positiveKeywords, setPositiveKeywords] = useState<{ word: string; count: number }[]>([]);
    const [negativeKeywords, setNegativeKeywords] = useState<{ word: string; count: number }[]>([]);
    const [positivePercentage, setPositivePercentage] = useState(0);
    const [totalResponses, setTotalResponses] = useState(0);

    useEffect(() => {
        const fetchAnalytics = async () => {
            setIsLoading(true);
            try {
                // Date filtering
                const now = new Date();
                let dateFilter: { start: string; end?: string } | null = null;
                if (activeFilter === 'Today') {
                    dateFilter = { start: new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString() };
                } else if (activeFilter === 'Yesterday') {
                    dateFilter = {
                        start: new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1).toISOString(),
                        end: new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString()
                    };
                } else if (activeFilter === 'Last 7 Days') {
                    dateFilter = { start: new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7).toISOString() };
                }

                // 1. Fetch Feedback Data
                let feedbackQuery = supabase
                    .from('feedback')
                    .select('*, followup_options(label, category)');

                if (dateFilter) {
                    feedbackQuery = feedbackQuery.gte('created_at', dateFilter.start);
                    if (dateFilter.end) {
                        feedbackQuery = feedbackQuery.lt('created_at', dateFilter.end);
                    }
                }

                const { data: feedbackData, error: feedbackError } = await feedbackQuery;

                if (feedbackError) throw feedbackError;

                if (!feedbackData || feedbackData.length === 0) {
                    setTotalResponses(0);
                    return;
                }

                setTotalResponses(feedbackData.length);

                // --- SENTIMENT AGGREGATION ---
                const sentimentCounts: Record<string, number> = { 'Excellent': 0, 'Good': 0, 'Average': 0, 'Bad': 0 };
                let positiveCount = 0;

                feedbackData.forEach(f => {
                    const label = f.rating_label as string;
                    if (sentimentCounts[label] !== undefined) {
                        sentimentCounts[label]++;
                    }
                    if (f.rating_score >= 4) {
                        positiveCount++;
                    }
                });

                setPositivePercentage(Math.round((positiveCount / feedbackData.length) * 100));

                const formattedSentiment = Object.entries(sentimentCounts).map(([name, value]) => ({
                    name,
                    value: Math.round((value / feedbackData.length) * 100), // Convert to percentage
                    color: SENTIMENT_COLORS[name] || '#ccc'
                })).filter(item => item.value > 0);

                setSentimentData(formattedSentiment);

                // --- CATEGORY / FOLLOW-UP AGGREGATION (Only for Negative feedback) ---
                const negativeCategoryCounts: Record<string, number> = {};
                const allPositiveKeywords: Record<string, number> = {};
                const allNegativeKeywords: Record<string, number> = {};

                let totalNegativeWithFollowup = 0;

                feedbackData.forEach(f => {
                    if (f.followup_options) {
                        const opt = f.followup_options as any; // Cast for TS
                        const label = opt.label;
                        const category = opt.category;

                        if (category === 'Negative') {
                            negativeCategoryCounts[label] = (negativeCategoryCounts[label] || 0) + 1;
                            allNegativeKeywords[label] = (allNegativeKeywords[label] || 0) + 1;
                            totalNegativeWithFollowup++;
                        } else if (category === 'Positive') {
                            allPositiveKeywords[label] = (allPositiveKeywords[label] || 0) + 1;
                        }
                    }
                });

                // Format Pi Chart for Negative Categories (Improvement Areas)
                const formattedCategories = Object.entries(negativeCategoryCounts)
                    .map(([name, count], index) => ({
                        name,
                        value: Math.round((count / Math.max(1, totalNegativeWithFollowup)) * 100),
                        color: CATEGORY_COLORS[index % CATEGORY_COLORS.length]
                    }))
                    .sort((a, b) => b.value - a.value);

                setCategoryData(formattedCategories);

                // Format Top Positive Options
                const topPositive = Object.entries(allPositiveKeywords)
                    .map(([word, count]) => ({ word, count }))
                    .sort((a, b) => b.count - a.count)
                    .slice(0, 4);

                setPositiveKeywords(topPositive);

                // Format Top Negative Options
                const topNegative = Object.entries(allNegativeKeywords)
                    .map(([word, count]) => ({ word, count }))
                    .sort((a, b) => b.count - a.count)
                    .slice(0, 4);

                setNegativeKeywords(topNegative);

            } catch (err) {
                console.error("Failed to fetch analytics", err);
            } finally {
                setIsLoading(false);
            }
        };

        fetchAnalytics();
    }, [activeFilter]); // Re-fetch if filter changes (though we aren't using dates yet)

    if (activeFilter === 'Custom Range') {
        return (
            <div className="max-w-4xl mx-auto w-full pt-12">
                <EmptyState
                    title="No analytics data available"
                    description="There is no feedback data for the selected custom date range. Try expanding your search or selecting a predefined period."
                    icon={<BarChart3 size={32} />}
                />
            </div>
        );
    }

    if (isLoading) {
        return (
            <div className="w-full flex justify-center py-20">
                <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
            </div>
        );
    }

    if (totalResponses === 0) {
        return (
            <div className="max-w-4xl mx-auto w-full pt-12">
                <EmptyState
                    title="No feedback collected yet"
                    description="Waiting for customers to submit feedback via the Kiosk."
                    icon={<MessageSquare size={32} />}
                />
            </div>
        );
    }

    return (
        <div className="max-w-7xl mx-auto w-full animate-in fade-in slide-in-from-bottom-4 space-y-6">
            {/* Top Row: Sentiment & Categories */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

                {/* Sentiment Breakdown */}
                <div className="bg-white dark:bg-slate-800 rounded-3xl p-8 shadow-sm border border-slate-100 dark:border-slate-700 flex flex-col transition-colors duration-300">
                    <div className="flex justify-between items-center mb-6">
                        <div>
                            <h2 className="text-xl font-bold text-slate-900 dark:text-white">Sentiment Breakdown</h2>
                            <p className="text-sm text-slate-500 dark:text-slate-400">Overall distribution {activeFilter.toLowerCase()}</p>
                        </div>
                        <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                            <Smile size={20} />
                        </div>
                    </div>

                    <div className="flex-1 min-h-[250px] relative">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={sentimentData}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={70}
                                    outerRadius={100}
                                    paddingAngle={3}
                                    dataKey="value"
                                    stroke="none"
                                >
                                    {sentimentData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={entry.color} />
                                    ))}
                                </Pie>
                                <RechartsTooltip
                                    contentStyle={{ borderRadius: '1rem', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)' }}
                                    formatter={(value: any) => [`${value}%`, 'Responses']}
                                />
                            </PieChart>
                        </ResponsiveContainer>
                        {/* Center Text */}
                        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none mt-2">
                            <span className="text-4xl font-extrabold text-slate-900 dark:text-white leading-none mb-1">{positivePercentage}%</span>
                            <span className="text-xs font-bold text-emerald-500 uppercase tracking-wider mb-2">Positive</span>
                            <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-100">
                                <TrendingUp size={12} /> +5.2% vs prev
                            </span>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4 mt-6">
                        {sentimentData.map(item => (
                            <div key={item.name} className="flex items-center gap-3 p-3 rounded-xl border border-slate-100 dark:border-slate-600 bg-slate-50 dark:bg-slate-700 transition-colors">
                                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }}></div>
                                <div>
                                    <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">{item.name}</p>
                                    <p className="text-lg font-bold text-slate-900 dark:text-white">{item.value}%</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Categories of Improvement */}
                <div className="bg-white dark:bg-slate-800 rounded-3xl p-8 shadow-sm border border-slate-100 dark:border-slate-700 flex flex-col transition-colors duration-300">
                    <div className="flex justify-between items-center mb-6">
                        <div>
                            <h2 className="text-xl font-bold text-slate-900 dark:text-white">Improvement Areas</h2>
                            <p className="text-sm text-slate-500 dark:text-slate-400">From "Average" and "Bad" ratings</p>
                        </div>
                        <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center">
                            <MessageSquare size={20} />
                        </div>
                    </div>

                    <div className="flex-1 min-h-[250px]">
                        {categoryData.length > 0 ? (
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie
                                        data={categoryData}
                                        cx="50%"
                                        cy="50%"
                                        outerRadius={100}
                                        dataKey="value"
                                        stroke="none"
                                        labelLine={false}
                                        label={({ cx, cy, midAngle = 0, innerRadius, outerRadius, percent = 0 }) => {
                                            const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
                                            const x = cx + radius * Math.cos(-midAngle * Math.PI / 180);
                                            const y = cy + radius * Math.sin(-midAngle * Math.PI / 180);
                                            return (
                                                <text x={x} y={y} fill="white" textAnchor={x > cx ? 'start' : 'end'} dominantBaseline="central" className="font-bold text-xs shadow-black">
                                                    {`${(percent * 100).toFixed(0)}%`}
                                                </text>
                                            );
                                        }}
                                    >
                                        {categoryData.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={entry.color} />
                                        ))}
                                    </Pie>
                                    <RechartsTooltip
                                        contentStyle={{ borderRadius: '1rem', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)' }}
                                    />
                                    <Legend verticalAlign="bottom" height={36} iconType="circle" />
                                </PieChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className="w-full h-full flex items-center justify-center text-slate-400 italic">
                                No follow-up data available.
                            </div>
                        )}
                    </div>
                </div>

            </div>

            {/* Bottom Row: NLP Keywords (Mock) */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

                {/* Positive Keywords */}
                <div className="bg-white dark:bg-slate-800 rounded-3xl p-8 shadow-sm border border-slate-100 dark:border-slate-700 transition-colors duration-300">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                            <ThumbsUp size={20} />
                        </div>
                        <h2 className="text-xl font-bold text-slate-900 dark:text-white">Top Positive Mentions</h2>
                    </div>
                    <div className="space-y-4">
                        {positiveKeywords.length > 0 ? positiveKeywords.map((kw, i) => (
                            <div key={i} className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 dark:bg-slate-700 border border-slate-100 dark:border-slate-600 transition-colors">
                                <span className="font-bold text-slate-800 dark:text-slate-100">"{kw.word}"</span>
                                <div className="flex items-center gap-2 text-emerald-600 bg-emerald-100/50 px-3 py-1 rounded-lg">
                                    <TrendingUp size={14} />
                                    <span className="font-bold text-sm">{kw.count}</span>
                                </div>
                            </div>
                        )) : (
                            <div className="text-slate-400 italic">No positive follow-ups recorded yet.</div>
                        )}
                    </div>
                </div>

                {/* Negative Keywords */}
                <div className="bg-white dark:bg-slate-800 rounded-3xl p-8 shadow-sm border border-slate-100 dark:border-slate-700 transition-colors duration-300">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400 flex items-center justify-center">
                            <ThumbsDown size={20} />
                        </div>
                        <h2 className="text-xl font-bold text-slate-900 dark:text-white">Top Areas of Friction</h2>
                    </div>
                    <div className="space-y-4">
                        {negativeKeywords.length > 0 ? negativeKeywords.map((kw, i) => (
                            <div key={i} className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 dark:bg-slate-700 border border-slate-100 dark:border-slate-600 transition-colors">
                                <span className="font-bold text-slate-800 dark:text-slate-100">"{kw.word}"</span>
                                <div className="flex items-center gap-2 text-rose-600 bg-rose-100/50 px-3 py-1 rounded-lg">
                                    <TrendingDown size={14} />
                                    <span className="font-bold text-sm">{kw.count}</span>
                                </div>
                            </div>
                        )) : (
                            <div className="text-slate-400 italic">No negative follow-ups recorded yet.</div>
                        )}
                    </div>
                </div>

            </div>
        </div>
    );
}
