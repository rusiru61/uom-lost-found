import api from "./client";

export async function register(
  payload
) {
  const response =
    await api.post(
      "/auth/register",
      payload
    );

  return response.data;
}

export async function login(
  payload
) {
  const response =
    await api.post(
      "/auth/login",
      payload
    );

  return response.data;
}

export async function verifyEmail(token) {
  const response = await api.post("/auth/verify-email", { token });
  return response.data;
}

export async function resendVerification(email) {
  const response = await api.post("/auth/resend-verification", { email });
  return response.data;
}

export async function forgotPassword(email) {
  const response = await api.post("/auth/forgot-password", { email });
  return response.data;
}

export async function resetPassword(token, password) {
  const response = await api.post("/auth/reset-password", { token, password });
  return response.data;
}

export async function checkResetToken(token) {
  const response = await api.post("/auth/check-reset-token", { token });
  return response.data;
}

export async function logoutSession(refreshToken) {
  if (!refreshToken) return null;

  const response = await api.post("/auth/logout", { refresh_token: refreshToken });
  return response.data;
}

export async function logoutEverywhere() {
  const response = await api.post("/auth/logout-all");
  return response.data;
}