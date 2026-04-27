// Axios-shaped client. Uses mock data in-memory; swap BASE_URL + comments to hit real API.
export const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const delay = (ms = 250) => new Promise((r) => setTimeout(r, ms));

class ApiClient {
  token: string | null = null;

  setToken(t: string | null) {
    this.token = t;
    if (t) localStorage.setItem("hotel_token", t);
    else localStorage.removeItem("hotel_token");
  }

  loadToken() {
    this.token = localStorage.getItem("hotel_token");
    return this.token;
  }

  async request<T>(fn: () => Promise<T>): Promise<T> {
    await delay();
    return fn();
  }
}

export const api = new ApiClient();
api.loadToken();
