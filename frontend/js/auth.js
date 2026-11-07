import { API_BASE_URL } from "./config.js";

const loginForm = document.getElementById("loginForm");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");

const adminBtn = document.getElementById("adminBtn");
const tenantBtn = document.getElementById("tenantBtn");

const togglePassword = document.getElementById("togglePassword");
const loginBtn = document.getElementById("loginBtn");
const errorMessage = document.getElementById("errorMessage");

let accountType = "admin";

adminBtn.addEventListener("click", () => {
  accountType = "admin";

  adminBtn.className =
    "account-btn bg-indigo-600 text-white rounded-lg py-3 font-medium";

  tenantBtn.className =
    "account-btn bg-slate-100 text-slate-600 rounded-lg py-3 font-medium";
});

tenantBtn.addEventListener("click", () => {
  accountType = "tenant";

  tenantBtn.className =
    "account-btn bg-indigo-600 text-white rounded-lg py-3 font-medium";

  adminBtn.className =
    "account-btn bg-slate-100 text-slate-600 rounded-lg py-3 font-medium";
});

togglePassword.addEventListener("click", () => {
  const isPassword = passwordInput.type === "password";

  passwordInput.type = isPassword ? "text" : "password";
  togglePassword.textContent = isPassword ? "Hide" : "Show";
});

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const email = emailInput.value.trim();
  const password = passwordInput.value;

  const endpoint =
    accountType === "admin" ? "/auth/login" : "/auth/tenant/login";

  errorMessage.classList.add("hidden");

  loginBtn.disabled = true;
  loginBtn.textContent = "Logging in...";

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email,
        password,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Login failed.");
    }

    // Store authentication details
    sessionStorage.setItem("token", data.token);
    sessionStorage.setItem("role", accountType);

    if (accountType === "admin") {
      sessionStorage.setItem("user", JSON.stringify(data.admin));

      window.location.href = "./admin/dashboard.html";
    } else {
      sessionStorage.setItem("user", JSON.stringify(data.tenant));

      window.location.href = "./tenant/dashboard.html";
    }
  } catch (error) {
    errorMessage.textContent = error.message;
    errorMessage.classList.remove("hidden");
  } finally {
    loginBtn.disabled = false;
    loginBtn.textContent = "Login";
  }
});
