import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Link, Route, Routes } from "react-router-dom";
import { AppShell } from "./components/AppShell";
import { AdminPage } from "./pages/AdminPage";
import { GlobalPage } from "./pages/GlobalPage";
import { InvitePage } from "./pages/InvitePage";
import { LoginPage } from "./pages/LoginPage";
import { ModulePage } from "./pages/ModulePage";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
      refetchOnWindowFocus: false,
    },
  },
});

function NotFoundPage() {
  return (
    <section className="not-found-page" aria-labelledby="not-found-title">
      <div className="not-found-card">
        <span className="eyebrow">NAVIGATION RECOVERY</span>
        <div className="not-found-code">404 <span>· ROUTE NOT FOUND</span></div>
        <h1 id="not-found-title">This view is outside the current map.</h1>
        <p>The address does not match a GOD'S EYE workspace. Return to the global intelligence view or choose a module from navigation.</p>
        <Link className="primary-link-button" to="/">Return to global intelligence</Link>
      </div>
    </section>
  );
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route element={<AppShell />}>
            <Route index element={<GlobalPage />} />
            <Route path="login" element={<LoginPage />} />
            <Route path="invite/:token" element={<InvitePage />} />
            <Route path="locations" element={<ModulePage moduleId="locations" />} />
            <Route path="satellites" element={<ModulePage moduleId="satellites" />} />
            <Route path="cameras" element={<ModulePage moduleId="cameras" />} />
            <Route path="assets" element={<ModulePage moduleId="assets" />} />
            <Route path="drones" element={<ModulePage moduleId="drones" />} />
            <Route path="analysis" element={<ModulePage moduleId="analysis" />} />
            <Route path="assistant" element={<ModulePage moduleId="assistant" />} />
            <Route path="incidents" element={<ModulePage moduleId="incidents" />} />
            <Route path="events" element={<ModulePage moduleId="events" />} />
            <Route path="reports" element={<ModulePage moduleId="reports" />} />
            <Route path="admin" element={<AdminPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
