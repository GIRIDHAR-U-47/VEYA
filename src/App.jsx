import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import ParentVoicePage from './pages/ParentVoicePage';
import { LoginPage, SignupPage } from './pages/AuthPages';
import DashboardLayout from './components/DashboardLayout';
import OverviewPage from './pages/family/OverviewPage';
import ParentsPage from './pages/family/ParentsPage';
import MedicinesPage from './pages/family/MedicinesPage';
import RemindersPage from './pages/family/RemindersPage';
import ActivityAlertsPage from './pages/family/ActivityAlertsPage';

function ProtectedRoute({ children }) {
  const { caregiver, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen bg-[#090909] flex items-center justify-center text-[#A1A1AA] text-sm">
        Checking session...
      </div>
    );
  }
  if (!caregiver) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Existing Parent Voice Interface */}
          <Route path="/" element={<ParentVoicePage />} />
          <Route path="/parent" element={<ParentVoicePage />} />

          {/* Caregiver Auth */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />

          {/* Minimal 5-Section Family Dashboard */}
          <Route
            path="/family"
            element={
              <ProtectedRoute>
                <DashboardLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<OverviewPage />} />
            <Route path="parents" element={<ParentsPage />} />
            <Route path="medicines" element={<MedicinesPage />} />
            <Route path="reminders" element={<RemindersPage />} />
            <Route path="activity" element={<ActivityAlertsPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
