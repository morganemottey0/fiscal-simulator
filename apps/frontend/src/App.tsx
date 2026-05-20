import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/layout/Navbar';
import ProtectedRoute from './components/layout/ProtectedRoute';

import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import SimulatorPage from './pages/SimulatorPage';
import HistoryPage from './pages/HistoryPage';
import SimulationDetailPage from './pages/SimulationDetailPage';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminUsers from './pages/admin/AdminUsers';
import AdminSimulations from './pages/admin/AdminSimulations';
import AdminPresets from './pages/admin/AdminPresets';

export default function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <main>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            <Route path="/app" element={<ProtectedRoute><SimulatorPage /></ProtectedRoute>} />
            <Route path="/app/history" element={<ProtectedRoute><HistoryPage /></ProtectedRoute>} />
            <Route path="/app/simulation/:id" element={<ProtectedRoute><SimulationDetailPage /></ProtectedRoute>} />

            <Route path="/admin" element={<ProtectedRoute requireAdmin><AdminDashboard /></ProtectedRoute>} />
            <Route path="/admin/users" element={<ProtectedRoute requireAdmin><AdminUsers /></ProtectedRoute>} />
            <Route path="/admin/simulations" element={<ProtectedRoute requireAdmin><AdminSimulations /></ProtectedRoute>} />
            <Route path="/admin/presets" element={<ProtectedRoute requireAdmin><AdminPresets /></ProtectedRoute>} />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
        {/* Legal banner */}
        <div className="bg-amber-50 border-t border-amber-200 py-2 px-4 text-center text-xs text-amber-800">
          Simulation indicative 2024 — Ces calculs sont des estimations. Consultez un expert-comptable pour une analyse personnalisée.
        </div>
      </div>
    </BrowserRouter>
  );
}
