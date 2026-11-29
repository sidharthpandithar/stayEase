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

const roomLoading = document.getElementById("roomLoading");
const roomError = document.getElementById("roomError");
const roomErrorMessage = document.getElementById("roomErrorMessage");
const roomContent = document.getElementById("roomContent");

const roomNumber = document.getElementById("roomNumber");
const monthlyRent = document.getElementById("monthlyRent");
const roomStatus = document.getElementById("roomStatus");

const detailRoomNumber = document.getElementById("detailRoomNumber");
const detailMonthlyRent = document.getElementById("detailMonthlyRent");
const detailRoomStatus = document.getElementById("detailRoomStatus");

// HELPERS
function formatCurrency(amount) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount || 0);
}

async function loadProfile() {
  const response = await apiRequest("/tenant/me");

  const tenant = response.tenant;

  if (!tenant) {
    throw new Error("Tenant profile not found.");
  }

  const name = tenant.name || "Tenant";

  headerTenantName.textContent = name;
  tenantInitial.textContent = name.charAt(0).toUpperCase();

  return tenant;
}

// LOAD ROOM DETAILS
async function loadRoom() {
  roomLoading.classList.remove("hidden");
  roomError.classList.add("hidden");
  roomContent.classList.add("hidden");

  try {
    const response = await apiRequest("/tenant/room");
    const room = response.room;
    await loadProfile();

    if (!room) {
      throw new Error("Room information not found.");
    }

    // Main room details
    monthlyRent.textContent = formatCurrency(room.monthlyRent);
    roomStatus.textContent = room.status || "--";

    // Additional room information
    detailRoomNumber.textContent = room.roomNumber || "--";
    detailMonthlyRent.textContent = formatCurrency(room.monthlyRent);
    detailRoomStatus.textContent = room.status || "--";

    roomContent.classList.remove("hidden");
  } catch (error) {
    console.error("Error loading room details:", error);

    roomErrorMessage.textContent =
      error.message || "Unable to load your room details.";

    roomError.classList.remove("hidden");
  } finally {
    roomLoading.classList.add("hidden");

    if (window.lucide) {
      lucide.createIcons();
    }
  }
}

// RETRY BUTTON
document.getElementById("retryBtn").addEventListener("click", loadRoom);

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
loadRoom();

if (window.lucide) {
  lucide.createIcons();
}
