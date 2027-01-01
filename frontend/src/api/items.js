import api from "./client";

export async function getItems(
  params = {}
) {
  const response =
    await api.get(
      "/items",
      {
        params,
      }
    );

  return response.data;
}

export async function getItem(
  itemId
) {
  const response =
    await api.get(
      `/items/${itemId}`
    );

  return response.data;
}

export async function createItem(
  payload
) {
  const response =
    await api.post(
      "/items",
      payload
    );

  return response.data;
}

export async function uploadItemImage(
  itemId,
  file
) {
  const formData =
    new FormData();

  formData.append(
    "file",
    file
  );

  const response =
    await api.patch(
      `/items/${itemId}/image`,
      formData,
      {
        headers: {
          "Content-Type":
            "multipart/form-data",
        },
      }
    );

  return response.data;
}

export async function updateItem(itemId, payload) {
  const response = await api.put(`/items/${itemId}`, payload);
  return response.data;
}

export async function deleteItem(itemId) {
  const response = await api.delete(`/items/${itemId}`);
  return response.data;
}

export async function resolveItem(itemId) {
  const response = await api.patch(`/items/${itemId}/resolve`);
  return response.data;
}

export async function renewItem(itemId) {
  const response = await api.post(`/items/${itemId}/renew`);
  return response.data;
}