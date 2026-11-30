import { Navigate, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { useAdminAuth } from '../context/AdminAuthContext';

export function RequireAdmin({ children }: { children: ReactNode }) {
  const { currentUser, adminProfile, isAuthorized, loading } = useAdminAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="min-h-screen bg-[#F7F6FA] flex items-center justify-center"
      >
        <div className="flex items-center gap-2.5 text-sm text-[#3E3D52]">
          <Loader2 className="w-5 h-5 animate-spin text-[#5B105C]" />
          <span>Verifying administrator session...</span>
        </div>
      </div>
    );
  }

  if (!currentUser || !adminProfile || !isAuthorized || currentUser.uid !== adminProfile.uid) {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
  }

  return <>{children}</>;
}
