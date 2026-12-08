import { Navigate, useLocation, useNavigate } from "react-router-dom";

import AuthLayout from "../components/AuthLayout";
import LoginForm from "../components/auth/LoginForm";
import RegisterForm from "../components/auth/RegisterForm";
import { useAuth } from "../context/AuthContext";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

/** Single page for /login and /register. The URL decides which form shows. */
function AuthPage() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  const mode = pathname.startsWith("/register") ? "register" : "login";

  useDocumentTitle(mode === "login" ? "Log in" : "Register");
  
  if (isAuthenticated) return <Navigate to="/browse" replace />;

  return (
    <AuthLayout>
      <div className="w-full max-w-md rounded-[28px] border border-line bg-white p-6 shadow-soft sm:p-8">
        {mode === "login" ? (
          <LoginForm active onSwitch={() => navigate("/register")} />
        ) : (
          <RegisterForm active onSwitch={() => navigate("/login")} />
        )}
      </div>
    </AuthLayout>
  );
}

export default AuthPage;