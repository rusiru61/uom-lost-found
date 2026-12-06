import { Route, Routes } from "react-router-dom";

import MainLayout from "./layouts/MainLayout";
import PublicLayout from "./layouts/PublicLayout";
import ProtectedRoute from "./routes/ProtectedRoute";

import Landing from "./pages/Landing";
import Home from "./pages/Home";
import AuthPage from "./pages/AuthPage";
import CreateItem from "./pages/CreateItem";
import ItemDetails from "./pages/ItemDetails";
import NotFound from "./pages/NotFound";
import EditItem from "./pages/EditItem";
import MyActivity from "./pages/MyActivity";
import Profile from "./pages/Profile";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import VerifyEmail from "./pages/VerifyEmail";

function App() {
  return (
    <Routes>
      {/* layout route: AuthPage stays mounted across /login <-> /register */}
      <Route element={<AuthPage />}>
        <Route path="/login" />
        <Route path="/register" />
      </Route>

      <Route path="/verify-email" element={<VerifyEmail />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />

      {/* public marketing shell */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<Landing />} />
      </Route>

      {/* app shell */}
      <Route element={<MainLayout />}>
        <Route path="/browse" element={<Home />} />
        <Route path="/items/:itemId" element={<ItemDetails />} />

        <Route element={<ProtectedRoute />}>
          <Route path="/create-item" element={<CreateItem />} />
          <Route path="/items/:itemId/edit" element={<EditItem />} />
          <Route path="/my-activity" element={<MyActivity />} />
          <Route path="/profile" element={<Profile />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}

export default App;
