import { useLocation, useNavigate } from "react-router-dom";

import AuthLayout from "../components/AuthLayout";
import AuthFlipCard from "../components/auth/AuthFlipCard";
import LoginForm from "../components/auth/LoginForm";
import RegisterForm from "../components/auth/RegisterForm";

/**
 * Single page for /login and /register. The URL decides which face is up,
 * and because this component stays mounted between the two routes, changing
 * the URL plays the flip (browser back/forward flips the card too).
 */
function AuthPage() {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const mode = pathname.startsWith("/register") ? "register" : "login";

  return (
    <AuthLayout>
      <AuthFlipCard
        mode={mode}
        front={
          <LoginForm
            active={mode === "login"}
            onSwitch={() => navigate("/register")}
          />
        }
        back={
          <RegisterForm
            active={mode === "register"}
            onSwitch={() => navigate("/login")}
          />
        }
      />
    </AuthLayout>
  );
}

export default AuthPage;
