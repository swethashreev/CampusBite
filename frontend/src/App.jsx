import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { ToastProvider } from './context/ToastContext';

import LoginPage from './pages/LoginPage';
import StudentLayout from './pages/student/StudentLayout';
import FoodMenuPage from './pages/student/FoodMenuPage';
import OrderHistoryPage from './pages/student/OrderHistoryPage';
import StudentAccountPage from './pages/student/StudentAccountPage';
import AdminLayout from './pages/admin/AdminLayout';
import FoodInventoryPage from './pages/admin/FoodInventoryPage';
import OrderManagementPage from './pages/admin/OrderManagementPage';
import StudentsSettingsPage from './pages/admin/StudentsSettingsPage';

function LoadingScreen() {
  return (
    <div className="min-h-dvh flex items-center justify-center bg-[#FDF7F0] text-[#2A1810]">
      <div className="text-center space-y-2">
        <div className="w-10 h-10 mx-auto rounded-full border-4 border-[#E8601C] border-t-transparent animate-spin" />
        <p className="text-sm font-semibold text-[#6B4C3B]">Loading CampusBite...</p>
      </div>
    </div>
  );
}

function RequireRole({ role, children }) {
  const { user, loading } = useAuth();
  if (loading) return <LoadingScreen />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== role) {
    return (
      <Navigate
        to={user.role === 'admin' ? '/admin/inventory' : '/student/menu'}
        replace
      />
    );
  }
  return children;
}

function HomeRedirect() {
  const { user, loading } = useAuth();
  if (loading) return <LoadingScreen />;
  if (!user) return <Navigate to="/login" replace />;
  return (
    <Navigate
      to={user.role === 'admin' ? '/admin/inventory' : '/student/menu'}
      replace
    />
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <CartProvider>
            <Routes>
              <Route path="/" element={<HomeRedirect />} />
              <Route path="/login" element={<LoginPage />} />

              {/* Student Dashboard Routes */}
              <Route
                path="/student"
                element={
                  <RequireRole role="student">
                    <StudentLayout />
                  </RequireRole>
                }
              >
                <Route index element={<Navigate to="menu" replace />} />
                <Route path="menu" element={<FoodMenuPage />} />
                <Route path="orders" element={<OrderHistoryPage />} />
                <Route path="account" element={<StudentAccountPage />} />
              </Route>

              {/* Admin Dashboard Routes (Students blocked) */}
              <Route
                path="/admin"
                element={
                  <RequireRole role="admin">
                    <AdminLayout />
                  </RequireRole>
                }
              >
                <Route index element={<Navigate to="inventory" replace />} />
                <Route path="inventory" element={<FoodInventoryPage />} />
                <Route path="orders" element={<OrderManagementPage />} />
                <Route path="students" element={<StudentsSettingsPage />} />
              </Route>

              <Route path="*" element={<HomeRedirect />} />
            </Routes>
          </CartProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
