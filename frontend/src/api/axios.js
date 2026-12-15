import axios from "axios";

// One Axios setup for the whole app (PRD section 5):
// - baseURL "/api" goes through the Vite proxy to Django.
// - withCredentials sends the Django session cookie.
// - xsrf settings make Axios send the CSRF token on every POST.
const api = axios.create({
  baseURL: "/api",
  withCredentials: true,
  xsrfCookieName: "csrftoken",
  xsrfHeaderName: "X-CSRFToken",
});

export default api;

/** Turn an Axios error into a friendly message for the user. */
export function errorMessage(err, fallback = "Something went wrong. Please try again.") {
  return err?.response?.data?.error || fallback;
}
