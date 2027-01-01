import api from "./client";

const PAGE_SIZE = 10;

export async function getReports(page, status = "open") {
  const response = await api.get("/admin/reports", {
    params: { page, page_size: PAGE_SIZE, status },
  });
  return response.data;
}

export async function dismissReport(reportId) {
  const response = await api.patch(`/admin/reports/${reportId}/dismiss`);
  return response.data;
}

export async function removeItem(itemId) {
  const response = await api.delete(`/admin/items/${itemId}`);
  return response.data;
}

export async function removeComment(commentId) {
  const response = await api.delete(`/admin/comments/${commentId}`);
  return response.data;
}

export async function removeListing(listingId) {
  const response = await api.delete(`/admin/listings/${listingId}`);
  return response.data;
}


export async function restoreContent(targetType, targetId) {
  const response = await api.post(`/admin/content/${targetType}/${targetId}/restore`);
  return response.data;
}

// filter is a JSON string, so the list can tell when the search changes
export async function getUsers(page, filter) {
  const { q, bannedOnly } = JSON.parse(filter);
  const response = await api.get("/admin/users", {
    params: {
      page,
      page_size: PAGE_SIZE,
      q: q || undefined,
      banned: bannedOnly || undefined,
    },
  });
  return response.data;
}

export async function banUser(userId, reason) {
  const response = await api.post(`/admin/users/${userId}/ban`, { reason });
  return response.data;
}

export async function unbanUser(userId) {
  const response = await api.delete(`/admin/users/${userId}/ban`);
  return response.data;
}

export async function getActions(page) {
  const response = await api.get("/admin/actions", {
    params: { page, page_size: PAGE_SIZE },
  });
  return response.data;
}

export async function removeMessage(messageId) {
  const response = await api.delete(`/admin/messages/${messageId}`);
  return response.data;
}

export async function deleteUser(userId) {
  const response = await api.delete(`/admin/users/${userId}`);
  return response.data;
}