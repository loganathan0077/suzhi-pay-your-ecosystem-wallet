export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:10000/api/v1";

export class ApiError extends Error {
  status: number;
  errorCode: string;
  constructor(status: number, message: string, errorCode: string) {
    super(message);
    this.status = status;
    this.errorCode = errorCode;
  }
}

export const fetchApi = async (endpoint: string, options: RequestInit = {}) => {
  const token = typeof window !== "undefined" ? localStorage.getItem("suzhi_token") : null;

  const headers = new Headers(options.headers);
  headers.set("Content-Type", "application/json");
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  const data = await response.json();

  if (!response.ok) {
    if (response.status === 401 && typeof window !== "undefined") {
      localStorage.removeItem("suzhi_token");
      localStorage.removeItem("suzhi_user");
      window.dispatchEvent(new Event("auth-change"));
    }
    throw new ApiError(
      response.status,
      data.message || "API Error",
      data.errorCode || "UNKNOWN_ERROR",
    );
  }

  return data;
};
