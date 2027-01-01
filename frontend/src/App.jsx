import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";

import ErrorBoundary from "./components/ErrorBoundary";
import RouteFallback from "./components/RouteFallback";
import ServerGate from "./components/ServerGate";
import MainLayout from "./layouts/MainLayout";
import PublicLayout from "./layouts/PublicLayout";
import ProtectedRoute from "./routes/ProtectedRoute";

// What people see first stays in the main bundle
import Home from "./pages/Home";
import Landing from "./pages/Landing";
import NotFound from "./pages/NotFound";
import Wake from "./pages/Wake";
import ScrollToTop from "./components/ScrollToTop";

// Everything else downloads when it's first needed
const AuthPage = lazy(() => import("./pages/AuthPage"));
const VerifyEmail = lazy(() => import("./pages/VerifyEmail"));
const ForgotPassword = lazy(() => import("./pages/ForgotPassword"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const ItemDetails = lazy(() => import("./pages/ItemDetails"));
const CreateItem = lazy(() => import("./pages/CreateItem"));
const EditItem = lazy(() => import("./pages/EditItem"));
const MyActivity = lazy(() => import("./pages/MyActivity"));
const Profile = lazy(() => import("./pages/Profile"));
const Privacy = lazy(() => import("./pages/Privacy"));
const Admin = lazy(() => import("./pages/Admin"));
const Marketplace = lazy(() => import("./pages/Marketplace"));
const ListingDetails = lazy(() => import("./pages/ListingDetails"));
const CreateListing = lazy(() => import("./pages/CreateListing"));
const EditListing = lazy(() => import("./pages/EditListing"));
const Messages = lazy(() => import("./pages/Messages"));
const Conversation = lazy(() => import("./pages/Conversation"));

function App() {
  return (
    <ErrorBoundary>
      <ScrollToTop />
      <ServerGate>
        <Suspense
          fallback={
            <div className="p-6 md:p-10">
              <RouteFallback />
            </div>
          }
        >
          <Routes>
            {/* layout route: AuthPage stays mounted across /login <-> /register */}
            <Route element={<AuthPage />}>
              <Route path="/login" />
              <Route path="/register" />
            </Route>

            <Route path="/verify-email" element={<VerifyEmail />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/wake" element={<Wake />} />

            {/* public marketing shell */}
            <Route element={<PublicLayout />}>
              <Route path="/" element={<Landing />} />
            </Route>

            {/* app shell */}
            <Route element={<MainLayout />}>
              <Route path="/browse" element={<Home />} />
              <Route path="/privacy" element={<Privacy />} />
              <Route path="/items/:itemId" element={<ItemDetails />} />
              <Route path="/marketplace" element={<Marketplace />} />
              <Route path="/marketplace/:listingId" element={<ListingDetails />} />

              <Route element={<ProtectedRoute />}>
                <Route path="/create-item" element={<CreateItem />} />
                <Route path="/items/:itemId/edit" element={<EditItem />} />
                <Route path="/my-activity" element={<MyActivity />} />
                <Route path="/profile" element={<Profile />} />
                <Route path="/admin" element={<Admin />} />
                <Route path="/marketplace/new" element={<CreateListing />} />
                <Route path="/marketplace/:listingId/edit" element={<EditListing />} />
                <Route path="/messages" element={<Messages />} />
                <Route path="/messages/:conversationId" element={<Conversation />} />
              </Route>

              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </Suspense>
      </ServerGate>
    </ErrorBoundary>
  );
}

export default App;