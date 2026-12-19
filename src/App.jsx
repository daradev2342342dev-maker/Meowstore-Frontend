import PackagesPage from './pages/PackagesPage';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import PublicLayout from './layouts/PublicLayout';
import HomePage from './pages/HomePage';
import GamesCatalogPage from './pages/GamesCatalogPage';
import GameTopUpPage from './pages/GameTopUpPage';
import OrderTrackingPage from './pages/OrderTrackingPage';
import { LoginPage, RegisterPage, ForgotPasswordPage, ResetPasswordPage } from './pages/AuthPages';
import { PromotionsPage, PaymentPage, PaymentResultPage, ContactPage, StaticInfoPage, NotFoundPage } from './pages/InfoPages';
import { lazy, Suspense } from 'react';

const CustomerDashboard = lazy(() => import('./customer/CustomerDashboard'));
const AdminDashboard = lazy(() => import('./admin/AdminDashboard'));

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/packages" element={<PackagesPage />} />
            <Route path="/games" element={<GamesCatalogPage />} />
            <Route path="/games/:slug" element={<GameTopUpPage />} />
            <Route path="/promotions" element={<PromotionsPage />} />
            <Route path="/payment/:orderId" element={<PaymentPage />} />
            <Route path="/payment-result" element={<PaymentResultPage />} />
            <Route path="/track-order" element={<OrderTrackingPage />} />
            <Route path="/how-to-top-up" element={<StaticInfoPage title="How to Top Up"><p>1. Choose your game. 2. Enter your Player ID & Server ID. 3. Select your package and pay via ABA PayWay or KHQR.</p></StaticInfoPage>} />
            <Route path="/about" element={<StaticInfoPage title="About MEOW STORE"><p>MEOW STORE — Play More, Pay Less! We provide fast, secure, automated 24/7 game top-ups.</p></StaticInfoPage>} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/faq" element={<StaticInfoPage title="Frequently Asked Questions"><p>Orders are delivered automatically within seconds after payment verification via ABA PayWay or KHQR.</p></StaticInfoPage>} />
            <Route path="/privacy-policy" element={<StaticInfoPage title="Privacy Policy"><p>We respect your privacy and never share your personal information or game account details.</p></StaticInfoPage>} />
            <Route path="/terms" element={<StaticInfoPage title="Terms & Conditions"><p>Please double-check your Player ID and Server ID before completing payment. Digital top-ups are non-refundable once delivered.</p></StaticInfoPage>} />
            <Route path="/refund-policy" element={<StaticInfoPage title="Refund Policy"><p>Failed top-ups that cannot be delivered are eligible for a full refund or manual review.</p></StaticInfoPage>} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/dashboard/*" element={
              <Suspense fallback={<p role="status">Loading dashboard...</p>}>
                <CustomerDashboard />
              </Suspense>
            } />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
          <Route path="/admin/*" element={
            <Suspense fallback={<p role="status">Loading dashboard...</p>}>
              <AdminDashboard />
            </Suspense>
          } />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
