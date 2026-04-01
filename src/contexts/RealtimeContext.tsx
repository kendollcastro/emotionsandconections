import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { ReactNode } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from './AuthContext';

interface FeedbackEvent {
    id: string;
    location_id: string;
    rating_score: number;
    rating_label: string;
    created_at: string;
}

interface LocationEvent {
    id: string;
    name: string;
    action: 'INSERT' | 'UPDATE' | 'DELETE';
}

interface RealtimeContextType {
    lastFeedback: FeedbackEvent | null;
    lastLocationChange: LocationEvent | null;
    feedbackCount: number;
    refreshTrigger: number;
    triggerRefresh: () => void;
}

const RealtimeContext = createContext<RealtimeContextType>({
    lastFeedback: null,
    lastLocationChange: null,
    feedbackCount: 0,
    refreshTrigger: 0,
    triggerRefresh: () => {},
});

export const useRealtime = () => useContext(RealtimeContext);

export const RealtimeProvider = ({ children }: { children: ReactNode }) => {
    const { companyId } = useAuth();
    const [lastFeedback, setLastFeedback] = useState<FeedbackEvent | null>(null);
    const [lastLocationChange, setLastLocationChange] = useState<LocationEvent | null>(null);
    const [feedbackCount, setFeedbackCount] = useState(0);
    const [refreshTrigger, setRefreshTrigger] = useState(0);

    const triggerRefresh = useCallback(() => {
        setRefreshTrigger(prev => prev + 1);
    }, []);

    useEffect(() => {
        if (!companyId) return;

        // Listen to new feedback inserts
        const feedbackChannel = supabase
            .channel('feedback-changes')
            .on(
                'postgres_changes',
                {
                    event: 'INSERT',
                    schema: 'public',
                    table: 'feedback',
                },
                (payload) => {
                    const fb = payload.new as FeedbackEvent;
                    setLastFeedback(fb);
                    setFeedbackCount(prev => prev + 1);
                    triggerRefresh();
                }
            )
            .subscribe();

        // Listen to location changes
        const locationChannel = supabase
            .channel('location-changes')
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'locations',
                },
                (payload) => {
                    const eventType = payload.eventType as 'INSERT' | 'UPDATE' | 'DELETE';
                    const data = payload.new || payload.old;
                    setLastLocationChange({
                        id: (data as any)?.id || '',
                        name: (data as any)?.name || '',
                        action: eventType,
                    });
                    triggerRefresh();
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(feedbackChannel);
            supabase.removeChannel(locationChannel);
        };
    }, [companyId, triggerRefresh]);

    return (
        <RealtimeContext.Provider value={{ lastFeedback, lastLocationChange, feedbackCount, refreshTrigger, triggerRefresh }}>
            {children}
        </RealtimeContext.Provider>
    );
};
