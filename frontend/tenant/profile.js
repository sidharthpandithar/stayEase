import { apiRequest } from "../js/api.js";

// AUTH CHECK
const token = sessionStorage.getItem("token");
const role = sessionStorage.getItem("role");

if (!token || role !== "tenant") {
  window.location.href = "../index.html";
}

// DOM ELEMENTS
const headerTenantName = document.getElementById("headerTenantName");
const tenantInitial = document.getElementById("tenantInitial");

const profileLoading = document.getElementById("profileLoading");
const profileError = document.getElementById("profileError");
const profileErrorMessage = document.getElementById("profileErrorMessage");
const profileContent = document.getElementById("profileContent");

const profileInitials = document.getElementById("profileInitials");
const profileName = document.getElementById("profileName");
const profileEmail = document.getElementById("profileEmail");
const profileStatus = document.getElementById("profileStatus");

const detailName = document.getElementById("detailName");
const detailEmail = document.getElementById("detailEmail");
const detailPhone = document.getElementById("detailPhone");
const detailJoinedAt = document.getElementById("detailJoinedAt");

const detailRoomNumber = document.getElementById("detailRoomNumber");
const detailMonthlyRent = document.getElementById("detailMonthlyRent");

// FORMAT CURRENCY
function formatCurrency(amount) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount || 0);
}

// FORMAT DATE
function formatDate(date) {
  if (!date) return "--";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

// GET INITIALS
function getInitials(name) {
  if (!name) return "--";

  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

// LOAD PROFILE
async function loadProfile() {
  profileLoading.classList.remove("hidden");
  profileError.classList.add("hidden");
  profileContent.classList.add("hidden");

  try {
    const response = await apiRequest("/tenant/me");
    const tenant = response.tenant;

    if (!tenant) {
      throw new Error("Tenant profile information was not found.");
    }

    // PROFILE HEADER
    profileInitials.textContent = getInitials(tenant.name);
    headerTenantName.textContent = tenant.name || "--";
    tenantInitial.textContent = tenant.name.charAt(0).toUpperCase();
    profileName.textContent = tenant.name || "--";
    profileEmail.textContent = tenant.email || "--";

    // PERSONAL INFORMATION
    detailName.textContent = tenant.name || "--";
    detailEmail.textContent = tenant.email || "--";
    detailPhone.textContent = tenant.phone || "--";
    detailJoinedAt.textContent = formatDate(tenant.joinedAt);

    // ACCOUNT STATUS
    const isActive = tenant.status === "active";

    profileStatus.textContent = isActive ? "Active" : "Inactive";

    profileStatus.className = isActive
      ? "inline-flex w-fit items-center rounded-full bg-green-100 px-3 py-1.5 text-xs font-semibold text-green-700"
      : "inline-flex w-fit items-center rounded-full bg-red-100 px-3 py-1.5 text-xs font-semibold text-red-700";

    // ROOM INFORMATION
    if (tenant.room) {
      detailRoomNumber.textContent = tenant.room.roomNumber || "--";
      detailMonthlyRent.textContent = formatCurrency(tenant.room.monthlyRent);
    } else {
      detailRoomNumber.textContent = "Not Assigned";
      detailMonthlyRent.textContent = "--";
    }

    profileContent.classList.remove("hidden");
  } catch (error) {
    console.error("Error loading profile:", error);

    profileErrorMessage.textContent =
      error.message || "Unable to load your profile.";

    profileError.classList.remove("hidden");
  } finally {
    profileLoading.classList.add("hidden");

    if (window.lucide) {
      lucide.createIcons();
    }
  }
}

// RETRY
document.getElementById("retryBtn").addEventListener("click", loadProfile);

// MOBILE SIDEBAR
const sidebar = document.getElementById("sidebar");
const sidebarOverlay = document.getElementById("sidebarOverlay");
const menuBtn = document.getElementById("menuBtn");

function openSidebar() {
  sidebar.classList.remove("-translate-x-full");
  sidebarOverlay.classList.remove("hidden");
}

function closeSidebar() {
  sidebar.classList.add("-translate-x-full");
  sidebarOverlay.classList.add("hidden");
}

menuBtn.addEventListener("click", openSidebar);
sidebarOverlay.addEventListener("click", closeSidebar);

// LOGOUT
document.getElementById("logoutBtn").addEventListener("click", () => {
  sessionStorage.removeItem("token");
  sessionStorage.removeItem("role");
  sessionStorage.removeItem("user");

  window.location.href = "../index.html";
});

// INITIALIZE
loadProfile();

if (window.lucide) {
  lucide.createIcons();
}
