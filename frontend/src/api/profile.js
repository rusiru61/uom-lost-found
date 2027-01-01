import api from "./client";

export async function getProfile() {
  const response = await api.get("/me/profile");
  return response.data;
}

export async function updateProfile(payload) {
  const response = await api.put("/me/profile", payload);
  return response.data;
}

export async function getMyData() {
  const response = await api.get("/me/export");
  return response.data;
}

export async function deleteAccount(password) {
  const response = await api.post("/me/delete", { password });
  return response.data;
}