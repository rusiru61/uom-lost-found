import api from "./client";

export async function reportItem(itemId, payload) {
  const response = await api.post(`/items/${itemId}/report`, payload);
  return response.data;
}

export async function reportComment(itemId, commentId, payload) {
  const response = await api.post(
    `/items/${itemId}/comments/${commentId}/report`,
    payload
  );
  return response.data;
}

export async function reportListing(listingId, payload) {
  const response = await api.post(`/listings/${listingId}/report`, payload);
  return response.data;
}