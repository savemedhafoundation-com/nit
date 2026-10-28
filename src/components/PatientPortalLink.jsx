import { useSyncExternalStore } from 'react';
import { Link } from 'react-router-dom';
import { getPatientToken, subscribePatientSession } from '../utils/patientSession';

export default function PatientPortalLink({ onClick, className = '' }) {
  const token = useSyncExternalStore(subscribePatientSession, getPatientToken, () => '');
  return <Link to={token ? '/dashboard' : '/login'} onClick={onClick} className={className}>{token ? 'My dashboard' : 'Patient login'}</Link>;
}
