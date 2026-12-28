import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';

interface Props {
  children: React.ReactNode;
}

/** Single-role route guard requiring an authenticated user. */
const RoleRoute: React.FC<Props> = ({ children }) => {
  const { user, isAuthenticated, isLoading } = useAuth();

  if (isLoading) return (
    <div className="min-h-screen flex items-center justify-center bg-white">
      <div className="w-8 h-8 border-2 border-[#DC2626]/20 border-t-[#DC2626] rounded-full animate-spin" />
    </div>
  );

  if (!isAuthenticated || !user) return <Navigate to="/login" replace />;
  return <>{children}</>;
};

export default RoleRoute;
