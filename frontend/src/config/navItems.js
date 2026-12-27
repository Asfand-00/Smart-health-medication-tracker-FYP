/**
 * UNIFIED ROLE NAVIGATION — navItems.js
 * ======================================
 * Single source of truth for sidebar menus across all 4 roles so every page
 * shows all 12 Sprint modules with consistent, clear names and zero dead links.
 */

import {
  FiHome,
  FiHeart,
  FiPlusCircle,
  FiActivity,
  FiUsers,
  FiBell,
  FiBarChart2,
  FiSmile,
  FiShield,
  FiTrendingUp,
  FiFileText,
  FiLayers,
  FiCpu,
  FiLock,
  FiEdit2,
  FiZap,
  FiCheckSquare,
  FiSettings,
  FiRadio,
  FiClipboard,
  FiCalendar,
} from 'react-icons/fi';

export const PATIENT_NAV = [
  { to: '/dashboard/patient', icon: FiHome, label: 'Dashboard' },
  { to: '/dashboard/patient/medical-profile', icon: FiHeart, label: 'Medical Profile' },
  { to: '/medications', icon: FiPlusCircle, label: 'Medications' },
  { to: '/prescriptions', icon: FiFileText, label: 'Prescriptions' },
  { to: '/medication-plans', icon: FiLayers, label: 'Plans & Templates' },
  { to: '/smart-reminders', icon: FiBell, label: 'Smart Reminders' },
  { to: '/adherence', icon: FiBarChart2, label: 'Adherence Monitor' },
  { to: '/ai-insights', icon: FiCpu, label: 'AI Risk & Insights' },
  { to: '/reports', icon: FiTrendingUp, label: 'Health Reports' },
  { to: '/notifications', icon: FiRadio, label: 'Notifications' },
  { to: '/push-alerts', icon: FiZap, label: 'Push & Watch Alerts' },
  { to: '/vitals', icon: FiActivity, label: 'Health Vitals' },
  { to: '/mood', icon: FiSmile, label: 'Mood Check' },
  { to: '/dashboard/patient/care-team', icon: FiUsers, label: 'Care Team' },
  { to: '/emergency-contacts', icon: FiShield, label: 'Emergency Support' },
  { to: '/security', icon: FiLock, label: 'Security & Audit' },
];

export const CAREGIVER_NAV = [
  { to: '/dashboard/caregiver', icon: FiHome, label: 'Caregiver Hub' },
  { to: '/dashboard/caregiver/monitoring', icon: FiActivity, label: 'Patient Monitoring' },
  { to: '/dashboard/caregiver/notes', icon: FiEdit2, label: 'Notes Log' },
  { to: '/dashboard/caregiver/alerts', icon: FiBell, label: 'Alerts Hub' },
  { to: '/dashboard/caregiver/cognitive', icon: FiZap, label: 'Cognitive Status' },
  { to: '/prescriptions', icon: FiFileText, label: 'Prescriptions' },
  { to: '/medication-plans', icon: FiLayers, label: 'Plans & Approvals' },
  { to: '/ai-insights', icon: FiCpu, label: 'AI Risk & Insights' },
  { to: '/dashboard/caregiver/reports', icon: FiCheckSquare, label: 'Reports & Analytics' },
  { to: '/notifications', icon: FiRadio, label: 'Notifications' },
  { to: '/push-alerts', icon: FiZap, label: 'Push & Watch Alerts' },
  { to: '/emergency-contacts', icon: FiHeart, label: 'Emergency Support' },
  { to: '/security', icon: FiLock, label: 'Security & Audit' },
];

export const DOCTOR_NAV = [
  { to: '/dashboard/doctor', icon: FiHome, label: 'Doctor Dashboard' },
  { to: '/doctor/patients', icon: FiUsers, label: 'My Patients' },
  { to: '/prescriptions', icon: FiClipboard, label: 'Prescriptions' },
  { to: '/medication-plans', icon: FiLayers, label: 'Plan Approvals' },
  { to: '/ai-insights', icon: FiCpu, label: 'AI Risk & Insights' },
  { to: '/reports', icon: FiBarChart2, label: 'Health Analytics' },
  { to: '/notifications', icon: FiBell, label: 'Notifications' },
  { to: '/push-alerts', icon: FiZap, label: 'Push & Watch Alerts' },
  { to: '/security', icon: FiLock, label: 'Security & Audit' },
];

export const ADMIN_NAV = [
  { to: '/dashboard/admin', icon: FiHome, label: 'Admin Overview' },
  { to: '/admin/users', icon: FiUsers, label: 'User Management' },
  { to: '/admin/roles', icon: FiShield, label: 'Roles & Access' },
  { to: '/admin/analytics', icon: FiBarChart2, label: 'Platform Analytics' },
  { to: '/admin/alerts', icon: FiRadio, label: 'Broadcast & Alerts' },
  { to: '/security', icon: FiLock, label: 'Security & Audit' },
  { to: '/admin/system', icon: FiSettings, label: 'System Settings' },
  { to: '/notifications', icon: FiBell, label: 'Notifications' },
  { to: '/push-alerts', icon: FiZap, label: 'Push & Watch Alerts' },
];

export const getNavItemsByRole = (role) => {
  switch (role) {
    case 'caregiver':
      return CAREGIVER_NAV;
    case 'doctor':
      return DOCTOR_NAV;
    case 'admin':
      return ADMIN_NAV;
    case 'patient':
    default:
      return PATIENT_NAV;
  }
};

export const ROLE_REDIRECT = {
  patient: '/dashboard/patient',
  caregiver: '/dashboard/caregiver',
  doctor: '/dashboard/doctor',
  admin: '/dashboard/admin',
};

export { FiCalendar };
