import api, { API_BASE } from "./client";

const PAGE_SIZE = 20;

export async function getConversationFor(listingId) {
  const response = await api.get(`/listings/${listingId}/conversation`);
  return response.data;
}

export async function startConversation(listingId, text) {
  const response = await api.post(`/listings/${listingId}/conversations`, { text });
  return response.data;
}

export async function getConversations(page) {
  const response = await api.get("/conversations", {
    params: { page, page_size: PAGE_SIZE },
  });
  return response.data;
}

export async function getConversation(conversationId) {
  const response = await api.get(`/conversations/${conversationId}`);
  return response.data;
}

export async function getUnreadCount() {
  const response = await api.get("/conversations/unread-count");
  return response.data.count;
}

async function getMessages(conversationId, before = null, limit = 30) {
  const params = { limit };
  if (before) params.before = before;

  const response = await api.get(`/conversations/${conversationId}/messages`, {
    params,
  });
  return response.data;
}

async function postMessage(conversationId, text) {
  const response = await api.post(`/conversations/${conversationId}/messages`, {
    text,
  });
  return response.data;
}

/** What the chat hook needs to run a conversation. Build it with useMemo. */
export function conversationChatAdapter(conversationId) {
  return {
    load: (before = null) => getMessages(conversationId, before),
    send: (text) => postMessage(conversationId, text),
    markRead: (messageId) =>
      api.post(`/receipts/conversations/${conversationId}`, { message_id: messageId }),
    open: () =>
      new WebSocket(
        `${API_BASE.replace(/^http/, "ws")}/conversations/${conversationId}/ws`
      ),
  };
}