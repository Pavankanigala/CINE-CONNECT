import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AuthPage } from './pages/AuthPage';
import { DiscoverTalentPage } from './pages/DiscoverTalentPage';
import { HomePage } from './pages/HomePage';
import { MessagesPage } from './pages/MessagesPage';
import { OpportunitiesPage } from './pages/OpportunitiesPage';
import { PlansPage } from './pages/PlansPage';
import { ProductionDetailPage } from './pages/ProductionDetailPage';
import { ProductionsPage } from './pages/ProductionsPage';
import { RecruiterDashboardPage } from './pages/RecruiterDashboardPage';
import { TalentDashboardPage } from './pages/TalentDashboardPage';
import { TalentProfilePage } from './pages/TalentProfilePage';

const DashboardGate: React.FC = () => {
  const { user, loading } = useAuth();
  if (loading) return <div className="p-12 text-center text-zinc-400">Loading workspace...</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === 'admin') return <Navigate to="/admin" replace />;
  return user.role === 'recruiter' ? <RecruiterDashboardPage /> : <TalentDashboardPage />;
};

const AdminGate: React.FC = () => {
  const { user, loading } = useAuth();
  if (loading) return <div className="p-12 text-center text-zinc-400">Loading admin console...</div>;
  if (!user || user.role !== 'admin') return <Navigate to="/login" replace />;
  return <AdminDashboardPage />;
};

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="flex min-h-screen flex-col bg-obsidian text-zinc-100">
          <Navbar />
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/login" element={<AuthPage mode="login" />} />
              <Route path="/register" element={<AuthPage mode="register" />} />
              <Route path="/discover" element={<DiscoverTalentPage />} />
              <Route path="/talent/:id" element={<TalentProfilePage />} />
              <Route path="/opportunities" element={<OpportunitiesPage />} />
              <Route path="/productions" element={<ProductionsPage />} />
              <Route path="/productions/:id" element={<ProductionDetailPage />} />
              <Route path="/messages" element={<MessagesPage />} />
              <Route path="/plans" element={<PlansPage />} />
              <Route path="/dashboard" element={<DashboardGate />} />
              <Route path="/admin" element={<AdminGate />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
          <Footer />
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
