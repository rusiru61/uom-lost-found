import api from "./client";

const PAGE_SIZE = 10;

export async function getMySummary() {
  const response = await api.get("/me/summary");
  return response.data;
}

export async function getMyItems(page, status = "") {
  const params = { page, page_size: PAGE_SIZE };
  if (status) params.status = status;

  const response = await api.get("/me/items", { params });
  return response.data;
}

export async function getMyClaims(page) {
  const response = await api.get("/me/claims", {
    params: { page, page_size: PAGE_SIZE },
  });
  return response.data;
}