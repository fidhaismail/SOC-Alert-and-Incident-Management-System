import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext.jsx';
import Navbar from './components/Navbar.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import RoleRoute from './components/RoleRoute.jsx';
import Toast from './components/Toast.jsx';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import AlertsList from './pages/AlertsList.jsx';
import AlertCreate from './pages/AlertCreate.jsx';
import IncidentsList from './pages/IncidentsList.jsx';
import AssetsList from './pages/AssetsList.jsx';
import ResponsesList from './pages/ResponsesList.jsx';
import UsersList from './pages/UsersList.jsx';
import './assets/common.css';

function AppWithAuth() {
  const { loading } = useAuth();

  if (loading) {
    return <div style={{ textAlign: 'center', paddingTop: '50px' }}>Loading...</div>;
  }

  return (
    <BrowserRouter>
      <Navbar />
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/alerts"
          element={
            <ProtectedRoute>
              <AlertsList />
            </ProtectedRoute>
          }
        />
        <Route
          path="/alerts/create"
          element={
            <ProtectedRoute>
              <RoleRoute roles={["Analyst"]}>
                <AlertCreate />
              </RoleRoute>
            </ProtectedRoute>
          }
        />
        <Route
          path="/incidents"
          element={
            <ProtectedRoute>
              <IncidentsList />
            </ProtectedRoute>
          }
        />
        <Route
          path="/assets"
          element={
            <ProtectedRoute>
              <AssetsList />
            </ProtectedRoute>
          }
        />
        <Route
          path="/responses"
          element={
            <ProtectedRoute>
              <ResponsesList />
            </ProtectedRoute>
          }
        />
        <Route
          path="/users"
          element={
            <ProtectedRoute>
              <RoleRoute roles={["Administrator"]}>
                <UsersList />
              </RoleRoute>
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Toast />
    </BrowserRouter>
  );
}

export default function App() {
  return <AuthProvider><AppWithAuth /></AuthProvider>;
}