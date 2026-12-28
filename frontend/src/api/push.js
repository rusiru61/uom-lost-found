import api from "./client";

export async function getPushConfig() {
  const response = await api.get("/push/config");
  return response.data;
}

export async function savePushSubscription(subscription) {
  const response = await api.post("/me/push-subscriptions", subscription);
  return response.data;
}

/** accessToken is only needed at logout, when the stored token is already gone. */
export async function removePushSubscription(endpoint, accessToken = null) {
  const options = accessToken
    ? { headers: { Authorization: `Bearer ${accessToken}` } }
    : undefined;

  const response = await api.post(
    "/me/push-subscriptions/unsubscribe",
    { endpoint },
    options
  );
  return response.data;
}

export async function sendTestPush() {
  const response = await api.post("/me/push-test");
  return response.data;
}