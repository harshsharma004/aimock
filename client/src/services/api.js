/**
 * src/services/api.js — Axios HTTP client for backend communication
 *
 * Creates a pre-configured Axios instance so every API call automatically:
 *  - Points to the backend base URL
 *  - Sets Content-Type: application/json
 *  - Has a sensible timeout
 *
 * Usage: import api from '../services/api'
 *        const res = await api.post('/interview/start', { role })
 */

import axios from "axios";

const api = axios.create({
  // The backend runs on port 5000; Vite dev server runs on 5173
  baseURL: "http://localhost:5000/api",
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 30000, // 30 seconds — AI calls can be slow on first request
});

// ─── Response Interceptor ─────────────────────────────────────────────────────
// Automatically extract `data` from successful responses
// and surface meaningful error messages from failed ones
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Pull the server's error message if available, else use the network error
    const message =
      error.response?.data?.message || error.message || "An unknown error occurred";
    return Promise.reject(new Error(message));
  }
);

export const apiPostForm = async (url, formData) => {
  return await axios.post("http://localhost:5000/api" + url, formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
    timeout: 30000,
  }).catch((error) => {
    const message =
      error.response?.data?.message || error.message || "An unknown error occurred";
    return Promise.reject(new Error(message));
  });
};

export default api;
