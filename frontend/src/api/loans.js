import api from "./client";

export async function getLoans(listingId) {
  const response = await api.get(`/listings/${listingId}/loans`);
  return response.data;
}

export async function requestLoan(listingId, data) {
  const response = await api.post(`/listings/${listingId}/loans`, data);
  return response.data;
}

/** action: approve, decline, cancel, handover, returned or confirm-return */
export async function updateLoan(loanId, action) {
  const response = await api.patch(`/loans/${loanId}/${action}`);
  return response.data;
}

export async function moveDueDate(loanId, dueOn) {
  const response = await api.patch(`/loans/${loanId}/due`, { due_on: dueOn });
  return response.data;
}

export async function getMyLoans() {
  const response = await api.get("/me/loans");
  return response.data;
}