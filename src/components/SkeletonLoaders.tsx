

type SkeletonProps = {
    className?: string;
};

export function Skeleton({ className = '' }: SkeletonProps) {
    return (
        <div className={`animate-pulse bg-slate-200 dark:bg-slate-700 rounded-md ${className}`}></div>
    );
}

export function KPICardSkeleton() {
    return (
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-sm border border-slate-100 dark:border-slate-700 flex flex-col gap-4">
            <div className="flex justify-between items-start">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-6 w-6 rounded-md" />
            </div>
            <div className="flex flex-col gap-3 mt-1">
                <div className="flex items-center gap-3">
                    <Skeleton className="h-10 w-28" />
                    <Skeleton className="h-5 w-16 rounded-full" />
                </div>
                <Skeleton className="h-3 w-40" />
            </div>
        </div>
    );
}

export function ChartSkeleton() {
    return (
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-sm border border-slate-100 dark:border-slate-700 flex flex-col">
            <div className="flex justify-between items-center mb-6">
                <div className="flex items-center gap-3">
                    <Skeleton className="h-10 w-10 rounded-xl" />
                    <div className="space-y-2">
                        <Skeleton className="h-5 w-32" />
                        <Skeleton className="h-3 w-48" />
                    </div>
                </div>
                <Skeleton className="h-8 w-8 rounded-lg" />
            </div>
            <div className="flex-1 w-full min-h-[300px] flex items-end gap-2 pb-6">
                {/* Mock Bar Chart Sequence */}
                <Skeleton className="w-1/12 h-[20%] rounded-t-sm" />
                <Skeleton className="w-1/12 h-[45%] rounded-t-sm" />
                <Skeleton className="w-1/12 h-[60%] rounded-t-sm" />
                <Skeleton className="w-1/12 h-[35%] rounded-t-sm" />
                <Skeleton className="w-1/12 h-[80%] rounded-t-sm" />
                <Skeleton className="w-1/12 h-[50%] rounded-t-sm" />
                <Skeleton className="w-1/12 h-[90%] rounded-t-sm" />
                <Skeleton className="w-1/12 h-[70%] rounded-t-sm" />
                <Skeleton className="w-1/12 h-[40%] rounded-t-sm" />
                <Skeleton className="w-1/12 h-[85%] rounded-t-sm" />
                <Skeleton className="w-1/12 h-[65%] rounded-t-sm" />
                <Skeleton className="w-1/12 h-[30%] rounded-t-sm" />
            </div>
        </div>
    );
}
