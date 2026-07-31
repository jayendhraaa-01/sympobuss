import { Navigate, Route, Routes } from 'react-router-dom';
import {
  LayoutDashboard, CalendarClock, Bus, User, Building2, Users, ShieldCheck,
} from 'lucide-react';
import { useAuth, homeForRole } from '@/lib/auth';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import type { NavItem } from '@/components/layout/AdminShell';

import { HomePage } from '@/pages/HomePage';
import { SymposiumsPage } from '@/pages/SymposiumsPage';
import { SymposiumDetailPage } from '@/pages/SymposiumDetailPage';
import { SearchBusPage } from '@/pages/SearchBusPage';
import { CollegesPage } from '@/pages/CollegesPage';
import { LoginPage } from '@/pages/LoginPage';

import { CollegeDashboardPage } from '@/pages/admin/CollegeDashboardPage';
import { ManageSymposiumsPage } from '@/pages/admin/ManageSymposiumsPage';
import { ManageCollegeBusesPage } from '@/pages/admin/ManageCollegeBusesPage';
import { ProfilePage } from '@/pages/admin/ProfilePage';

import { TransportDashboardPage } from '@/pages/admin/TransportDashboardPage';
import { ManageGovernmentBusesPage } from '@/pages/admin/ManageGovernmentBusesPage';

import { SuperDashboardPage } from '@/pages/admin/SuperDashboardPage';
import { ManageCollegesPage } from '@/pages/admin/ManageCollegesPage';
import { ManageAdminsPage } from '@/pages/admin/ManageAdminsPage';
import { ReportsPage } from '@/pages/admin/ReportsPage';

const collegeNav: NavItem[] = [
  { to: '/admin/college', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/college/symposiums', label: 'Manage Symposiums', icon: CalendarClock },
  { to: '/admin/college/buses', label: 'Manage College Buses', icon: Bus },
  { to: '/admin/college/profile', label: 'Profile', icon: User },
];

const transportNav: NavItem[] = [
  { to: '/admin/transport', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/transport/buses', label: 'Government Buses', icon: Bus },
  { to: '/admin/transport/profile', label: 'Profile', icon: User },
];

const superNav: NavItem[] = [
  { to: '/admin/super', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/super/colleges', label: 'Manage Colleges', icon: Building2 },
  { to: '/admin/super/admins', label: 'Manage Admins', icon: Users },
  { to: '/admin/super/reports', label: 'Reports', icon: CalendarClock },
  { to: '/admin/super/profile', label: 'Profile', icon: ShieldCheck },
];

function AdminIndex() {
  const { profile } = useAuth();
  if (!profile) return <Navigate to="/login" replace />;
  return <Navigate to={homeForRole(profile.role)} replace />;
}

export default function App() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/" element={<HomePage />} />
      <Route path="/symposiums" element={<SymposiumsPage />} />
      <Route path="/symposiums/:id" element={<SymposiumDetailPage />} />
      <Route path="/search-bus" element={<SearchBusPage />} />
      <Route path="/colleges" element={<CollegesPage />} />
      <Route path="/login" element={<LoginPage />} />

      {/* Admin index */}
      <Route path="/admin" element={<ProtectedRoute><AdminIndex /></ProtectedRoute>} />

      {/* College admin */}
      <Route path="/admin/college" element={<ProtectedRoute roles={['college_admin']}><CollegeDashboardPage /></ProtectedRoute>} />
      <Route path="/admin/college/symposiums" element={<ProtectedRoute roles={['college_admin']}><ManageSymposiumsPage /></ProtectedRoute>} />
      <Route path="/admin/college/buses" element={<ProtectedRoute roles={['college_admin']}><ManageCollegeBusesPage /></ProtectedRoute>} />
      <Route path="/admin/college/profile" element={<ProtectedRoute roles={['college_admin']}><ProfilePage navItems={collegeNav} brandLabel="College Admin" roleLabel="College Admin" /></ProtectedRoute>} />

      {/* Transport admin */}
      <Route path="/admin/transport" element={<ProtectedRoute roles={['transport_admin']}><TransportDashboardPage /></ProtectedRoute>} />
      <Route path="/admin/transport/buses" element={<ProtectedRoute roles={['transport_admin']}><ManageGovernmentBusesPage /></ProtectedRoute>} />
      <Route path="/admin/transport/profile" element={<ProtectedRoute roles={['transport_admin']}><ProfilePage navItems={transportNav} brandLabel="Transport Admin" roleLabel="Transport Admin" /></ProtectedRoute>} />

      {/* Super admin */}
      <Route path="/admin/super" element={<ProtectedRoute roles={['super_admin']}><SuperDashboardPage /></ProtectedRoute>} />
      <Route path="/admin/super/colleges" element={<ProtectedRoute roles={['super_admin']}><ManageCollegesPage /></ProtectedRoute>} />
      <Route path="/admin/super/admins" element={<ProtectedRoute roles={['super_admin']}><ManageAdminsPage /></ProtectedRoute>} />
      <Route path="/admin/super/reports" element={<ProtectedRoute roles={['super_admin']}><ReportsPage /></ProtectedRoute>} />
      <Route path="/admin/super/profile" element={<ProtectedRoute roles={['super_admin']}><ProfilePage navItems={superNav} brandLabel="Super Admin" roleLabel="Super Admin" /></ProtectedRoute>} />
      <Route path="/super-admin/dashboard" element={<ProtectedRoute roles={['super_admin']}><SuperDashboardPage /></ProtectedRoute>} />

      {/* College admin alias */}
      <Route path="/college-admin/dashboard" element={<ProtectedRoute roles={['college_admin']}><CollegeDashboardPage /></ProtectedRoute>} />

      {/* Transport admin alias */}
      <Route path="/transport-admin/dashboard" element={<ProtectedRoute roles={['transport_admin']}><TransportDashboardPage /></ProtectedRoute>} />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
