import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { FiMail, FiLock, FiActivity, FiX } from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext';
import { ROLE_REDIRECT } from '../../config/navItems';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import api from '../../api/axios';
import toast from 'react-hot-toast';

const LoginPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();

  const [formData, setFormData] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);

  // Forgot password modal (Sprint 1 UC04)
  const [showForgot, setShowForgot] = useState(false);
  const [resetStep, setResetStep] = useState(1);
  const [resetForm, setResetForm] = useState({ email: '', code: '', newPassword: '' });
  const [resetLoading, setResetLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.email) newErrors.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(formData.email)) newErrors.email = 'Enter a valid email';
    if (!formData.password) newErrors.password = 'Password is required';
    return newErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setIsLoading(true);
    try {
      const user = await login(formData.email, formData.password);
      const from = location.state?.from?.pathname || ROLE_REDIRECT[user.role] || '/';
      navigate(from, { replace: true });
    } catch (error) {
      const message = error.response?.data?.message || 'Login failed. Please try again.';
      toast.error(message);
      if (error.response?.status === 401) {
        setErrors({ password: 'Invalid email or password' });
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendResetCode = async (e) => {
    e.preventDefault();
    setResetLoading(true);
    try {
      const { data } = await api.post('/auth/forgot-password', { email: resetForm.email });
      toast.success(data.message || 'Reset code sent!');
      if (data.data?.devCode) {
        toast(`Dev OTP Code: ${data.data.devCode}`, { duration: 10000 });
        setResetForm((f) => ({ ...f, code: data.data.devCode }));
      }
      setResetStep(2);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not request reset code');
    } finally {
      setResetLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setResetLoading(true);
    try {
      await api.post('/auth/reset-password', resetForm);
      toast.success('Password reset! You can now sign in.');
      setShowForgot(false);
      setResetStep(1);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Password reset failed');
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-blush-50">
      {/* Left Panel */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden flex-col justify-between p-12 bg-gradient-to-br from-rose-100 via-pink-50 to-white border-r border-rose-100">
        <div className="absolute top-0 left-0 w-96 h-96 bg-rose-300/25 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2" />
        <div className="absolute bottom-0 right-0 w-96 h-96 bg-pink-300/25 rounded-full blur-3xl translate-x-1/2 translate-y-1/2" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-rose-500 to-pink-400 flex items-center justify-center shadow-md">
            <FiActivity className="w-5 h-5 text-white" />
          </div>
          <span className="text-ink font-bold text-lg">MedTracker</span>
        </div>

        <div className="relative z-10 space-y-6">
          <div className="space-y-3">
            <h1 className="text-5xl font-bold text-ink leading-tight">
              Smart Medication
              <span className="block gradient-text">Health Tracker</span>
            </h1>
            <p className="text-ink-soft text-lg leading-relaxed max-w-md">
              Compassionate Alzheimer&apos;s care, intelligent reminders, AI risk prediction,
              prescriptions, and connected caregiver &amp; doctor portals.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            {['Smart Reminders', 'AI Risk Detection', 'Prescriptions & Plans', 'Doctor & Caregiver', 'Audit Security'].map((f) => (
              <span key={f} className="px-3.5 py-1.5 bg-white/80 border border-rose-200 rounded-full text-rose-700 text-xs font-semibold shadow-sm">
                ✦ {f}
              </span>
            ))}
          </div>
        </div>

        <div className="relative z-10 grid grid-cols-3 gap-4">
          {[
            { value: '12', label: 'Core Modules' },
            { value: '4', label: 'User Portals' },
            { value: '99.5%', label: 'Target Uptime' },
          ].map((stat) => (
            <div key={stat.label} className="glass-card p-4 text-center">
              <div className="text-2xl font-bold gradient-text">{stat.value}</div>
              <div className="text-ink-muted text-xs mt-1 font-medium">{stat.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Right Panel */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 lg:p-12">
        <div className="w-full max-w-md glass-card p-8 animate-slide-up">
          <div className="flex items-center gap-3 mb-6 lg:hidden">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-rose-500 to-pink-400 flex items-center justify-center">
              <FiActivity className="w-4 h-4 text-white" />
            </div>
            <span className="text-ink font-bold">MedTracker</span>
          </div>

          <div className="mb-7">
            <h2 className="text-3xl font-bold text-ink">Welcome back</h2>
            <p className="text-ink-muted mt-1.5 text-sm">Sign in to your account to continue</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <Input
              id="email"
              name="email"
              type="email"
              label="Email Address"
              placeholder="you@example.com"
              icon={FiMail}
              value={formData.email}
              onChange={handleChange}
              error={errors.email}
              autoComplete="email"
            />

            <Input
              id="password"
              name="password"
              type="password"
              label="Password"
              placeholder="Enter your password"
              icon={FiLock}
              value={formData.password}
              onChange={handleChange}
              error={errors.password}
              autoComplete="current-password"
            />

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => { setShowForgot(true); setResetStep(1); }}
                className="text-xs font-semibold text-rose-600 hover:text-rose-700"
              >
                Forgot password?
              </button>
            </div>

            <Button type="submit" fullWidth isLoading={isLoading}>
              {isLoading ? 'Signing in...' : 'Sign In'}
            </Button>
          </form>

          <div className="flex items-center gap-4 my-6">
            <div className="flex-1 h-px bg-rose-100" />
            <span className="text-ink-muted text-xs">or</span>
            <div className="flex-1 h-px bg-rose-100" />
          </div>

          <p className="text-center text-ink-muted text-sm">
            Don&apos;t have an account?{' '}
            <Link to="/register" className="text-rose-600 hover:text-rose-700 font-semibold">
              Create one free
            </Link>
          </p>
        </div>
      </div>

      {/* Forgot Password Modal */}
      {showForgot && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-rose-950/30 backdrop-blur-sm">
          <div className="bg-white border border-rose-100 rounded-3xl shadow-2xl w-full max-w-md p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-ink">Password Recovery</h3>
              <button onClick={() => setShowForgot(false)} className="text-ink-muted hover:text-ink"><FiX /></button>
            </div>
            {resetStep === 1 ? (
              <form onSubmit={handleSendResetCode} className="space-y-4">
                <p className="text-xs text-ink-muted">Enter your registered email to receive a 6-digit reset code.</p>
                <Input type="email" label="Email Address" required value={resetForm.email} onChange={(e) => setResetForm({ ...resetForm, email: e.target.value })} />
                <Button type="submit" fullWidth isLoading={resetLoading}>Send Reset Code</Button>
              </form>
            ) : (
              <form onSubmit={handleResetPassword} className="space-y-4">
                <Input label="6-Digit Code" required value={resetForm.code} onChange={(e) => setResetForm({ ...resetForm, code: e.target.value })} />
                <Input type="password" label="New Password" required value={resetForm.newPassword} onChange={(e) => setResetForm({ ...resetForm, newPassword: e.target.value })} />
                <Button type="submit" fullWidth isLoading={resetLoading}>Reset Password</Button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default LoginPage;
