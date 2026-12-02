import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  User,
  Mail,
  Phone,
  Building2,
  GraduationCap,
  IdCard,
  Bell,
  Lock,
  LogOut,
  Save,
  Eye,
  EyeOff,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { apiRequest, formatCurrency } from '../../api/client';

export default function StudentAccountPage() {
  const { user, updateUserState, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [profile, setProfile] = useState({
    name: user?.name || '',
    department: user?.department || '',
    year: user?.year || '',
    email: user?.email || '',
    phone: user?.phone || '',
    notify_order_updates: user?.notify_order_updates ?? true,
    notify_ready_alert: user?.notify_ready_alert ?? true,
    notify_promos: user?.notify_promos ?? false,
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const [orderSummary, setOrderSummary] = useState({ count: 0, spent: 0 });

  // Change password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    apiRequest('/api/orders')
      .then((orders) => {
        const valid = orders.filter((o) => o.order_status !== 'Cancelled');
        setOrderSummary({
          count: valid.length,
          spent: valid.reduce((sum, o) => sum + Number(o.total_amount), 0),
        });
      })
      .catch(() => {});
  }, []);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const updated = await apiRequest('/api/users/me', {
        method: 'PUT',
        body: JSON.stringify(profile),
      });
      updateUserState(updated);
      showToast('Profile and notification preferences updated!');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      showToast('New password must be at least 6 characters.', 'error');
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast('New passwords do not match.', 'error');
      return;
    }
    setSavingPassword(true);
    try {
      await apiRequest('/api/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({
          current_password: currentPassword,
          new_password: newPassword,
        }),
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      showToast('Password updated successfully!');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#2A1810]">
            My Account & Settings
          </h1>
          <p className="text-sm text-[#6B4C3B] mt-1">
            View your college student identity, edit contact details, and manage alerts.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            logout();
            navigate('/login', { replace: true });
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#2A1810] hover:bg-[#3D2418] text-white text-sm font-semibold cursor-pointer"
        >
          <LogOut className="w-4 h-4 text-[#FF9B5E]" />
          Logout
        </button>
      </div>

      {/* Account Overview Banner */}
      <section className="rounded-3xl bg-[#2A1810] text-[#FDF7F0] p-6 sm:p-8 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 flex items-start gap-4">
          <div className="w-14 h-14 rounded-2xl bg-[#E8601C] text-white flex items-center justify-center text-2xl font-extrabold shrink-0">
            {user?.name?.[0]?.toUpperCase() || 'S'}
          </div>
          <div className="space-y-1.5">
            <h2 className="text-xl font-extrabold text-white">{user?.name}</h2>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-amber-100/80">
              <span className="inline-flex items-center gap-1 font-mono">
                <IdCard className="w-3.5 h-3.5 text-[#FF9B5E]" />
                {user?.register_number}
              </span>
              <span className="inline-flex items-center gap-1">
                <Building2 className="w-3.5 h-3.5 text-[#FF9B5E]" />
                {user?.department}
              </span>
              <span className="inline-flex items-center gap-1">
                <GraduationCap className="w-3.5 h-3.5 text-[#FF9B5E]" />
                {user?.year}
              </span>
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-amber-100/75 pt-1">
              <span className="inline-flex items-center gap-1">
                <Mail className="w-3.5 h-3.5" />
                {user?.email}
              </span>
              {user?.phone && (
                <span className="inline-flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5" />
                  {user?.phone}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="rounded-2xl bg-[#382117] border border-[#533526] p-4 flex flex-col justify-center">
          <div className="text-xs text-amber-200/75">CampusBite Activity</div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="text-2xl font-extrabold text-white">{orderSummary.count}</span>
            <span className="text-xs text-amber-200/80">Total Orders</span>
          </div>
          <div className="mt-2 pt-2 border-t border-[#533526] flex items-baseline justify-between">
            <span className="text-lg font-bold text-[#FF9B5E]">
              {formatCurrency(orderSummary.spent)}
            </span>
            <span className="text-xs text-amber-200/80">Total Spent</span>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Edit Profile & Notification Preferences */}
        <form
          onSubmit={handleSaveProfile}
          className="lg:col-span-7 rounded-2xl bg-[#FFFBF6] border border-[#EEDFCC] p-6 space-y-5"
        >
          <div className="flex items-center gap-2 text-lg font-bold text-[#2A1810]">
            <User className="w-5 h-5 text-[#E8601C]" />
            Edit Profile & Notifications
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="acc-reg" className="block text-xs font-semibold text-[#6B4C3B] mb-1">
                Register Number (Read-only)
              </label>
              <input
                id="acc-reg"
                type="text"
                value={user?.register_number || ''}
                disabled
                className="w-full min-h-[44px] rounded-xl border border-[#EEDFCC] bg-[#F5E9DA]/60 px-3.5 text-sm text-[#6B4C3B] font-mono"
              />
            </div>

            <div>
              <label htmlFor="acc-name" className="block text-xs font-semibold text-[#2A1810] mb-1">
                Full Name
              </label>
              <input
                id="acc-name"
                type="text"
                required
                value={profile.name}
                onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))}
                className="w-full min-h-[44px] rounded-xl border border-[#DFC9B2] bg-white px-3.5 text-sm"
              />
            </div>

            <div>
              <label htmlFor="acc-dept" className="block text-xs font-semibold text-[#2A1810] mb-1">
                Department
              </label>
              <input
                id="acc-dept"
                type="text"
                value={profile.department}
                onChange={(e) => setProfile((p) => ({ ...p, department: e.target.value }))}
                className="w-full min-h-[44px] rounded-xl border border-[#DFC9B2] bg-white px-3.5 text-sm"
              />
            </div>

            <div>
              <label htmlFor="acc-year" className="block text-xs font-semibold text-[#2A1810] mb-1">
                Year of Study
              </label>
              <select
                id="acc-year"
                value={profile.year}
                onChange={(e) => setProfile((p) => ({ ...p, year: e.target.value }))}
                className="w-full min-h-[44px] rounded-xl border border-[#DFC9B2] bg-white px-3.5 text-sm"
              >
                {['1st Year', '2nd Year', '3rd Year', '4th Year', 'PG / Research'].map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="acc-email" className="block text-xs font-semibold text-[#2A1810] mb-1">
                Email Address
              </label>
              <input
                id="acc-email"
                type="email"
                required
                value={profile.email}
                onChange={(e) => setProfile((p) => ({ ...p, email: e.target.value }))}
                className="w-full min-h-[44px] rounded-xl border border-[#DFC9B2] bg-white px-3.5 text-sm"
              />
            </div>

            <div>
              <label htmlFor="acc-phone" className="block text-xs font-semibold text-[#2A1810] mb-1">
                Phone Number
              </label>
              <input
                id="acc-phone"
                type="tel"
                value={profile.phone}
                onChange={(e) => setProfile((p) => ({ ...p, phone: e.target.value }))}
                className="w-full min-h-[44px] rounded-xl border border-[#DFC9B2] bg-white px-3.5 text-sm"
              />
            </div>
          </div>

          <fieldset className="pt-3 border-t border-[#EEDFCC] space-y-2.5">
            <legend className="flex items-center gap-2 text-sm font-bold text-[#2A1810] mb-2">
              <Bell className="w-4 h-4 text-[#E8601C]" />
              Notification Preferences
            </legend>

            <label className="flex items-center gap-3 text-sm text-[#4A2E20] cursor-pointer">
              <input
                type="checkbox"
                checked={profile.notify_order_updates}
                onChange={(e) =>
                  setProfile((p) => ({ ...p, notify_order_updates: e.target.checked }))
                }
                className="accent-[#E8601C] w-4 h-4"
              />
              Order accepted and kitchen preparation updates
            </label>

            <label className="flex items-center gap-3 text-sm text-[#4A2E20] cursor-pointer">
              <input
                type="checkbox"
                checked={profile.notify_ready_alert}
                onChange={(e) =>
                  setProfile((p) => ({ ...p, notify_ready_alert: e.target.checked }))
                }
                className="accent-[#E8601C] w-4 h-4"
              />
              Priority alert when meal is Ready for Pickup
            </label>

            <label className="flex items-center gap-3 text-sm text-[#4A2E20] cursor-pointer">
              <input
                type="checkbox"
                checked={profile.notify_promos}
                onChange={(e) => setProfile((p) => ({ ...p, notify_promos: e.target.checked }))}
                className="accent-[#E8601C] w-4 h-4"
              />
              Daily canteen specials & combo announcements
            </label>
          </fieldset>

          <button
            type="submit"
            disabled={savingProfile}
            className="px-5 py-3 rounded-xl bg-[#E8601C] hover:bg-[#C84B0E] text-white text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            {savingProfile ? 'Saving...' : 'Save Changes'}
          </button>
        </form>

        {/* Change Password */}
        <form
          onSubmit={handleChangePassword}
          className="lg:col-span-5 rounded-2xl bg-[#FFFBF6] border border-[#EEDFCC] p-6 space-y-4 self-start"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-lg font-bold text-[#2A1810]">
              <Lock className="w-5 h-5 text-[#E8601C]" />
              Change Password
            </div>
            <button
              type="button"
              onClick={() => setShowPass((v) => !v)}
              aria-pressed={showPass}
              aria-label={showPass ? 'Hide passwords' : 'Show passwords'}
              className="p-2 rounded-lg text-[#6B4C3B] hover:bg-[#F5E9DA]"
            >
              {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>

          <div>
            <label htmlFor="cp-cur" className="block text-xs font-semibold text-[#2A1810] mb-1">
              Current Password
            </label>
            <input
              id="cp-cur"
              type={showPass ? 'text' : 'password'}
              autoComplete="current-password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#DFC9B2] bg-white px-3.5 text-sm"
            />
          </div>

          <div>
            <label htmlFor="cp-new" className="block text-xs font-semibold text-[#2A1810] mb-1">
              New Password (min 6 characters)
            </label>
            <input
              id="cp-new"
              type={showPass ? 'text' : 'password'}
              autoComplete="new-password"
              minLength={6}
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#DFC9B2] bg-white px-3.5 text-sm"
            />
          </div>

          <div>
            <label htmlFor="cp-conf" className="block text-xs font-semibold text-[#2A1810] mb-1">
              Confirm New Password
            </label>
            <input
              id="cp-conf"
              type={showPass ? 'text' : 'password'}
              autoComplete="new-password"
              minLength={6}
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#DFC9B2] bg-white px-3.5 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={savingPassword}
            className="w-full py-3 rounded-xl bg-[#2A1810] hover:bg-[#3D2418] text-white text-sm font-bold cursor-pointer"
          >
            {savingPassword ? 'Updating Password...' : 'Update Password'}
          </button>
        </form>
      </div>
    </div>
  );
}
