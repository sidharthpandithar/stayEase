import { apiRequest } from "../js/api.js";

// ==========================================
// AUTHENTICATION
// ==========================================

const token = sessionStorage.getItem("token");
const role = sessionStorage.getItem("role");

if (!token || role !== "tenant") {
  window.location.href = "../index.html";
}

// ==========================================
// DOM ELEMENTS
// ==========================================

const welcomeName = document.getElementById("welcomeName");
const headerTenantName = document.getElementById("headerTenantName");
const tenantInitial = document.getElementById("tenantInitial");

const monthlyRentElement = document.getElementById("monthlyRent");
const currentBillElement = document.getElementById("currentBill");
const currentBillMonthElement = document.getElementById("currentBillMonth");
const pendingAmountElement = document.getElementById("pendingAmount");
const roomNumberElement = document.getElementById("roomNumber");

const roomDetailNumber = document.getElementById("roomDetailNumber");
const roomDetailRent = document.getElementById("roomDetailRent");
const roomStatusElement = document.getElementById("roomStatus");

const currentBillDetails = document.getElementById("currentBillDetails");
const recentPaymentsBody = document.getElementById("recentPaymentsBody");

// ==========================================
// UTILITY FUNCTIONS
// ==========================================

function formatCurrency(amount) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount || 0);
}

function formatMonth(month) {
  if (!month) return "--";

  const [year, monthNumber] = month.split("-");
  return new Date(Number(year), Number(monthNumber) - 1).toLocaleDateString(
    "en-IN",
    {
      month: "long",
      year: "numeric",
    },
  );
}

function formatDate(date) {
  if (!date) return "--";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function escapeHTML(value) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    (char) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[char],
  );
}

// ==========================================
// LOAD TENANT PROFILE
// ==========================================

async function loadProfile() {
  const response = await apiRequest("/tenant/me");

  const tenant = response.tenant;

  if (!tenant) {
    throw new Error("Tenant profile not found.");
  }

  const name = tenant.name || "Tenant";

  welcomeName.textContent = name;
  headerTenantName.textContent = name;
  tenantInitial.textContent = name.charAt(0).toUpperCase();

  return tenant;
}

// ==========================================
// LOAD ROOM DETAILS
// ==========================================

async function loadRoom() {
  const response = await apiRequest("/tenant/room");
  const room = response.room;

  if (!room) {
    throw new Error("Room information not found.");
  }

  monthlyRentElement.textContent = formatCurrency(room.monthlyRent);
  roomNumberElement.textContent = room.roomNumber || "--";

  roomDetailNumber.textContent = room.roomNumber || "--";
  roomDetailRent.textContent = formatCurrency(room.monthlyRent);
  roomStatusElement.textContent = room.status || "--";

  return room;
}

// ==========================================
// LOAD RENT BILLS
// ==========================================

async function loadRentBills() {
  const response = await apiRequest("/tenant/rent");

  const rentBills = response.rentBills || [];

  // Calculate pending amount
  const pendingAmount = rentBills
    .filter((rent) => rent.status === "unpaid")
    .reduce((total, rent) => total + rent.totalAmount, 0);

  pendingAmountElement.textContent = formatCurrency(pendingAmount);

  // Find latest billing month
  const sortedBills = [...rentBills].sort((a, b) =>
    b.billingMonth.localeCompare(a.billingMonth),
  );

  const currentBill = sortedBills[0];

  if (!currentBill) {
    currentBillElement.textContent = formatCurrency(0);
    currentBillMonthElement.textContent = "No rent bill generated";

    currentBillDetails.innerHTML = `
      <p class="text-sm text-slate-500">
        No rent bills available yet.
      </p>
    `;

    return rentBills;
  }

  currentBillElement.textContent = formatCurrency(currentBill.totalAmount);
  currentBillMonthElement.textContent = formatMonth(currentBill.billingMonth);

  const status = currentBill.displayStatus || currentBill.status;

  let statusClass = "bg-amber-100 text-amber-700";

  if (status === "paid") {
    statusClass = "bg-emerald-100 text-emerald-700";
  } else if (status === "overdue") {
    statusClass = "bg-red-100 text-red-700";
  }

  const additionalCharges = (currentBill.additionalCharges || [])
    .map(
      (charge) => `
      <div class="flex justify-between text-sm">
        <span class="text-slate-500">${escapeHTML(charge.name)}</span>
        <span>${formatCurrency(charge.amount)}</span>
      </div>
    `,
    )
    .join("");

  currentBillDetails.innerHTML = `
    <div class="space-y-4">
      <div class="flex justify-between">
        <span class="text-sm text-slate-500">Billing Month</span>
        <span class="text-sm font-medium">
          ${escapeHTML(formatMonth(currentBill.billingMonth))}
        </span>
      </div>

      <div class="flex justify-between">
        <span class="text-sm text-slate-500">Base Rent</span>
        <span class="text-sm font-medium">
          ${formatCurrency(currentBill.baseRent)}
        </span>
      </div>

      ${additionalCharges}

      <div class="flex justify-between border-t border-slate-200 pt-3">
        <span class="text-sm font-semibold">Total Amount</span>
        <span class="text-sm font-bold">
          ${formatCurrency(currentBill.totalAmount)}
        </span>
      </div>

      <div class="flex justify-between">
        <span class="text-sm text-slate-500">Due Date</span>
        <span class="text-sm font-medium">
          ${formatDate(currentBill.dueDate)}
        </span>
      </div>

      <div class="flex justify-between items-center">
        <span class="text-sm text-slate-500">Payment Status</span>
        <span class="rounded-full px-3 py-1 text-xs font-medium ${statusClass}">
          ${escapeHTML(status.toUpperCase())}
        </span>
      </div>
    </div>
  `;

  return rentBills;
}

// ==========================================
// LOAD PAYMENT HISTORY
// ==========================================

async function loadRecentPayments() {
  const response = await apiRequest("/tenant/payments");

  const payments = response.payments || [];

  if (payments.length === 0) {
    recentPaymentsBody.innerHTML = `
      <tr>
        <td colspan="4" class="px-6 py-6 text-center text-slate-500">
          No payment history available.
        </td>
      </tr>
    `;

    return;
  }

  recentPaymentsBody.innerHTML = payments
    .slice(0, 3)
    .map(
      (payment) => `
      <tr class="border-t border-slate-100 hover:bg-slate-50">
        <td class="px-6 py-4 font-medium">
          ${escapeHTML(formatMonth(payment.rent?.billingMonth))}
        </td>

        <td class="px-6 py-4">
          ${formatCurrency(payment.amount)}
        </td>

        <td class="px-6 py-4 capitalize">
          ${escapeHTML(payment.paymentMethod.replace("_", " "))}
        </td>

        <td class="px-6 py-4">
          ${formatDate(payment.paidAt)}
        </td>
      </tr>
    `,
    )
    .join("");
}

// ==========================================
// MOBILE SIDEBAR
// ==========================================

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

menuBtn?.addEventListener("click", openSidebar);
sidebarOverlay?.addEventListener("click", closeSidebar);

// ==========================================
// LOGOUT
// ==========================================

document.getElementById("logoutBtn")?.addEventListener("click", () => {
  sessionStorage.removeItem("token");
  sessionStorage.removeItem("role");
  sessionStorage.removeItem("user");

  window.location.href = "../index.html";
});

// ==========================================
// INITIALIZE DASHBOARD
// ==========================================

async function initializeDashboard() {
  try {
    await loadProfile();

    const results = await Promise.allSettled([
      loadRoom(),
      loadRentBills(),
      loadRecentPayments(),
    ]);

    results.forEach((result, index) => {
      if (result.status === "rejected") {
        console.error(`Dashboard section ${index + 1} failed:`, result.reason);
      }
    });

    if (window.lucide) {
      lucide.createIcons();
    }
  } catch (error) {
    console.error("Dashboard initialization error:", error);
    alert(error.message || "Unable to load your dashboard.");
  }
}

initializeDashboard();
