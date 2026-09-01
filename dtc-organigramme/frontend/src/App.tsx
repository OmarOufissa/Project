import { Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { DataProvider } from './context/DataContext';
import { ToastProvider } from './context/ToastContext';
import { TopBar } from './components/layout/TopBar';
import OrganigrammePage from './pages/Organigramme';
import AgentsPage from './pages/Agents';
import OrganisationPage from './pages/Organisation';
import DashboardPage from './pages/Dashboard';
import ImportExcelPage from './pages/ImportExcel';
import ParametresPage from './pages/Parametres';

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <DataProvider>
          <div className="flex min-h-screen flex-col bg-slate-50">
            <TopBar />
            <main className="flex-1 p-4">
              <Routes>
                <Route path="/" element={<OrganigrammePage />} />
                <Route path="/agents" element={<AgentsPage />} />
                <Route path="/organisation" element={<OrganisationPage />} />
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/import" element={<ImportExcelPage />} />
                <Route path="/parametres" element={<ParametresPage />} />
                <Route path="*" element={<PageIntrouvable />} />
              </Routes>
            </main>
          </div>
        </DataProvider>
      </ToastProvider>
    </AuthProvider>
  );
}

function PageIntrouvable() {
  return (
    <div className="mx-auto max-w-md py-20 text-center">
      <p className="text-4xl">🤔</p>
      <h1 className="mt-2 text-lg font-semibold text-slate-900">Page introuvable</h1>
    </div>
  );
}
