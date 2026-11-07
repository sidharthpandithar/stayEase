import { apiRequest } from "./api.js";

// Authentication Check
const token = sessionStorage.getItem("token");
const role = sessionStorage.getItem("role");

if (!token || role !== "admin") {
  window.location.href = "../index.html";
}

// Admin Details
const admin = JSON.parse(sessionStorage.getItem("user") || "{}");

const adminName = admin.name || admin.fullName || "Admin";

document.getElementById("adminName").textContent = adminName;
document.getElementById("welcomeName").textContent = adminName;

// Lucide Icons
lucide.createIcons();

// Mobile Sidebar
const sidebar = document.getElementById("sidebar");
const menuBtn = document.getElementById("menuBtn");
const sidebarOverlay = document.getElementById("sidebarOverlay");

menuBtn.addEventListener("click", () => {
  sidebar.classList.remove("-translate-x-full");
  sidebarOverlay.classList.remove("hidden");
});

sidebarOverlay.addEventListener("click", () => {
  sidebar.classList.add("-translate-x-full");
  sidebarOverlay.classList.add("hidden");
});

// Logout
document.getElementById("logoutBtn").addEventListener("click", () => {
  sessionStorage.clear();
  window.location.href = "../index.html";
});

// Get current billing month
function getCurrentBillingMonth() {
  const date = new Date();

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");

  return `${year}-${month}`;
}

// Format currency
function formatCurrency(amount) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount || 0);
}

// Chart instances
let occupancyChart;
let rentChart;

// Load Dashboard Data
async function loadDashboard() {
  try {
    const billingMonth = getCurrentBillingMonth();

    const [roomData, tenantData, rentData] = await Promise.all([
      apiRequest("/admin/rooms/occupancy-summary"),

      apiRequest("/admin/tenants"),

      apiRequest(`/admin/rent/summary?billingMonth=${billingMonth}`),
    ]);

    // Room Statistics
    const roomSummary = roomData.summary;

    document.getElementById("totalRooms").textContent = roomSummary.totalRooms;

    document.getElementById("occupiedRooms").textContent =
      roomSummary.occupiedRooms;

    document.getElementById("vacantRooms").textContent =
      roomSummary.availableRooms;

    // Tenant Statistics
    const tenants = tenantData.data.tenants;

    document.getElementById("totalTenants").textContent = tenants.filter(
      (tenant) => tenant.status === "active",
    ).length;

    // Rent Statistics
    const rentSummary = rentData.summary;

    // Charts
    renderOccupancyChart(roomSummary);
    renderRentChart(rentSummary);
  } catch (error) {
    console.error("Dashboard Error:", error);
  }
}

// Occupancy Chart
function renderOccupancyChart(summary) {
  const ctx = document.getElementById("occupancyChart");

  if (occupancyChart) {
    occupancyChart.destroy();
  }

  occupancyChart = new Chart(ctx, {
    type: "doughnut",

    data: {
      labels: ["Occupied", "Available", "Maintenance"],

      datasets: [
        {
          data: [
            summary.occupiedRooms,
            summary.availableRooms,
            summary.maintenanceRooms,
          ],

          backgroundColor: ["#4F46E5", "#10B981", "#F59E0B"],

          borderWidth: 0,
        },
      ],
    },

    options: {
      responsive: true,
      maintainAspectRatio: false,

      plugins: {
        legend: {
          position: "bottom",
        },
      },
    },
  });
}

// Rent Chart
function renderRentChart(summary) {
  const ctx = document.getElementById("rentChart");

  if (rentChart) {
    rentChart.destroy();
  }

  rentChart = new Chart(ctx, {
    type: "bar",

    data: {
      labels: ["Expected", "Collected", "Pending"],

      datasets: [
        {
          label: "Rent Amount",

          data: [
            summary.expectedRent,
            summary.totalCollected,
            summary.pendingRent,
          ],

          backgroundColor: ["#6366F1", "#10B981", "#F59E0B"],

          borderRadius: 6,
        },
      ],
    },

    options: {
      responsive: true,
      maintainAspectRatio: false,

      plugins: {
        legend: {
          display: false,
        },

        tooltip: {
          callbacks: {
            label: (context) => formatCurrency(context.raw),
          },
        },
      },

      scales: {
        y: {
          beginAtZero: true,

          ticks: {
            callback: (value) => formatCurrency(value),
          },
        },
      },
    },
  });
}

// Initialize Dashboard
loadDashboard();
