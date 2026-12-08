import api, { API_BASE } from "./client";

export async function getChat(itemId, before = null, limit = 30) {
  const params = { limit };
  if (before) params.before = before;

  const response = await api.get(`/items/${itemId}/chat`, { params });
  return response.data;
}

export async function sendChatMessage(itemId, text) {
  const response = await api.post(`/items/${itemId}/chat`, { text });
  return response.data;
}

export function openChatSocket(itemId) {
  const base = API_BASE.replace(/^http/, "ws");
  return new WebSocket(`${base}/items/${itemId}/chat/ws`);
}