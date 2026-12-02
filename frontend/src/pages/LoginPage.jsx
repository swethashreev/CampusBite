import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  UtensilsCrossed,
  Eye,
  EyeOff,
  Lock,
  IdCard,
  ArrowRight,
  Clock,
  ShieldCheck,
  Sparkles,
  KeyRound,
  Server,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  apiRequest,
  getApiBaseUrl,
  isNativeCapacitor,
  setApiBaseUrl,
} from '../api/client';
import Modal from '../components/Modal';

export default function LoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [registerNumber, setRegisterNumber] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Forgot Password Modal state
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotStep, setForgotStep] = useState(1);
  const [forgotReg, setForgotReg] = useState('');
  const [forgotEmail, setForgotEmail] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [forgotError, setForgotError] = useState('');
  const [forgotBusy, setForgotBusy] = useState(false);

  // Mobile / Capacitor Server URL Settings
  const [serverOpen, setServerOpen] = useState(false);
  const [serverUrl, setServerUrl] = useState(() => getApiBaseUrl() || 'http://10.0.2.2:8000');
  const [serverStatus, setServerStatus] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!registerNumber.trim() || !password) {
      setError('Please enter both your register number and password.');
      return;
    }
    setSubmitting(true);
    try {
      const user = await login(registerNumber, password);
      showToast(`Welcome back, ${user.name}!`);
      navigate(user.role === 'admin' ? '/admin/inventory' : '/student/menu', { replace: true });
    } catch (err) {
      setError(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const quickFill = (reg, pass) => {
    setRegisterNumber(reg);
    setPassword(pass);
    setError('');
  };

  const openForgotModal = () => {
    setForgotStep(1);
    setForgotReg(registerNumber);
    setForgotEmail('');
    setResetToken('');
    setNewPass('');
    setConfirmPass('');
    setForgotError('');
    setForgotOpen(true);
  };

  const handleVerifyIdentity = async (e) => {
    e.preventDefault();
    setForgotError('');
    setForgotBusy(true);
    try {
      const res = await apiRequest('/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({
          register_number: forgotReg.trim(),
          email: forgotEmail.trim(),
        }),
      });
      setResetToken(res.reset_token);
      setForgotStep(2);
    } catch (err) {
      setForgotError(err.message);
    } finally {
      setForgotBusy(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setForgotError('');
    if (newPass.length < 6) {
      setForgotError('New password must be at least 6 characters.');
      return;
    }
    if (newPass !== confirmPass) {
      setForgotError('Passwords do not match.');
      return;
    }
    setForgotBusy(true);
    try {
      await apiRequest('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ reset_token: resetToken, new_password: newPass }),
      });
      showToast('Password reset successfully! You can now log in.');
      setRegisterNumber(forgotReg.trim());
      setPassword('');
      setForgotOpen(false);
    } catch (err) {
      setForgotError(err.message);
    } finally {
      setForgotBusy(false);
    }
  };

  return (
    <div className="min-h-dvh grid grid-cols-1 lg:grid-cols-12 bg-[#FDF7F0]">
      {/* Left Brand Showcase */}
      <aside className="lg:col-span-6 bg-[#2A1810] text-[#FDF7F0] p-8 sm:p-12 lg:p-16 flex flex-col justify-between relative overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute -top-28 -right-28 w-80 h-80 rounded-full bg-[#E8601C]/20 blur-3xl pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute -bottom-32 -left-20 w-96 h-96 rounded-full bg-amber-500/10 blur-3xl pointer-events-none"
        />

        <div className="relative z-10 flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#E8601C] flex items-center justify-center shadow-lg shadow-[#E8601C]/30">
            <UtensilsCrossed className="w-6 h-6 text-white" />
          </div>
          <div>
            <span className="text-xl font-extrabold tracking-tight block leading-none">
              CampusBite
            </span>
            <span className="text-xs text-amber-200/80">College Canteen Pre-Order System</span>
          </div>
        </div>

        <div className="relative z-10 my-10 lg:my-0 space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#3D2418] border border-[#5C3B28] text-xs font-medium text-amber-200">
            <Sparkles className="w-3.5 h-3.5 text-[#FF9B5E]" />
            Skip the lunch-hour queue
          </div>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight text-white">
            Order fresh campus meals in seconds.
          </h1>
          <p className="text-amber-100/80 text-base max-w-lg leading-relaxed">
            Browse live canteen availability, pay online or at the counter, track kitchen progress
            in real time, and pick up your order right when it is hot and ready.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 max-w-lg">
            <div className="rounded-2xl bg-[#382117] border border-[#533526] p-4">
              <Clock className="w-5 h-5 text-[#FF9B5E] mb-2" />
              <div className="font-semibold text-sm text-white">Live Stock & Prep Tracking</div>
              <p className="text-xs text-amber-100/70 mt-1">
                See exact counter stock and get notified when your order is Ready for Pickup.
              </p>
            </div>
            <div className="rounded-2xl bg-[#382117] border border-[#533526] p-4">
              <ShieldCheck className="w-5 h-5 text-emerald-400 mb-2" />
              <div className="font-semibold text-sm text-white">Online or Pay at Counter</div>
              <p className="text-xs text-amber-100/70 mt-1">
                Instant Razorpay digital receipts or quick Pay at Canteen verification.
              </p>
            </div>
          </div>
        </div>

        <div className="relative z-10 text-xs text-amber-200/60">
          CampusBite Portal • Student & Canteen Admin Unified Access
        </div>
      </aside>

      {/* Right Login Card */}
      <main className="lg:col-span-6 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md space-y-6">
          <div className="bg-[#FFFBF6] rounded-3xl border border-[#EEDFCC] shadow-xl shadow-[#2A1810]/5 p-7 sm:p-9">
            <div className="mb-6">
              <h2 className="text-2xl font-extrabold text-[#2A1810]">Sign in to CampusBite</h2>
              <p className="text-sm text-[#6B4C3B] mt-1">
                Use your college register number or assigned admin ID.
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-5 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800 font-medium"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5" noValidate>
              <div>
                <label
                  htmlFor="register-number"
                  className="block text-sm font-semibold text-[#2A1810] mb-1.5"
                >
                  College Register Number
                </label>
                <div className="relative">
                  <IdCard className="w-5 h-5 text-[#8C6D5B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="register-number"
                    name="register_number"
                    type="text"
                    autoComplete="username"
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    enterKeyHint="next"
                    required
                    placeholder="e.g. 22CS101 or ADMIN001"
                    value={registerNumber}
                    onChange={(e) => setRegisterNumber(e.target.value)}
                    className="w-full min-h-[48px] pl-11 pr-4 rounded-xl border border-[#DFC9B2] bg-white text-[#2A1810] placeholder:text-[#A38775] focus:border-[#E8601C] transition-colors"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="password" className="text-sm font-semibold text-[#2A1810]">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={openForgotModal}
                    className="text-xs font-semibold text-[#E8601C] hover:text-[#C84B0E] hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-5 h-5 text-[#8C6D5B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    enterKeyHint="done"
                    required
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full min-h-[48px] pl-11 pr-12 rounded-xl border border-[#DFC9B2] bg-white text-[#2A1810] placeholder:text-[#A38775] focus:border-[#E8601C] transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-pressed={showPassword}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-lg text-[#6B4C3B] hover:text-[#2A1810] hover:bg-[#F5E9DA] transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[48px] rounded-xl bg-[#E8601C] hover:bg-[#C84B0E] disabled:opacity-60 text-white font-bold text-sm inline-flex items-center justify-center gap-2 shadow-lg shadow-[#E8601C]/25 transition-all cursor-pointer"
              >
                {submitting ? 'Signing in...' : 'Login to Dashboard'}
                {!submitting && <ArrowRight className="w-4 h-4" />}
              </button>
            </form>

            {/* Quick Demo Credentials Box */}
            <div className="mt-7 pt-5 border-t border-[#EEDFCC]">
              <div className="text-xs font-semibold uppercase tracking-wider text-[#6B4C3B] mb-2.5">
                Quick Demo Accounts (Click to Autofill)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => quickFill('22CS101', 'Student@123')}
                  className="text-left p-3 rounded-xl border border-[#EEDFCC] bg-[#FDF7F0] hover:border-[#E8601C] hover:bg-[#FDE9DC]/40 transition-colors cursor-pointer"
                >
                  <div className="text-xs font-bold text-[#2A1810]">Student Demo</div>
                  <div className="text-[11px] font-mono text-[#6B4C3B] mt-0.5">
                    22CS101 / Student@123
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => quickFill('ADMIN001', 'Admin@123')}
                  className="text-left p-3 rounded-xl border border-[#EEDFCC] bg-[#FDF7F0] hover:border-[#2A1810] hover:bg-[#F5E9DA] transition-colors cursor-pointer"
                >
                  <div className="text-xs font-bold text-[#2A1810]">Canteen Admin</div>
                  <div className="text-[11px] font-mono text-[#6B4C3B] mt-0.5">
                    ADMIN001 / Admin@123
                  </div>
                </button>
              </div>

              {isNativeCapacitor() && (
                <div className="mt-4 pt-3 border-t border-[#EEDFCC] flex items-center justify-between text-xs">
                  <span className="text-[#6B4C3B] truncate pr-2">
                    Server: <span className="font-mono">{getApiBaseUrl()}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setServerStatus('');
                      setServerOpen(true);
                    }}
                    className="inline-flex items-center gap-1 font-bold text-[#E8601C] shrink-0"
                  >
                    <Server className="w-3.5 h-3.5" />
                    Configure
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Forgot Password Modal */}
      <Modal
        open={forgotOpen}
        onClose={() => setForgotOpen(false)}
        title="Reset Your Password"
        subtitle={
          forgotStep === 1
            ? 'Verify your college register number and registered email'
            : 'Create a new secure password for your account'
        }
      >
        {forgotError && (
          <div
            role="alert"
            className="mb-4 rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-800 font-medium"
          >
            {forgotError}
          </div>
        )}

        {forgotStep === 1 ? (
          <form onSubmit={handleVerifyIdentity} className="space-y-4">
            <div>
              <label htmlFor="fp-reg" className="block text-xs font-semibold text-[#2A1810] mb-1">
                Register Number / Admin ID
              </label>
              <input
                id="fp-reg"
                type="text"
                required
                value={forgotReg}
                onChange={(e) => setForgotReg(e.target.value)}
                placeholder="e.g. 22CS101"
                className="w-full min-h-[44px] rounded-xl border border-[#DFC9B2] bg-white px-3.5 text-sm"
              />
            </div>
            <div>
              <label htmlFor="fp-email" className="block text-xs font-semibold text-[#2A1810] mb-1">
                Registered Email Address
              </label>
              <input
                id="fp-email"
                type="email"
                required
                value={forgotEmail}
                onChange={(e) => setForgotEmail(e.target.value)}
                placeholder="e.g. aarav.22cs101@campusbite.edu"
                className="w-full min-h-[44px] rounded-xl border border-[#DFC9B2] bg-white px-3.5 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setForgotOpen(false)}
                className="px-4 py-2.5 rounded-xl border border-[#DFC9B2] text-sm font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={forgotBusy}
                className="px-5 py-2.5 rounded-xl bg-[#E8601C] hover:bg-[#C84B0E] text-white text-sm font-bold inline-flex items-center gap-2"
              >
                <KeyRound className="w-4 h-4" />
                {forgotBusy ? 'Verifying...' : 'Verify Identity'}
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleResetPassword} className="space-y-4">
            <div>
              <label htmlFor="fp-new" className="block text-xs font-semibold text-[#2A1810] mb-1">
                New Password (min 6 characters)
              </label>
              <input
                id="fp-new"
                type="password"
                autoComplete="new-password"
                minLength={6}
                required
                value={newPass}
                onChange={(e) => setNewPass(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#DFC9B2] bg-white px-3.5 text-sm"
              />
            </div>
            <div>
              <label
                htmlFor="fp-confirm"
                className="block text-xs font-semibold text-[#2A1810] mb-1"
              >
                Confirm New Password
              </label>
              <input
                id="fp-confirm"
                type="password"
                autoComplete="new-password"
                minLength={6}
                required
                value={confirmPass}
                onChange={(e) => setConfirmPass(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#DFC9B2] bg-white px-3.5 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setForgotStep(1)}
                className="px-4 py-2.5 rounded-xl border border-[#DFC9B2] text-sm font-semibold"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={forgotBusy}
                className="px-5 py-2.5 rounded-xl bg-[#2A1810] hover:bg-[#3D2418] text-white text-sm font-bold"
              >
                {forgotBusy ? 'Updating...' : 'Update Password'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Mobile Server URL Configuration Modal */}
      <Modal
        open={serverOpen}
        onClose={() => setServerOpen(false)}
        title="Backend Server Connection"
        subtitle="Set the CampusBite API URL for Android Emulator or Wi-Fi phone"
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setApiBaseUrl(serverUrl);
            setServerStatus('Testing connection...');
            try {
              await apiRequest('/api/health');
              setServerStatus('Connected! CampusBite API is reachable.');
              showToast('Backend server connected!');
            } catch (err) {
              setServerStatus(`Error: ${err.message}`);
            }
          }}
          className="space-y-4"
        >
          <div>
            <label htmlFor="srv-url" className="block text-xs font-semibold text-[#2A1810] mb-1">
              Server URL
            </label>
            <input
              id="srv-url"
              type="url"
              required
              value={serverUrl}
              onChange={(e) => setServerUrl(e.target.value)}
              placeholder="http://10.0.2.2:8000 or http://192.168.1.10:8000"
              className="w-full min-h-[44px] rounded-xl border border-[#DFC9B2] bg-white px-3.5 text-sm font-mono"
            />
            <p className="text-[11px] text-[#6B4C3B] mt-1.5">
              Use <code>http://10.0.2.2:8000</code> for Android Emulator, or your PC&apos;s Wi-Fi IP
              (e.g. <code>http://192.168.x.x:8000</code>) for a physical phone.
            </p>
          </div>

          {serverStatus && (
            <div className="rounded-xl bg-[#FDF7F0] border border-[#EEDFCC] p-3 text-xs font-medium flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#E8601C] shrink-0" />
              <span>{serverStatus}</span>
            </div>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setServerOpen(false)}
              className="px-4 py-2.5 rounded-xl border border-[#DFC9B2] text-sm font-semibold"
            >
              Close
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-[#E8601C] text-white text-sm font-bold"
            >
              Save & Test
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
