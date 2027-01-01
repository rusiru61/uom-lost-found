import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import { getProfile, updateProfile } from "../api/profile";
import Button from "../components/ui/Button";
import { ErrorState } from "../components/ui/EmptyState";
import { Field, Input } from "../components/ui/Field";
import Skeleton from "../components/ui/Skeleton";
import { useToast } from "../components/ui/Toast";
import { useAuth } from "../context/AuthContext";
import { getErrorMessage } from "../lib/errors";
import { validatePhone } from "../lib/validation";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { logoutEverywhere } from "../api/auth";
import PushSettings from "../components/PushSettings";
import DataExport from "../components/DataExport";
import DeleteAccount from "../components/DeleteAccount"

function Profile() {
  useDocumentTitle("Profile");
  const navigate = useNavigate();
  const toast = useToast();
  const { logout } = useAuth();

  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({
    name: "",
    phone: "",
    notify: true,
    receipts: true,
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;

    getProfile()
      .then((data) => {
        if (cancelled) return;
        setProfile(data);
        setForm({
          name: data.name,
          phone: data.phone ?? "",
          notify: data.email_notifications,
          receipts: data.read_receipts ?? true,
        });
        setFailed(false);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  async function handleSubmit(e) {
    e.preventDefault();

    const next = {
      name: form.name.trim() ? "" : "Enter your name.",
      phone: validatePhone(form.phone),
    };
    setErrors(next);
    if (next.name || next.phone) return;

    setSaving(true);
    try {
      const saved = await updateProfile({
        name: form.name.trim(),
        phone: form.phone.trim() || null,
        email_notifications: form.notify,
        read_receipts: form.receipts,
      });
      setProfile(saved);
      setForm({
        name: saved.name,
        phone: saved.phone ?? "",
        notify: saved.email_notifications,
        receipts: saved.read_receipts ?? true,
      });
      toast.success("Profile saved");
    } catch (err) {
      toast.error(getErrorMessage(err, "Couldn't save your profile. Try again."));
    } finally {
      setSaving(false);
    }
  }

  function handleLogout() {
    logout();
    navigate("/");
    toast.success("Logged out");
  }

  if (failed) {
    return (
      <ErrorState
        onRetry={() => {
          setFailed(false);
          setLoading(true);
          setReloadKey((k) => k + 1);
        }}
      />
    );
  }

  async function handleLogoutAll() {
    try {
      await logoutEverywhere();
    } catch (err) {
      toast.error(getErrorMessage(err, "Couldn't log you out everywhere. Try again."));
      return;
    }

    logout();
    navigate("/");
    toast.success("Logged out of all devices");
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <Skeleton className="h-12 w-56" />
        <Skeleton className="h-80 w-full rounded-card" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-4xl font-extrabold tracking-tight md:text-5xl">
        Your profile
      </h1>
      <p className="mt-2 text-muted">
        Your details are only shared with the other person on a claim after it
        is approved.
      </p>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="mt-8 space-y-5 rounded-card border border-line bg-white p-6 md:p-8"
      >
        <Field label="Name" htmlFor="name" error={errors.name}>
          <Input
            id="name"
            autoComplete="name"
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
          />
        </Field>

        <Field label="Email" htmlFor="email">
          <Input
            id="email"
            value={profile.email}
            disabled
            className="disabled:bg-cream disabled:text-muted"
          />
        </Field>

        <Field
          label="Contact number (optional)"
          htmlFor="phone"
          error={errors.phone}
          hint="WhatsApp or phone, like 0771234567. Only the other person on an approved claim can see it."
        >
          <Input
            id="phone"
            type="tel"
            autoComplete="tel"
            placeholder="0771234567"
            value={form.phone}
            onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
          />
        </Field>

        <label className="flex cursor-pointer items-start gap-3 text-sm">
          <input
            type="checkbox"
            checked={form.notify}
            onChange={(e) =>
              setForm((f) => ({ ...f, notify: e.target.checked }))
            }
            className="mt-0.5 h-4 w-4 accent-brand-500"
          />
          <span>
            <span className="font-semibold">Email me about claims</span>
            <span className="block text-muted">
              New claims on your items, and decisions on claims you sent.
            </span>
          </span>
        </label>

        <label className="flex cursor-pointer items-start gap-3 text-sm">
          <input
            type="checkbox"
            checked={form.receipts}
            onChange={(e) =>
              setForm((f) => ({ ...f, receipts: e.target.checked }))
            }
            className="mt-0.5 h-4 w-4 accent-brand-500"
          />
          <span>
            <span className="font-semibold">Read receipts</span>
            <span className="block text-muted">
              Show when you've seen a chat message. If you turn this off, you
              won't see other people's either.
            </span>
          </span>
        </label>

        <Button type="submit" size="lg" disabled={saving} className="w-full">
          {saving ? "Saving..." : "Save changes"}
        </Button>
      </form>

      <PushSettings />
      <DataExport />
      <DeleteAccount />

      {profile.is_admin && (
        <div className="mt-6 flex justify-center">
          <Button to="/admin" variant="secondary">
            Open moderation
          </Button>
        </div>
      )}

      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Button variant="secondary" onClick={handleLogout}>
          Log out
        </Button>
        <Button variant="ghost" className="border border-red-500 text-red-500 hover:bg-red-100 hover:text-red-500 transition-colors" onClick={handleLogoutAll}>
          Log out of all devices
        </Button>
      </div>
    </div>
  );
}

export default Profile;