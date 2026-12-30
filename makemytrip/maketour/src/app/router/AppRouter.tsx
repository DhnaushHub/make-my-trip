import React, { Suspense, lazy } from 'react';
import { Route, Routes } from 'react-router-dom';
import { MainLayout } from '../layouts/MainLayout';
import { HomePage } from '../../pages/home/HomePage';
import { FlightsPage } from '../../pages/flights/FlightsPage';
import { TrainsPage } from '../../pages/trains/TrainsPage';
import { HotelsPage } from '../../pages/hotels/HotelsPage';
import { BusesPage } from '../../pages/buses/BusesPage';
import { CabsPage } from '../../pages/cabs/CabsPage';
import { HolidaysPage } from '../../pages/holidays/HolidaysPage';
import { DashboardPage } from '../../pages/dashboard/DashboardPage';
import { BookingsPage } from '../../pages/bookings/BookingsPage';
import { BookingDetailsPage } from '../../pages/bookings/BookingDetailsPage';
import { WishlistPage } from '../../pages/wishlist/WishlistPage';
import { LoginPage } from '../../pages/auth/LoginPage';
import { SignupPage } from '../../pages/auth/SignupPage';
import { SupportPage } from '../../pages/support/SupportPage';
import { AboutPage, PrivacyPage, TermsPage } from '../../pages/info/InfoPages';
import { SettingsPage } from '../../pages/info/SettingsPage';
import { ContactPage } from '../../pages/info/ContactPage';
import { PasswordRecoveryPage } from '../../pages/auth/PasswordRecoveryPage';
import { NotFoundPage } from '../../pages/info/NotFoundPage';
import { ProtectedRoute } from '../../routes/ProtectedRoute';
import { PublicRoute } from '../../routes/PublicRoute';
import { RoleBasedRoute } from '../../routes/RoleBasedRoute';
import { NotificationsPage, RestaurantsPage, SearchHistoryPage } from '../../pages/navigation/UtilityPages';
import { TravelResultsSkeleton } from '../../components/loaders/TravelLoaders';

const ExploreDestinationsPage = lazy(() =>
  import('../../pages/explore/ExploreDestinationsPage').then((m) => ({ default: m.ExploreDestinationsPage }))
);
const DestinationDetailsPage = lazy(() =>
  import('../../pages/explore/DestinationDetailsPage').then((m) => ({ default: m.DestinationDetailsPage }))
);
const AdminDashboardPage = lazy(() =>
  import('../../pages/admin/NewAdminDashboardPage').then((m) => ({ default: m.NewAdminDashboardPage }))
);
const LocationMapPage = lazy(() =>
  import('../../pages/explore/LocationMapPage').then((m) => ({ default: m.LocationMapPage }))
);
const TicketVerificationPage = lazy(() =>
  import('../../pages/TicketVerificationPage').then((m) => ({ default: m.TicketVerificationPage }))
);
const PaymentHistoryPage = lazy(() =>
  import('../../pages/PaymentHistoryPage').then((m) => ({ default: m.PaymentHistoryPage }))
);
const PaymentStatusPage = lazy(() =>
  import('../../pages/PaymentStatusPage').then((m) => ({ default: m.PaymentStatusPage }))
);
const WalletPage = lazy(() =>
  import('../../pages/WalletPage').then((m) => ({ default: m.WalletPage }))
);

const LazyWrap: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <Suspense fallback={<div className="section shell"><TravelResultsSkeleton kind="HOLIDAY" count={4} /></div>}>
    {children}
  </Suspense>
);

export const AppRouter: React.FC = () => (
  <Routes>
    <Route element={<MainLayout />}>
      <Route path="/" element={<HomePage />} />
      <Route path="/explore" element={<LazyWrap><ExploreDestinationsPage /></LazyWrap>} />
      <Route path="/destinations/:id" element={<LazyWrap><DestinationDetailsPage /></LazyWrap>} />
      <Route path="/map" element={<LazyWrap><LocationMapPage /></LazyWrap>} />
      <Route path="/verify/:token" element={<LazyWrap><TicketVerificationPage /></LazyWrap>} />
      <Route path="/flights" element={<FlightsPage />} />
      <Route path="/trains" element={<TrainsPage />} />
      <Route path="/hotels" element={<HotelsPage />} />
      <Route path="/buses" element={<BusesPage />} />
      <Route path="/cabs" element={<CabsPage />} />
      <Route path="/holidays" element={<HolidaysPage />} />
      <Route path="/restaurants" element={<RestaurantsPage />} />
      <Route path="/wishlist" element={<WishlistPage />} />
      <Route path="/support" element={<SupportPage />} />
      <Route path="/contact" element={<ContactPage />} />
      <Route path="/settings" element={<SettingsPage />} />
      <Route path="/info/terms" element={<TermsPage />} />
      <Route path="/info/privacy" element={<PrivacyPage />} />
      <Route path="/info/about" element={<AboutPage />} />

      <Route element={<PublicRoute />}>
        <Route path="/auth/login" element={<LoginPage />} />
        <Route path="/auth/signup" element={<SignupPage />} />
        <Route path="/auth/recovery" element={<PasswordRecoveryPage />} />
        <Route path="/auth/forgot-password" element={<PasswordRecoveryPage />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/profile" element={<DashboardPage />} />
        <Route path="/bookings" element={<BookingsPage />} />
        <Route path="/bookings/:id" element={<BookingDetailsPage />} />
        <Route path="/bookings/:id/payment" element={<LazyWrap><PaymentStatusPage /></LazyWrap>} />
        <Route path="/payments" element={<LazyWrap><PaymentHistoryPage /></LazyWrap>} />
        <Route path="/wallet" element={<LazyWrap><WalletPage /></LazyWrap>} />
        <Route path="/search-history" element={<SearchHistoryPage />} />
        <Route path="/notifications" element={<NotificationsPage />} />
      </Route>

      <Route element={<RoleBasedRoute allowedRoles={['ADMIN']} />}>
        <Route path="/admin" element={<LazyWrap><AdminDashboardPage /></LazyWrap>} />
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Route>
  </Routes>
);
