import api from "./client";

const PAGE_SIZE = 10;

export async function saveSearch(payload) {
  const response = await api.post("/me/saved-searches", payload);
  return response.data;
}

export async function getSavedSearches() {
  const response = await api.get("/me/saved-searches");
  return response.data;
}

export async function deleteSavedSearch(searchId) {
  const response = await api.delete(`/me/saved-searches/${searchId}`);
  return response.data;
}

export async function getAlerts(page) {
  const response = await api.get("/me/alerts", {
    params: { page, page_size: PAGE_SIZE },
  });
  return response.data;
}

export async function getUnreadAlertCount() {
  const response = await api.get("/me/alerts/unread-count");
  return response.data.count;
}

export async function markAlertsRead() {
  const response = await api.post("/me/alerts/read");
  return response.data;
}