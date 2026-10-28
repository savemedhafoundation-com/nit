import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { registerPatient } from '../services/api';
import SEO from '../components/SEO';
import GoogleSignIn from '../components/GoogleSignIn';
import { clearPatientSession, savePatientSession } from '../utils/patientSession';

const Register = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    dateOfBirth: '',
    sex: 'unknown',
    password: '',
    confirmPassword: '',
  });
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
    setError('');

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    if (Array.from(formData.password).length < 15) {
      setError('Use a passphrase with at least 15 characters.');
      return;
    }
    if (new TextEncoder().encode(formData.password).length > 72) {
      setError('This passphrase is too long. Try fewer characters or emoji.');
      return;
    }

    const sanitizedPhone = formData.phone.replace(/\D/g, '');

    if (formData.phone.trim() && (sanitizedPhone.length < 7 || sanitizedPhone.length > 15)) {
      setError('Please enter a phone number with 7 to 15 digits, including country code.');
      return;
    }

    setIsLoading(true);

    try {
      const data = await registerPatient({
        name: formData.name,
        email: formData.email,
        phone: sanitizedPhone,
        dateOfBirth: formData.dateOfBirth,
        sex: formData.sex,
        password: formData.password,
      });

      if (typeof data?.token !== 'string' || !data.token.trim()) {
        clearPatientSession();
        setError('Unable to sign in after registration. Please try the login page.');
        return;
      }
      savePatientSession(data.token);
      navigate('/dashboard');
    } catch (err) {
      setError(!err.response || err.response.status >= 500
        ? 'Unable to connect to the registration service right now. Please try again shortly.'
        : err.response.data?.message || 'Registration failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-r from-[#0a7020] via-[#0c881f] to-[#064d14] px-4">
      <SEO
        title="Create Patient Account | NIT Care"
        description="Create a NIT Care patient account for Natural Immunotherapy dashboard access."
        canonical="/register"
        noIndex
      />
      <div className="w-full max-w-lg rounded-3xl bg-white p-8 shadow-xl shadow-primary-100">
        <h1 className="text-2xl font-semibold text-slate-900">Create a Patient Account</h1>
        <p className="mt-2 text-sm text-slate-500">Register to access your personalized immunotherapy dashboard.</p>

        {error && (
          <div role="alert" className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        <GoogleSignIn disabled={isLoading} onBusyChange={setGoogleBusy} />

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <fieldset disabled={isLoading || googleBusy} className="space-y-4">
          <div>
            <label htmlFor="name" className="block text-sm font-medium text-slate-700">
              Full name
            </label>
            <input
              id="name"
              name="name"
              type="text"
              required
              minLength={2}
              maxLength={60}
              autoComplete="name"
              value={formData.name}
              onChange={handleChange}
              className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm shadow-sm focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-200"
              placeholder="Enter your name"
            />
          </div>

          <div>
            <label htmlFor="email" className="block text-sm font-medium text-slate-700">
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              maxLength={254}
              required
              value={formData.email}
              onChange={handleChange}
              className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm shadow-sm focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-200"
              placeholder="you@email.com"
            />
          </div>

          <div>
            <label htmlFor="phone" className="block text-sm font-medium text-slate-700">
              Phone number (optional)
            </label>
            <div className="mt-2 flex gap-3">
              <div className="flex min-w-[92px] items-center justify-center rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm font-semibold text-slate-600">
                Phone
              </div>
              <input
                id="phone"
                name="phone"
                type="tel"
                inputMode="tel"
                value={formData.phone}
                onChange={handleChange}
                className="flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm shadow-sm focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-200"
                placeholder="Country code + mobile number"
                maxLength={25}
                autoComplete="tel"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium text-slate-700">Date of birth (optional)<input name="dateOfBirth" type="date" value={formData.dateOfBirth} onChange={handleChange} max={new Date().toISOString().slice(0, 10)} className="mt-2 w-full rounded-xl border p-3" /></label>
            <label className="block text-sm font-medium text-slate-700">Sex (optional)<select name="sex" value={formData.sex} onChange={handleChange} className="mt-2 w-full rounded-xl border p-3"><option value="unknown">Not provided</option><option value="female">Female</option><option value="male">Male</option><option value="intersex">Intersex</option></select></label>
          </div>
          <p id="password-guidance" className="text-sm text-slate-600">Use a passphrase with at least 15 characters. A few memorable words work well. The limit is 72 bytes, so emoji and some characters count more.</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-slate-700">
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="new-password"
                required
                value={formData.password}
                onChange={handleChange}
                className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm shadow-sm focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-200"
                placeholder="At least 15 characters"
                aria-describedby="password-guidance"
                minLength={15}
              />
            </div>
            <div>
              <label htmlFor="confirmPassword" className="block text-sm font-medium text-slate-700">
                Confirm password
              </label>
              <input
                id="confirmPassword"
                name="confirmPassword"
                type="password"
                autoComplete="new-password"
                required
                value={formData.confirmPassword}
                onChange={handleChange}
                className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm shadow-sm focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-200"
                placeholder="Repeat your passphrase"
                minLength={15}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading || googleBusy}
            className="w-full rounded-full bg-gradient-to-r from-[#0a7020] via-[#0c881f] to-[#064d14] px-6 py-3 text-sm font-semibold text-white shadow-[0_14px_28px_rgba(7,71,21,0.28)] transition hover:-translate-y-0.5 hover:shadow-[0_18px_34px_rgba(7,71,21,0.36)] focus:outline-none focus:ring-2 focus:ring-[#0c881f]/40 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isLoading ? 'Creating account...' : 'Register'}
          </button>
          </fieldset>
        </form>

        <div className="mt-6 text-center text-sm text-slate-500">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-primary-500 hover:text-primary-600">
            Login
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Register;
