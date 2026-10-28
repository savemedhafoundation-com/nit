import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { loginPatient } from '../services/api';
import SEO from '../components/SEO';
import GoogleSignIn from '../components/GoogleSignIn';
import { clearPatientSession, savePatientSession } from '../utils/patientSession';

const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);

  const handleChange = event => {
    const { name, value } = event.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async event => {
    event.preventDefault();
    if (isLoading || googleBusy) return;
    setIsLoading(true);
    setError('');

    try {
      const data = await loginPatient(formData);
      if (typeof data?.token !== 'string' || !data.token.trim()) {
        clearPatientSession();
        setError('Unable to complete sign-in. Please try again.');
        return;
      }
      if (data.role !== 'patient') {
        clearPatientSession();
        setError('Staff accounts use the staff sign-in page. Please use a patient account here.');
        return;
      }
      savePatientSession(data.token);
      const destination = location.state?.from;
      navigate(typeof destination === 'string' && (destination === '/dashboard' || destination.startsWith('/dashboard/')) ? destination : '/dashboard', { replace: true });
    } catch (err) {
      setError(!err.response || err.response.status >= 500
        ? 'Unable to connect to the sign-in service right now. Please try again shortly.'
        : err.response.data?.message || 'Invalid email or password.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-primary-50 via-slate-50 to-accent-100 px-4">
      <SEO
        title="Patient Login | NIT Care"
        description="Log in to the NIT Care patient portal to view your Natural Immunotherapy dashboard."
        canonical="/login"
        noIndex
      />
      <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-xl shadow-primary-100">
        <h1 className="text-2xl font-semibold text-slate-900">Patient Portal</h1>
        <p className="mt-2 text-sm text-slate-500">Log in to view your personalized dashboard.</p>

        {error && (
          <div role="alert" className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">
            {error}
          </div>
        )}

        <GoogleSignIn disabled={isLoading} onBusyChange={setGoogleBusy} />

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <fieldset disabled={isLoading || googleBusy} className="space-y-4">
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-slate-700">
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="username"
              required
              value={formData.email}
              onChange={handleChange}
              className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm shadow-sm focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-200"
              placeholder="you@email.com"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-slate-700">
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              value={formData.password}
              onChange={handleChange}
              className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm shadow-sm focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-200"
              placeholder="Enter your password"
            />
          </div>

          <button
            type="submit"
            disabled={isLoading || googleBusy}
            className="w-full rounded-full bg-primary-500 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-primary-200 transition hover:-translate-y-0.5 hover:bg-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-300 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isLoading ? 'Signing in...' : 'Login'}
          </button>
          </fieldset>
        </form>

        <div className="mt-6 text-center text-sm text-slate-500">
          Need an account?{' '}
          <Link to="/register" className="font-semibold text-primary-500 hover:text-primary-600">
            Register
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Login;
