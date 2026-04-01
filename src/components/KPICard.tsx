import type { ReactNode } from 'react';

type KPICardProps = {
    title: string;
    icon?: ReactNode;
    value: string;
    trendValue?: ReactNode;
    trendType?: 'positive' | 'negative' | 'neutral';
    subtitle?: string;
};

export default function KPICard({ title, icon, value, trendValue, trendType = 'neutral', subtitle }: KPICardProps) {
    const trendColors = {
        positive: 'text-emerald-500 bg-emerald-50 dark:bg-emerald-900/30 dark:text-emerald-400',
        negative: 'text-rose-500 bg-rose-50 dark:bg-rose-900/30 dark:text-rose-400',
        neutral: 'text-slate-500 bg-slate-100 dark:bg-slate-800 dark:text-slate-400'
    };

    return (
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-sm border border-slate-100 dark:border-slate-700 flex flex-col gap-4 transition-all hover:shadow-md dark:hover:border-slate-600">
            <div className="flex justify-between items-start">
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">{title}</span>
                {icon && <div className="text-slate-400">{icon}</div>}
            </div>

            <div className="flex flex-col gap-1">
                <div className="flex items-center gap-3">
                    <span className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">{value}</span>
                    {trendValue && (
                        <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${trendColors[trendType]}`}>
                            {trendValue}
                        </span>
                    )}
                </div>
                {subtitle && <span className="text-xs text-slate-400 dark:text-slate-500 font-medium">{subtitle}</span>}
            </div>
        </div>
    );
}
