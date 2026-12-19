import api from "./api";

export async function getSettings() {
  const { data } = await api.get("/settings");
  return data;
}

export async function updateSettings(settingsData) {
  const { data } = await api.put("/settings", settingsData);
  return data;
}
