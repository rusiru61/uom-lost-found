import api from "./client";

export async function getLoans(listingId) {
  const response = await api.get(`/listings/${listingId}/loans`);
  return response.data;
}

export async function requestLoan(listingId, data) {
  const response = await api.post(`/listings/${listingId}/loans`, data);
  return response.data;
}

/** action is "approve", "decline" or "cancel" */
export async function updateLoan(loanId, action) {
  const response = await api.patch(`/loans/${loanId}/${action}`);
  return response.data;
}