import api from "./client";

const PAGE_SIZE = 10;

export async function getListings(params = {}) {
  const response = await api.get("/listings", { params });
  return response.data;
}

export async function getListing(listingId) {
  const response = await api.get(`/listings/${listingId}`);
  return response.data;
}

export async function createListing(payload) {
  const response = await api.post("/listings", payload);
  return response.data;
}

export async function updateListing(listingId, payload) {
  const response = await api.put(`/listings/${listingId}`, payload);
  return response.data;
}

export async function deleteListing(listingId) {
  const response = await api.delete(`/listings/${listingId}`);
  return response.data;
}

export async function setListingStatus(listingId, status) {
  const response = await api.patch(`/listings/${listingId}/status`, { status });
  return response.data;
}

export async function uploadListingImage(listingId, file) {
  const formData = new FormData();
  formData.append("file", file);

  const response = await api.patch(`/listings/${listingId}/image`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data;
}

export async function getMyListings(page, status = "") {
  const params = { page, page_size: PAGE_SIZE };
  if (status) params.status = status;

  const response = await api.get("/me/listings", { params });
  return response.data;
}