import axios from "axios";
import { getApiBase } from "../config/env.js";

// Giữ nguyên khóa token của bản A để storefront và Admin dùng chung.
export const ACCESS_TOKEN_KEY = "laptopstore-access";
export const REFRESH_TOKEN_KEY = "laptopstore-refresh";

const api = axios.create({
  baseURL: getApiBase(),
  timeout: 10000,
  allowAbsoluteUrls: false,
  headers: { Accept: "application/json" }
});

api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem(ACCESS_TOKEN_KEY);
  if (config.skipAuth) {
    config.headers.delete("Authorization");
  } else if (token && !config.headers.has("Authorization")) {
    config.headers.set("Authorization", `Bearer ${token}`);
  }
  return config;
});

export function getApiErrorMessage(error) {
  const data = error?.response?.data;
  const message = data?.detail || data?.message || data?.error;
  if (typeof message === "string") return message;
  if (error?.code === "ECONNABORTED") return "Yêu cầu quá thời gian chờ. Vui lòng thử lại.";
  if (error?.response?.status) return `Máy chủ trả lỗi ${error.response.status}.`;
  if (error?.request) return "Không thể kết nối máy chủ. Kiểm tra kết nối rồi thử lại.";
  return error?.message || "Đã xảy ra lỗi.";
}

// Refresh token và đồng bộ AuthContext sẽ triển khai ở đợt 3.
// Không retry POST tự động để tránh tạo đơn hoặc thao tác trùng.
export default api;
