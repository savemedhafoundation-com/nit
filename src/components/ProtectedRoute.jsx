import { Fragment, useSyncExternalStore } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { getPatientToken, subscribePatientSession } from '../utils/patientSession';

const ProtectedRoute = ({ children }) => {
  const token = useSyncExternalStore(subscribePatientSession, getPatientToken, () => '');
  const location = useLocation();
  if (!token) return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  return <Fragment key={token}>{children || <Outlet />}</Fragment>;
};
export default ProtectedRoute;
