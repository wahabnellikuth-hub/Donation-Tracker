import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { PublicViewer } from './components/viewer/PublicViewer';
import { AppProvider, useApp } from './context/AppContext';

const AdminDashboard = lazy(() =>
  import('./components/admin/AdminDashboard').then((m) => ({
    default: m.AdminDashboard,
  }))
);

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

const AdminLoadingFallback: React.FC = () => (
  <div className="min-h-screen flex items-center justify-center bg-stone-100 text-stone-700 font-bold text-sm">
    Loading Admin Dashboard...
  </div>
);

export function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<PublicViewerPage />} />
          <Route path="/public" element={<PublicViewerPage />} />
          <Route
            path="/admin/*"
            element={
              <Suspense fallback={<AdminLoadingFallback />}>
                <AdminDashboard />
              </Suspense>
            }
          />
          <Route
            path="/admin.html"
            element={
              <Suspense fallback={<AdminLoadingFallback />}>
                <AdminDashboard />
              </Suspense>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
}

export default App;
