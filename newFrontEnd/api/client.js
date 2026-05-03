import axios from "axios";
import * as SecureStore from "expo-secure-store";

const client = axios.create({
  baseURL: "https://5480-103-100-5-123.ngrok-free.app/api", // Replace with your IP for physical device
});

client.interceptors.request.use(async (config) => {
  const token = await SecureStore.getItemAsync("token");
  console.log("[API Request]", config.method?.toUpperCase(), config.url);
  console.log("[API Token]", token ? `Bearer ${token.slice(0, 15)}...` : "NO TOKEN");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

client.interceptors.response.use(
  (response) => {
    console.log("[API Response]", response.status, response.config.url);
    return response;
  },
  (error) => {
    console.error("[API Error]", error.config?.url, error.response?.status, error.response?.data || error.message);
    return Promise.reject(error);
  }
);

export default client;
