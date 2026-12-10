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