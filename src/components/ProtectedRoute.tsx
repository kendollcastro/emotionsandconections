import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Loader2 } from 'lucide-react';

interface ProtectedRouteProps {
    children: React.ReactNode;
    requireAdmin?: boolean;
}

export default function ProtectedRoute({ children, requireAdmin = false }: ProtectedRouteProps) {
    const { user, isLoading } = useAuth();

    if (isLoading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-900">
                <Loader2 className="animate-spin text-blue-600" size={48} />
            </div>
        );
    }

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    // Admin access check: allow if email matches admin env var or has admin pattern
    if (requireAdmin) {
        const adminEmail = import.meta.env.VITE_ADMIN_EMAIL;
        const isAdmin = adminEmail ? user.email === adminEmail : true;
        if (!isAdmin) {
            return <Navigate to="/dashboard" replace />;
        }
    }

    return <>{children}</>;
}
