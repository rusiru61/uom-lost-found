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