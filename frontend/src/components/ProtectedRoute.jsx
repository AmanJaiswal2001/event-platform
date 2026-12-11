import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { PageLoader } from './ui';

/** Renders child routes only for logged-in organizations */
export default function ProtectedRoute() {
  const { org, loading } = useAuth();
  const location = useLocation();

  if (loading) return <PageLoader />;
  if (!org) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <Outlet />;
}

/** Login / signup pages: send already logged-in users to the dashboard */
export function GuestRoute() {
  const { org, loading } = useAuth();
  if (loading) return <PageLoader />;
  if (org) return <Navigate to="/dashboard" replace />;
  return <Outlet />;
}
