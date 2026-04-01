import { createContext, useContext, useEffect, useState, useRef } from 'react';
import { supabase } from '../lib/supabase';
import type { User, Session } from '@supabase/supabase-js';

type AuthContextType = {
    user: User | null;
    session: Session | null;
    companyId: string | null;
    isLoading: boolean;
};

const AuthContext = createContext<AuthContextType>({
    user: null,
    session: null,
    companyId: null,
    isLoading: true,
});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
    const [user, setUser] = useState<User | null>(null);
    const [session, setSession] = useState<Session | null>(null);
    const [companyId, setCompanyId] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const mountedRef = useRef(true);

    const fetchUserCompany = async (userId: string) => {
        try {
            const { data, error } = await supabase
                .from('companies')
                .select('id')
                .eq('owner_id', userId)
                .single();

            if (data && !error) {
                setCompanyId(data.id);
            } else {
                setCompanyId(null);
            }
        } catch (error) {
            console.error("Error fetching company:", error);
            setCompanyId(null);
        }
    };

    useEffect(() => {
        mountedRef.current = true;

        // Failsafe: always resolve loading after 5s no matter what
        const failsafe = setTimeout(() => {
            if (mountedRef.current) {
                console.warn("[AuthContext] Failsafe: forced loading false");
                setIsLoading(false);
            }
        }, 5000);

        const initAuth = async () => {
            try {
                const { data: { session: activeSession }, error } = await supabase.auth.getSession();
                if (error) console.error("[AuthContext] getSession error:", error);

                if (!mountedRef.current) return;

                setSession(activeSession);
                setUser(activeSession?.user ?? null);

                if (activeSession?.user) {
                    await fetchUserCompany(activeSession.user.id);
                } else {
                    setCompanyId(null);
                }
            } catch (err) {
                console.error("[AuthContext] initAuth error:", err);
            } finally {
                if (mountedRef.current) {
                    setIsLoading(false);
                }
            }
        };

        initAuth();

        const { data: { subscription } } = supabase.auth.onAuthStateChange((event, newSession) => {
            if (!mountedRef.current) return;
            console.log("[AuthContext] auth event:", event);

            setSession(newSession);
            setUser(newSession?.user ?? null);

            if (newSession?.user) {
                fetchUserCompany(newSession.user.id);
            } else {
                setCompanyId(null);
            }
            setIsLoading(false);
        });

        return () => {
            mountedRef.current = false;
            clearTimeout(failsafe);
            subscription.unsubscribe();
        };
    }, []);

    return (
        <AuthContext.Provider value={{ user, session, companyId, isLoading }}>
            {children}
        </AuthContext.Provider>
    );
};
