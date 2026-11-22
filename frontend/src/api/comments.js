import api from "./client";

export async function getComments(
  itemId,
  params = {}
) {
  const response =
    await api.get(
      `/items/${itemId}/comments`,
      {
        params,
      }
    );

  return response.data;
}

export async function createComment(
  itemId,
  payload
) {
  const response =
    await api.post(
      `/items/${itemId}/comments`,
      payload
    );

  return response.data;
}