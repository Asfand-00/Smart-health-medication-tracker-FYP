/**
 * APP ROUTES — AppRoutes.jsx
 * ============================
 * Registers ALL routes across all 12 Sprint modules with proper role guards
 * and zero dead links.
 */

import { Routes, Route, Navigate } from 'react-router-dom';

// Public pages
import LoginPage from '../pages/auth/LoginPage';
import RegisterPage from '../pages/auth/RegisterPage';

// Dashboard pages (role-specific)
import PatientDashboard from '../pages/dashboards/PatientDashboard';
import PatientProfilePage from '../pages/dashboards/PatientProfilePage';
import MedicationsPage from '../pages/dashboards/MedicationsPage';
import VitalsPage from '../pages/dashboards/VitalsPage';
import CareTeamPage from '../pages/dashboards/CareTeamPage';
import CaregiverDashboard from '../pages/dashboards/CaregiverDashboard';
import DoctorDashboard from '../pages/dashboards/DoctorDashboard';
import AdminDashboard from '../pages/dashboards/AdminDashboard';

// Shared & Sprint 1-12 pages
import ProfilePage from '../pages/ProfilePage';
import SettingsPage from '../pages/SettingsPage';
import RemindersPage from '../pages/dashboards/RemindersPage';
import SmartRemindersPage from '../pages/SmartRemindersPage';
import AdherenceDashboardPage from '../pages/AdherenceDashboardPage';
import AdherenceHistoryPage from '../pages/AdherenceHistoryPage';
import NotificationCenterPage from '../pages/NotificationCenterPage';
import CaregiverMonitoringPage from '../pages/CaregiverMonitoringPage';
import CaregiverNotesPage from '../pages/CaregiverNotesPage';
import CaregiverAlertsPage from '../pages/CaregiverAlertsPage';
import CaregiverReportsPage from '../pages/CaregiverReportsPage';
import CognitiveAssessmentPage from '../pages/CognitiveAssessmentPage';
import PatientMoodPage from '../pages/PatientMoodPage';
import EmergencyContactsPage from '../pages/EmergencyContactsPage';
import ReportsPage from '../pages/ReportsPage';

// Sprint 7, 8, 11 & Doctor Portal pages
import PrescriptionsPage from '../pages/PrescriptionsPage';
import MedicationPlansPage from '../pages/MedicationPlansPage';
import AiInsightsPage from '../pages/AiInsightsPage';
import SecurityAuditPage from '../pages/SecurityAuditPage';
import DoctorPatientsPage from '../pages/DoctorPatientsPage';
import PushWatchPage from '../pages/PushWatchPage';

// Route guard
import ProtectedRoute from './ProtectedRoute';

const AppRoutes = () => {
  return (
    <Routes>
      {/* ── Public Routes ──────────────────────────────────────────── */}
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      {/* ── Shared Protected Routes ────────────────────────────────── */}
      <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
      <Route path="/settings" element={<ProtectedRoute><SettingsPage /></ProtectedRoute>} />
      <Route path="/notifications" element={<ProtectedRoute><NotificationCenterPage /></ProtectedRoute>} />
      <Route path="/push-alerts" element={<ProtectedRoute><PushWatchPage /></ProtectedRoute>} />
      <Route path="/security" element={<ProtectedRoute><SecurityAuditPage /></ProtectedRoute>} />

      {/* ── Sprint 7: Prescriptions & Medication Plans ─────────────── */}
      <Route
        path="/prescriptions"
        element={
          <ProtectedRoute allowedRoles={['patient', 'caregiver', 'doctor', 'admin']}>
            <PrescriptionsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/medication-plans"
        element={
          <ProtectedRoute allowedRoles={['patient', 'caregiver', 'doctor']}>
            <MedicationPlansPage />
          </ProtectedRoute>
        }
      />

      {/* ── Sprint 8: AI Risk & Prediction ─────────────────────────── */}
      <Route
        path="/ai-insights"
        element={
          <ProtectedRoute allowedRoles={['patient', 'caregiver', 'doctor']}>
            <AiInsightsPage />
          </ProtectedRoute>
        }
      />

      {/* ── Sprint 9: Health Analytics & Reporting ─────────────────── */}
      <Route
        path="/reports"
        element={
          <ProtectedRoute allowedRoles={['patient', 'caregiver', 'doctor']}>
            <ReportsPage />
          </ProtectedRoute>
        }
      />

      {/* ── Patient Routes (Sprints 1–5) ───────────────────────────── */}
      <Route path="/dashboard/patient" element={<ProtectedRoute allowedRoles={['patient']}><PatientDashboard /></ProtectedRoute>} />
      <Route path="/dashboard/patient/medical-profile" element={<ProtectedRoute allowedRoles={['patient']}><PatientProfilePage /></ProtectedRoute>} />
      <Route path="/medications" element={<ProtectedRoute allowedRoles={['patient']}><MedicationsPage /></ProtectedRoute>} />
      <Route path="/vitals" element={<ProtectedRoute allowedRoles={['patient']}><VitalsPage /></ProtectedRoute>} />
      <Route path="/dashboard/patient/care-team" element={<ProtectedRoute allowedRoles={['patient']}><CareTeamPage /></ProtectedRoute>} />
      <Route path="/reminders" element={<ProtectedRoute allowedRoles={['patient']}><RemindersPage /></ProtectedRoute>} />
      <Route path="/smart-reminders" element={<ProtectedRoute allowedRoles={['patient']}><SmartRemindersPage /></ProtectedRoute>} />
      <Route path="/adherence" element={<ProtectedRoute allowedRoles={['patient']}><AdherenceDashboardPage /></ProtectedRoute>} />
      <Route path="/adherence/history" element={<ProtectedRoute allowedRoles={['patient']}><AdherenceHistoryPage /></ProtectedRoute>} />
      <Route path="/mood" element={<ProtectedRoute allowedRoles={['patient']}><PatientMoodPage /></ProtectedRoute>} />

      {/* ── Caregiver Routes (Sprint 6) ────────────────────────────── */}
      <Route path="/dashboard/caregiver" element={<ProtectedRoute allowedRoles={['caregiver']}><CaregiverDashboard /></ProtectedRoute>} />
      <Route path="/dashboard/caregiver/monitoring" element={<ProtectedRoute allowedRoles={['caregiver']}><CaregiverMonitoringPage /></ProtectedRoute>} />
      <Route path="/dashboard/caregiver/notes" element={<ProtectedRoute allowedRoles={['caregiver']}><CaregiverNotesPage /></ProtectedRoute>} />
      <Route path="/dashboard/caregiver/alerts" element={<ProtectedRoute allowedRoles={['caregiver']}><CaregiverAlertsPage /></ProtectedRoute>} />
      <Route path="/dashboard/caregiver/reports" element={<ProtectedRoute allowedRoles={['caregiver']}><CaregiverReportsPage /></ProtectedRoute>} />
      <Route path="/dashboard/caregiver/cognitive" element={<ProtectedRoute allowedRoles={['caregiver']}><CognitiveAssessmentPage /></ProtectedRoute>} />

      {/* ── Shared Patient & Caregiver Routes ──────────────────────── */}
      <Route
        path="/emergency-contacts"
        element={
          <ProtectedRoute allowedRoles={['patient', 'caregiver']}>
            <EmergencyContactsPage />
          </ProtectedRoute>
        }
      />

      {/* ── Doctor Portal Routes ───────────────────────────────────── */}
      <Route path="/dashboard/doctor" element={<ProtectedRoute allowedRoles={['doctor']}><DoctorDashboard /></ProtectedRoute>} />
      <Route path="/doctor/patients" element={<ProtectedRoute allowedRoles={['doctor']}><DoctorPatientsPage /></ProtectedRoute>} />

      {/* ── Admin Panel Routes (Sprint 12) ─────────────────────────── */}
      <Route path="/dashboard/admin" element={<ProtectedRoute allowedRoles={['admin']}><AdminDashboard section="overview" /></ProtectedRoute>} />
      <Route path="/admin/users" element={<ProtectedRoute allowedRoles={['admin']}><AdminDashboard section="users" /></ProtectedRoute>} />
      <Route path="/admin/roles" element={<ProtectedRoute allowedRoles={['admin']}><AdminDashboard section="roles" /></ProtectedRoute>} />
      <Route path="/admin/analytics" element={<ProtectedRoute allowedRoles={['admin']}><AdminDashboard section="analytics" /></ProtectedRoute>} />
      <Route path="/admin/alerts" element={<ProtectedRoute allowedRoles={['admin']}><AdminDashboard section="alerts" /></ProtectedRoute>} />
      <Route path="/admin/system" element={<ProtectedRoute allowedRoles={['admin']}><AdminDashboard section="system" /></ProtectedRoute>} />

      {/* ── 404 Catch-All ──────────────────────────────────────────── */}
      <Route
        path="*"
        element={
          <div className="min-h-screen flex items-center justify-center bg-blush-50">
            <div className="text-center glass-card p-10">
              <h1 className="text-7xl font-bold gradient-text mb-3">404</h1>
              <p className="text-ink-muted mb-6">Page not found</p>
              <a href="/login" className="btn-primary inline-block">Go Home</a>
            </div>
          </div>
        }
      />
    </Routes>
  );
};

export default AppRoutes;
