import api from "./client";

export async function createClaim(
  itemId,
  payload
) {
  const response =
    await api.post(
      `/items/${itemId}/claims`,
      payload
    );

  return response.data;
}

export async function getClaims(
  itemId
) {
  const response =
    await api.get(
      `/items/${itemId}/claims`
    );

  return response.data;
}

export async function approveClaim(
  itemId,
  claimId
) {
  const response =
    await api.patch(
      `/items/${itemId}/claims/${claimId}/approve`
    );

  return response.data;
}

export async function rejectClaim(
  itemId,
  claimId
) {
  const response =
    await api.patch(
      `/items/${itemId}/claims/${claimId}/reject`
    );

  return response.data;
}

export async function getHandover(itemId) {
  const response = await api.get(`/items/${itemId}/handover`);
  return response.data;
}