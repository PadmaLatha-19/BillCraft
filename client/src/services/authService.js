import api from "./api";

export async function login(credentials) {
  const { data } = await api.post("/auth/login", credentials);
  return data;
}

export async function register(payload) {
  const body = {
    name: payload.name || payload.fullName,
    email: payload.email,
    password: payload.password,
  };
  const { data } = await api.post("/auth/register", body);
  return data;
}

export async function getProfile() {
  const { data } = await api.get("/users/profile");
  return data;
}

export async function checkHealth() {
  const { data } = await api.get("/health");
  return data;
}
