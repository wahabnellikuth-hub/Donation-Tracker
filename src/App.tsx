import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { PublicViewer } from './components/viewer/PublicViewer';
import { AppProvider, useApp } from './context/AppContext';

const PublicViewerPage: React.FC = () => {
  const { state, viewerLanguage, setViewerLanguage, loading } = useApp();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-50 text-emerald-800 font-bold lang-ml">
        വിവരങ്ങൾ ലോഡ് ചെയ്യുന്നു...
      </div>
    );
  }

  return (
    <PublicViewer
      bundle={state.published}
      projectInfo={state.projectInfo}
      categories={state.categories}
      contributors={state.contributors}
      lang={viewerLanguage}
      onChangeLanguage={setViewerLanguage}
    />
  );
};

export function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<PublicViewerPage />} />
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
}

export default App;
