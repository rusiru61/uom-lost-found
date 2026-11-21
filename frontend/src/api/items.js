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