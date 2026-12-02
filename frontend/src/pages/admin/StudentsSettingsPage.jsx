import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import {
  Search,
  UserPlus,
  History,
  Settings2,
  ShieldCheck,
  Lock,
  LogOut,
  Receipt,
  Save,
} from 'lucide-react';
import { apiRequest, formatCurrency, formatDateTime } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import Modal from '../../components/Modal';
import BillModal from '../../components/BillModal';
import { OrderStatusBadge, PaymentStatusBadge } from '../../components/StatusBadges';

export default function StudentsSettingsPage() {
  const { user, updateUserState, logout } = useAuth();
  const { refreshStats } = useOutletContext();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [students, setStudents] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);

  // Student Order History modal
  const [historyStudent, setHistoryStudent] = useState(null);
  const [studentOrders, setStudentOrders] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [billOrder, setBillOrder] = useState(null);

  // Manage / Add Student modal
  const [studentModalOpen, setStudentModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [studentForm, setStudentForm] = useState({
    register_number: '',
    name: '',
    department: 'Computer Science',
    year: '1st Year',
    email: '',
    phone: '',
    password: '',
    is_active: true,
  });
  const [savingStudent, setSavingStudent] = useState(false);

  // Admin Profile & Password state
  const [adminProfile, setAdminProfile] = useState({
    name: user?.name || '',
    department: user?.department || '',
    email: user?.email || '',
    phone: user?.phone || '',
  });
  const [savingAdmin, setSavingAdmin] = useState(false);
  const [pwForm, setPwForm] = useState({
    current_password: '',
    new_password: '',
    confirm_password: '',
  });
  const [savingPw, setSavingPw] = useState(false);

  const loadStudents = useCallback(
    async (query = '') => {
      try {
        const qs = query.trim() ? `?search=${encodeURIComponent(query.trim())}` : '';
        const data = await apiRequest(`/api/admin/students${qs}`);
        setStudents(data);
      } catch (err) {
        showToast(err.message, 'error');
      } finally {
        setLoading(false);
      }
    },
    [showToast]
  );

  useEffect(() => {
    const t = setTimeout(() => loadStudents(searchTerm), 200);
    return () => clearTimeout(t);
  }, [searchTerm, loadStudents]);

  const openStudentHistory = async (student) => {
    setHistoryStudent(student);
    setLoadingHistory(true);
    try {
      const orders = await apiRequest(`/api/admin/students/${student.user_id}/orders`);
      setStudentOrders(orders);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoadingHistory(false);
    }
  };

  const openCreateStudent = () => {
    setEditingStudent(null);
    setStudentForm({
      register_number: '',
      name: '',
      department: 'Computer Science',
      year: '1st Year',
      email: '',
      phone: '',
      password: '',
      is_active: true,
    });
    setStudentModalOpen(true);
  };

  const openManageStudent = (s) => {
    setEditingStudent(s);
    setStudentForm({
      register_number: s.register_number,
      name: s.name,
      department: s.department || '',
      year: s.year || '1st Year',
      email: s.email,
      phone: s.phone || '',
      password: '',
      is_active: s.is_active,
    });
    setStudentModalOpen(true);
  };

  const handleSaveStudent = async (e) => {
    e.preventDefault();
    setSavingStudent(true);
    try {
      if (editingStudent) {
        const payload = {
          name: studentForm.name.trim(),
          department: studentForm.department.trim(),
          year: studentForm.year,
          email: studentForm.email.trim(),
          phone: studentForm.phone.trim() || null,
          is_active: studentForm.is_active,
        };
        if (studentForm.password.trim()) {
          payload.new_password = studentForm.password.trim();
        }
        await apiRequest(`/api/admin/students/${editingStudent.user_id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        showToast(`Updated account for ${studentForm.name}.`);
      } else {
        await apiRequest('/api/admin/students', {
          method: 'POST',
          body: JSON.stringify({
            register_number: studentForm.register_number.trim(),
            name: studentForm.name.trim(),
            department: studentForm.department.trim(),
            year: studentForm.year,
            email: studentForm.email.trim(),
            phone: studentForm.phone.trim() || null,
            password: studentForm.password,
          }),
        });
        showToast(`Student ${studentForm.register_number.toUpperCase()} created!`);
      }
      setStudentModalOpen(false);
      loadStudents(searchTerm);
      refreshStats?.();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSavingStudent(false);
    }
  };

  const handleSaveAdminProfile = async (e) => {
    e.preventDefault();
    setSavingAdmin(true);
    try {
      const updated = await apiRequest('/api/users/me', {
        method: 'PUT',
        body: JSON.stringify(adminProfile),
      });
      updateUserState(updated);
      showToast('Admin profile updated!');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSavingAdmin(false);
    }
  };

  const handleChangeAdminPassword = async (e) => {
    e.preventDefault();
    if (pwForm.new_password.length < 6) {
      showToast('New password must be at least 6 characters.', 'error');
      return;
    }
    if (pwForm.new_password !== pwForm.confirm_password) {
      showToast('New passwords do not match.', 'error');
      return;
    }
    setSavingPw(true);
    try {
      await apiRequest('/api/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({
          current_password: pwForm.current_password,
          new_password: pwForm.new_password,
        }),
      });
      setPwForm({ current_password: '', new_password: '', confirm_password: '' });
      showToast('Admin password updated!');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSavingPw(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Section 1: Student Directory */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-[#2A1810]">
              Student Information & Accounts
            </h1>
            <p className="text-sm text-[#6B4C3B] mt-0.5">
              Search registered college students, inspect order history, and manage access.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <search className="w-full sm:w-72">
              <form onSubmit={(e) => e.preventDefault()} className="relative">
                <Search className="w-4 h-4 text-[#8C6D5B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  placeholder="Search register no. or name..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full min-h-[42px] pl-10 pr-3.5 rounded-xl border border-[#DFC9B2] bg-white text-sm"
                />
              </form>
            </search>

            <button
              type="button"
              onClick={openCreateStudent}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#E8601C] hover:bg-[#C84B0E] text-white text-sm font-bold cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              Add Student
            </button>
          </div>
        </div>

        <div className="rounded-2xl bg-[#FFFBF6] border border-[#EEDFCC] overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F5E9DA] text-[#2A1810] text-xs uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3.5">Student</th>
                  <th className="px-4 py-3.5">Department & Year</th>
                  <th className="px-4 py-3.5">Contact</th>
                  <th className="px-4 py-3.5 text-center">Total Orders</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Manage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEDFCC] bg-white">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-[#6B4C3B]">
                      Loading students...
                    </td>
                  </tr>
                ) : students.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-[#6B4C3B]">
                      No students found matching "{searchTerm}".
                    </td>
                  </tr>
                ) : (
                  students.map((s) => (
                    <tr key={s.user_id} className="hover:bg-[#FDF7F0]/60">
                      <td className="px-4 py-3.5">
                        <div className="font-bold text-[#2A1810]">{s.name}</div>
                        <div className="font-mono text-xs text-[#E8601C] font-semibold">
                          {s.register_number}
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="text-[#2A1810] font-medium">{s.department}</div>
                        <div className="text-xs text-[#6B4C3B]">{s.year}</div>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#4A2E20]">
                        <div>{s.email}</div>
                        <div className="text-[#6B4C3B] mt-0.5">{s.phone || '—'}</div>
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        <div className="font-extrabold text-[#2A1810]">{s.total_orders}</div>
                        <div className="text-[11px] text-[#6B4C3B]">
                          {formatCurrency(s.total_spent)}
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                            s.is_active
                              ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                              : 'bg-red-100 text-red-800 border-red-200'
                          }`}
                        >
                          {s.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openStudentHistory(s)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#DFC9B2] hover:bg-[#F5E9DA] text-xs font-bold text-[#2A1810] cursor-pointer"
                          >
                            <History className="w-3.5 h-3.5 text-[#E8601C]" />
                            Orders
                          </button>
                          <button
                            type="button"
                            onClick={() => openManageStudent(s)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#2A1810] hover:bg-[#3D2418] text-white text-xs font-bold cursor-pointer"
                          >
                            <Settings2 className="w-3.5 h-3.5" />
                            Manage
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Section 2: Admin Profile & Security Settings */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-2">
        <form
          onSubmit={handleSaveAdminProfile}
          className="lg:col-span-7 rounded-2xl bg-[#FFFBF6] border border-[#EEDFCC] p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-bold text-lg text-[#2A1810]">
              <ShieldCheck className="w-5 h-5 text-[#E8601C]" />
              Admin Profile Settings
            </div>
            <span className="font-mono text-xs bg-[#F5E9DA] px-2.5 py-1 rounded-lg font-bold text-[#2A1810]">
              {user?.register_number}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="adm-name" className="block text-xs font-semibold text-[#2A1810] mb-1">
                Admin Name
              </label>
              <input
                id="adm-name"
                type="text"
                required
                value={adminProfile.name}
                onChange={(e) => setAdminProfile((p) => ({ ...p, name: e.target.value }))}
                className="w-full min-h-[44px] rounded-xl border border-[#DFC9B2] bg-white px-3.5 text-sm"
              />
            </div>

            <div>
              <label htmlFor="adm-dept" className="block text-xs font-semibold text-[#2A1810] mb-1">
                Role / Department
              </label>
              <input
                id="adm-dept"
                type="text"
                value={adminProfile.department}
                onChange={(e) => setAdminProfile((p) => ({ ...p, department: e.target.value }))}
                className="w-full min-h-[44px] rounded-xl border border-[#DFC9B2] bg-white px-3.5 text-sm"
              />
            </div>

            <div>
              <label htmlFor="adm-email" className="block text-xs font-semibold text-[#2A1810] mb-1">
                Email Address
              </label>
              <input
                id="adm-email"
                type="email"
                required
                value={adminProfile.email}
                onChange={(e) => setAdminProfile((p) => ({ ...p, email: e.target.value }))}
                className="w-full min-h-[44px] rounded-xl border border-[#DFC9B2] bg-white px-3.5 text-sm"
              />
            </div>

            <div>
              <label htmlFor="adm-phone" className="block text-xs font-semibold text-[#2A1810] mb-1">
                Contact Phone
              </label>
              <input
                id="adm-phone"
                type="tel"
                value={adminProfile.phone}
                onChange={(e) => setAdminProfile((p) => ({ ...p, phone: e.target.value }))}
                className="w-full min-h-[44px] rounded-xl border border-[#DFC9B2] bg-white px-3.5 text-sm"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="submit"
              disabled={savingAdmin}
              className="px-5 py-2.5 rounded-xl bg-[#E8601C] hover:bg-[#C84B0E] text-white text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              {savingAdmin ? 'Saving...' : 'Save Admin Profile'}
            </button>

            <button
              type="button"
              onClick={() => {
                logout();
                navigate('/login', { replace: true });
              }}
              className="px-4 py-2.5 rounded-xl border border-[#DFC9B2] bg-white hover:bg-[#F5E9DA] text-sm font-semibold text-[#2A1810] inline-flex items-center gap-2 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Logout
            </button>
          </div>
        </form>

        <form
          onSubmit={handleChangeAdminPassword}
          className="lg:col-span-5 rounded-2xl bg-[#FFFBF6] border border-[#EEDFCC] p-6 space-y-4"
        >
          <div className="flex items-center gap-2 font-bold text-lg text-[#2A1810]">
            <Lock className="w-5 h-5 text-[#E8601C]" />
            Change Admin Password
          </div>

          <div>
            <label htmlFor="adm-cp" className="block text-xs font-semibold text-[#2A1810] mb-1">
              Current Password
            </label>
            <input
              id="adm-cp"
              type="password"
              required
              value={pwForm.current_password}
              onChange={(e) => setPwForm((p) => ({ ...p, current_password: e.target.value }))}
              className="w-full min-h-[44px] rounded-xl border border-[#DFC9B2] bg-white px-3.5 text-sm"
            />
          </div>

          <div>
            <label htmlFor="adm-np" className="block text-xs font-semibold text-[#2A1810] mb-1">
              New Password (min 6 characters)
            </label>
            <input
              id="adm-np"
              type="password"
              minLength={6}
              required
              value={pwForm.new_password}
              onChange={(e) => setPwForm((p) => ({ ...p, new_password: e.target.value }))}
              className="w-full min-h-[44px] rounded-xl border border-[#DFC9B2] bg-white px-3.5 text-sm"
            />
          </div>

          <div>
            <label htmlFor="adm-cnp" className="block text-xs font-semibold text-[#2A1810] mb-1">
              Confirm New Password
            </label>
            <input
              id="adm-cnp"
              type="password"
              minLength={6}
              required
              value={pwForm.confirm_password}
              onChange={(e) => setPwForm((p) => ({ ...p, confirm_password: e.target.value }))}
              className="w-full min-h-[44px] rounded-xl border border-[#DFC9B2] bg-white px-3.5 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={savingPw}
            className="w-full py-3 rounded-xl bg-[#2A1810] hover:bg-[#3D2418] text-white text-sm font-bold cursor-pointer"
          >
            {savingPw ? 'Updating...' : 'Update Admin Password'}
          </button>
        </form>
      </section>

      {/* Individual Student Order History Modal */}
      <Modal
        open={Boolean(historyStudent)}
        onClose={() => setHistoryStudent(null)}
        title={`Order History — ${historyStudent?.name || ''}`}
        subtitle={`Register No: ${historyStudent?.register_number || ''} • ${
          historyStudent?.department || ''
        }`}
        wide
      >
        {loadingHistory ? (
          <div className="py-8 text-center text-sm text-[#6B4C3B]">Loading student orders...</div>
        ) : studentOrders.length === 0 ? (
          <div className="py-8 text-center text-sm text-[#6B4C3B]">
            This student has not placed any orders yet.
          </div>
        ) : (
          <div className="space-y-3">
            {studentOrders.map((o) => (
              <div
                key={o.order_id}
                className="rounded-xl border border-[#EEDFCC] bg-white p-4 flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-[#2A1810]">{o.order_code}</span>
                    <OrderStatusBadge status={o.order_status} />
                    <PaymentStatusBadge status={o.payment_status} />
                  </div>
                  <div className="text-xs text-[#6B4C3B] mt-1">
                    {formatDateTime(o.order_date)} • {o.payment_method}
                  </div>
                  <div className="text-xs text-[#2A1810] mt-1">
                    {o.items.map((i) => `${i.quantity}× ${i.food_name}`).join(', ')}
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className="font-extrabold text-[#E8601C]">
                    {formatCurrency(o.total_amount)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setBillOrder(o)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#2A1810] text-white text-xs font-bold"
                  >
                    <Receipt className="w-3.5 h-3.5 text-[#FF9B5E]" />
                    Bill
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Modal>

      {/* Add / Manage Student Account Modal */}
      <Modal
        open={studentModalOpen}
        onClose={() => setStudentModalOpen(false)}
        title={
          editingStudent
            ? `Manage Student (${editingStudent.register_number})`
            : 'Register New Student'
        }
        subtitle="Manage student account details, status, or reset password."
        wide
      >
        <form onSubmit={handleSaveStudent} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="st-reg" className="block text-xs font-semibold text-[#2A1810] mb-1">
                College Register Number *
              </label>
              <input
                id="st-reg"
                type="text"
                required
                disabled={Boolean(editingStudent)}
                value={studentForm.register_number}
                onChange={(e) =>
                  setStudentForm((s) => ({ ...s, register_number: e.target.value }))
                }
                placeholder="e.g. 24CS109"
                className="w-full min-h-[44px] rounded-xl border border-[#DFC9B2] bg-white disabled:bg-[#F5E9DA] px-3.5 text-sm font-mono"
              />
            </div>

            <div>
              <label htmlFor="st-name" className="block text-xs font-semibold text-[#2A1810] mb-1">
                Full Name *
              </label>
              <input
                id="st-name"
                type="text"
                required
                value={studentForm.name}
                onChange={(e) => setStudentForm((s) => ({ ...s, name: e.target.value }))}
                className="w-full min-h-[44px] rounded-xl border border-[#DFC9B2] bg-white px-3.5 text-sm"
              />
            </div>

            <div>
              <label htmlFor="st-dept" className="block text-xs font-semibold text-[#2A1810] mb-1">
                Department *
              </label>
              <input
                id="st-dept"
                type="text"
                required
                value={studentForm.department}
                onChange={(e) => setStudentForm((s) => ({ ...s, department: e.target.value }))}
                className="w-full min-h-[44px] rounded-xl border border-[#DFC9B2] bg-white px-3.5 text-sm"
              />
            </div>

            <div>
              <label htmlFor="st-year" className="block text-xs font-semibold text-[#2A1810] mb-1">
                Year *
              </label>
              <select
                id="st-year"
                value={studentForm.year}
                onChange={(e) => setStudentForm((s) => ({ ...s, year: e.target.value }))}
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
              <label htmlFor="st-email" className="block text-xs font-semibold text-[#2A1810] mb-1">
                Email *
              </label>
              <input
                id="st-email"
                type="email"
                required
                value={studentForm.email}
                onChange={(e) => setStudentForm((s) => ({ ...s, email: e.target.value }))}
                className="w-full min-h-[44px] rounded-xl border border-[#DFC9B2] bg-white px-3.5 text-sm"
              />
            </div>

            <div>
              <label htmlFor="st-phone" className="block text-xs font-semibold text-[#2A1810] mb-1">
                Phone
              </label>
              <input
                id="st-phone"
                type="tel"
                value={studentForm.phone}
                onChange={(e) => setStudentForm((s) => ({ ...s, phone: e.target.value }))}
                className="w-full min-h-[44px] rounded-xl border border-[#DFC9B2] bg-white px-3.5 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="st-pass" className="block text-xs font-semibold text-[#2A1810] mb-1">
                {editingStudent ? 'Reset Password (leave blank to keep unchanged)' : 'Initial Password *'}
              </label>
              <input
                id="st-pass"
                type="password"
                minLength={6}
                required={!editingStudent}
                value={studentForm.password}
                onChange={(e) => setStudentForm((s) => ({ ...s, password: e.target.value }))}
                placeholder="Minimum 6 characters"
                className="w-full min-h-[44px] rounded-xl border border-[#DFC9B2] bg-white px-3.5 text-sm"
              />
            </div>

            {editingStudent && (
              <div className="sm:col-span-2">
                <label className="inline-flex items-center gap-2.5 text-sm font-semibold text-[#2A1810] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={studentForm.is_active}
                    onChange={(e) =>
                      setStudentForm((s) => ({ ...s, is_active: e.target.checked }))
                    }
                    className="accent-[#E8601C] w-4 h-4"
                  />
                  Account Active (Uncheck to suspend student login)
                </label>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setStudentModalOpen(false)}
              className="px-4 py-2.5 rounded-xl border border-[#DFC9B2] bg-white text-sm font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingStudent}
              className="px-5 py-2.5 rounded-xl bg-[#E8601C] hover:bg-[#C84B0E] text-white text-sm font-bold"
            >
              {savingStudent ? 'Saving...' : editingStudent ? 'Save Account' : 'Create Student'}
            </button>
          </div>
        </form>
      </Modal>

      <BillModal
        order={billOrder}
        open={Boolean(billOrder)}
        onClose={() => setBillOrder(null)}
      />
    </div>
  );
}
