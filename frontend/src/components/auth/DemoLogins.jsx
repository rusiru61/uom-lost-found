import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import { login as loginRequest } from "../../api/auth";
import { useAuth } from "../../context/AuthContext";
import { getErrorMessage } from "../../lib/errors";
import Button from "../ui/Button";
import { useToast } from "../ui/Toast";

const PASSWORD = "DemoPass123";

const ACCOUNTS = [
  { email: "demo.finder@example.com", name: "Nimal", label: "Nimal (finder)" },
  { email: "demo.owner@example.com", name: "Kasun", label: "Kasun (owner)" },
];

/** Quick logins for the public demo. Hidden unless VITE_DEMO_LOGINS=true. */
function DemoLogins() {
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const { login } = useAuth();
  const [busy, setBusy] = useState(null);

  if (import.meta.env.VITE_DEMO_LOGINS !== "true") return null;

  async function enter(account) {
    setBusy(account.email);
    try {
      const data = await loginRequest({ email: account.email, password: PASSWORD });
      login(data.access_token, data.refresh_token);
      toast.success(`Welcome, ${account.name}`);
      navigate(location.state?.from?.pathname || "/browse", { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err, "The demo account isn't available right now."));
      setBusy(null);
    }
  }

  return (
    <div className="mt-6 rounded-2xl bg-brand-50 p-4">
      <p className="text-sm font-semibold">Just looking around?</p>
      <p className="mt-0.5 text-xs text-muted">
        Try the app with a ready-made demo account.
      </p>

      <div className="mt-3 grid grid-cols-2 gap-2">
        {ACCOUNTS.map((account) => (
          <Button
            key={account.email}
            variant="secondary"
            size="sm"
            className="w-full"
            disabled={busy !== null}
            onClick={() => enter(account)}
          >
            {busy === account.email ? "Logging in..." : account.label}
          </Button>
        ))}
      </div>
    </div>
  );
}

export default DemoLogins;