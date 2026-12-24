import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/AppShell';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PageBoundary } from './components/PageBoundary';
import { RequireAuth } from './components/RequireAuth';
import { GlassCard, Skeleton } from './components/ui';

const Landing = lazy(() => import('./pages/Landing'));
const Overview = lazy(() => import('./pages/Overview'));
const Restock = lazy(() => import('./pages/Restock'));
const MoneyAtRisk = lazy(() => import('./pages/MoneyAtRisk'));
const Forecast = lazy(() => import('./pages/Forecast'));
const StockHealth = lazy(() => import('./pages/StockHealth'));
const Events = lazy(() => import('./pages/Events'));
const Upload = lazy(() => import('./pages/Upload'));
const Settings = lazy(() => import('./pages/Settings'));
const StoreHome = lazy(() => import('./pages/store/StoreHome'));
const StoreProduct = lazy(() => import('./pages/store/StoreProduct'));
const StoreCart = lazy(() => import('./pages/store/StoreCart'));
const DocsPage = lazy(() => import('./docs/DocsPage'));
const DocsAdminPage = lazy(() => import('./docs/AdminPage'));
const AuthPage = lazy(() => import('./pages/auth/AuthPage'));
const AuthCallback = lazy(() => import('./pages/auth/AuthCallback'));
const ShopSetup = lazy(() => import('./pages/ShopSetup'));

function PageFallback() {
  return (
    <div className="space-y-4">
      <GlassCard className="p-5">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="mt-3 h-3 w-72" />
      </GlassCard>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <GlassCard key={i} className="p-5">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="mt-4 h-8 w-28" />
          </GlassCard>
        ))}
      </div>
      <GlassCard className="p-5">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="mt-4 h-56 w-full" />
      </GlassCard>
    </div>
  );
}

export function App() {
  return (
    <Suspense fallback={<div className="p-6"><PageFallback /></div>}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/supershop" element={<Landing />} />
          <Route path="/online-seller" element={<Landing />} />
          <Route path="/small-store" element={<Landing />} />
          <Route path="/clothing" element={<Landing />} />
          {/* Old landing URL stays valid. */}
          <Route path="/small-business" element={<Landing />} />

        {/* Email + Google sign-in */}
        <Route path="/login" element={<AuthPage mode="signin" />} />
        <Route path="/signup" element={<AuthPage mode="signup" />} />
        <Route path="/auth/callback" element={<AuthCallback />} />

        {/* First screen for a new user: shop setup. */}
        <Route
          path="/app/setup"
          element={
            <RequireAuth>
              <ShopSetup />
            </RequireAuth>
          }
        />

        <Route
          path="/app/*"
          element={
            <RequireAuth>
              <AppShell>
                <ErrorBoundary>
                  <PageBoundary>
                    <Routes>
                      <Route index element={<Overview />} />
                      <Route path="forecast" element={<Forecast />} />
                      <Route path="restock" element={<Restock />} />
                      <Route path="money-at-risk" element={<MoneyAtRisk />} />
                      <Route path="stock-health" element={<StockHealth />} />
                      <Route path="events" element={<Events />} />
                      <Route path="upload" element={<Upload />} />
                      <Route path="settings" element={<Settings />} />
                      <Route path="*" element={<Navigate to="/app" replace />} />
                    </Routes>
                  </PageBoundary>
                </ErrorBoundary>
              </AppShell>
            </RequireAuth>
          }
        />

        <Route path="/store" element={<StoreHome />} />
        <Route path="/store/product/:id" element={<StoreProduct />} />
        <Route path="/store/cart" element={<StoreCart />} />

        <Route path="/docs" element={<DocsPage />} />
        <Route path="/docs/admin" element={<DocsAdminPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
    </Suspense>
  );
}
