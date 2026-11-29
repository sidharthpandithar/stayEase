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

const rentLoading = document.getElementById("rentLoading");
const rentError = document.getElementById("rentError");
const rentErrorMessage = document.getElementById("rentErrorMessage");
const rentContent = document.getElementById("rentContent");

const totalBills = document.getElementById("totalBills");
const paidBills = document.getElementById("paidBills");
const pendingBills = document.getElementById("pendingBills");

const currentBill = document.getElementById("currentBill");
const rentTableBody = document.getElementById("rentTableBody");

// FORMAT CURRENCY
function formatCurrency(amount) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount || 0);
}

// LOAD PROFILE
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

// FORMAT DATE
function formatDate(date) {
  if (!date) return "--";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

// FORMAT BILLING MONTH
function formatBillingMonth(month) {
  if (!month) return "--";

  const [year, monthNumber] = month.split("-");
  const date = new Date(Number(year), Number(monthNumber) - 1);

  return date.toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });
}

// STATUS BADGE
function getStatusBadge(status) {
  const styles = {
    paid: "bg-emerald-100 text-emerald-700",
    pending: "bg-amber-100 text-amber-700",
    overdue: "bg-red-100 text-red-700",
  };

  const labels = {
    paid: "Paid",
    pending: "Pending",
    overdue: "Overdue",
  };

  const normalizedStatus = String(status || "").toLowerCase();

  return `
    <span class="inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
      styles[normalizedStatus] || "bg-slate-100 text-slate-600"
    }">
      ${labels[normalizedStatus] || "Unknown"}
    </span>
  `;
}

// CURRENT BILL
function renderCurrentBill(bill) {
  if (!bill) {
    currentBill.innerHTML = `
      <div class="py-6 text-center">
        <i data-lucide="receipt" class="mx-auto h-10 w-10 text-slate-300"></i>
        <p class="mt-3 font-medium text-slate-700">No rent bill available</p>
        <p class="mt-1 text-sm text-slate-500">Your latest rent bill will appear here.</p>
      </div>
    `;
    return;
  }

  const charges = Array.isArray(bill.additionalCharges)
    ? bill.additionalCharges
    : [];

  currentBill.innerHTML = `
    <div class="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
      <div>
        <p class="text-sm text-slate-500">Billing Period</p>
        <h3 class="mt-1 text-xl font-bold text-slate-800">
          ${formatBillingMonth(bill.billingMonth)}
        </h3>
        <p class="mt-1 text-sm text-slate-500">
          Room ${bill.room?.roomNumber || "--"}
        </p>
      </div>

      <div class="sm:text-right">
        ${getStatusBadge(bill.displayStatus || bill.status)}
        <p class="mt-3 text-2xl font-bold text-slate-800">
          ${formatCurrency(bill.totalAmount)}
        </p>
        <p class="mt-1 text-xs text-slate-500">Total amount</p>
      </div>
    </div>

    <div class="my-5 border-t border-slate-100"></div>

    <div class="space-y-3 text-sm">
      <div class="flex justify-between gap-4">
        <span class="text-slate-500">Base Rent</span>
        <span class="font-medium text-slate-800">${formatCurrency(bill.baseRent)}</span>
      </div>

      ${charges
        .map(
          (charge) => `
        <div class="flex justify-between gap-4">
          <span class="text-slate-500">${escapeHTML(charge.name)}</span>
          <span class="font-medium text-slate-800">${formatCurrency(charge.amount)}</span>
        </div>
      `,
        )
        .join("")}

      <div class="flex justify-between gap-4 border-t border-slate-100 pt-3">
        <span class="font-semibold text-slate-700">Total Amount</span>
        <span class="font-bold text-slate-900">${formatCurrency(bill.totalAmount)}</span>
      </div>

      <div class="flex justify-between gap-4">
        <span class="text-slate-500">Due Date</span>
        <span class="font-medium text-slate-800">${formatDate(bill.dueDate)}</span>
      </div>
    </div>
  `;
}

// ESCAPE HTML
function escapeHTML(value) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[character],
  );
}

// RENT HISTORY
function renderRentHistory(bills) {
  if (!bills.length) {
    rentTableBody.innerHTML = `
      <tr>
        <td colspan="6" class="px-5 py-8 text-center text-slate-500">
          No rent records found.
        </td>
      </tr>
    `;
    return;
  }

  rentTableBody.innerHTML = bills
    .map(
      (bill) => `
    <tr class="hover:bg-slate-50">
      <td class="whitespace-nowrap px-5 py-4 font-medium text-slate-800">
        ${formatBillingMonth(bill.billingMonth)}
      </td>

      <td class="whitespace-nowrap px-5 py-4 text-slate-600">
        ${escapeHTML(bill.room?.roomNumber || "--")}
      </td>

      <td class="whitespace-nowrap px-5 py-4 font-medium text-slate-800">
        ${formatCurrency(bill.totalAmount)}
      </td>

      <td class="whitespace-nowrap px-5 py-4 text-slate-600">
        ${formatDate(bill.dueDate)}
      </td>

      <td class="whitespace-nowrap px-5 py-4">
        ${getStatusBadge(bill.displayStatus || bill.status)}
      </td>

      <td class="whitespace-nowrap px-5 py-4 text-right">
        <button
          type="button"
          class="viewBillBtn rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-indigo-600 transition hover:bg-indigo-50"
          data-id="${escapeHTML(bill._id)}">
          View
        </button>
      </td>
    </tr>
  `,
    )
    .join("");
}

// LOAD RENT DATA
async function loadRent() {
  rentLoading.classList.remove("hidden");
  rentError.classList.add("hidden");
  rentContent.classList.add("hidden");

  try {
    const response = await apiRequest("/tenant/rent");
    await loadProfile();

    const bills = response.rentBills || [];
    window.rentBills = bills;

    const paid = bills.filter((bill) => bill.status === "paid").length;
    const pending = bills.length - paid;

    totalBills.textContent = bills.length;
    paidBills.textContent = paid;
    pendingBills.textContent = pending;

    // Newest bill first
    const sortedBills = [...bills].sort((a, b) =>
      String(b.billingMonth).localeCompare(String(a.billingMonth)),
    );

    renderCurrentBill(sortedBills[0]);
    renderRentHistory(sortedBills);

    rentContent.classList.remove("hidden");
  } catch (error) {
    console.error("Error loading rent:", error);
    rentErrorMessage.textContent =
      error.message || "Unable to load rent details.";
    rentError.classList.remove("hidden");
  } finally {
    rentLoading.classList.add("hidden");

    if (window.lucide) {
      lucide.createIcons();
    }
  }
}

// VIEW BILL DETAILS
// VIEW BILL DETAILS
function openBillModal(bill) {
  const charges = Array.isArray(bill.additionalCharges)
    ? bill.additionalCharges
    : [];

  billModalContent.innerHTML = `
    <div class="flex justify-between gap-4">
      <span class="text-sm text-slate-500">Billing Month</span>
      <span class="text-sm font-semibold text-slate-800">
        ${formatBillingMonth(bill.billingMonth)}
      </span>
    </div>

    <div class="flex justify-between gap-4">
      <span class="text-sm text-slate-500">Room</span>
      <span class="text-sm font-semibold text-slate-800">
        ${escapeHTML(bill.room?.roomNumber || "--")}
      </span>
    </div>

    <div class="flex justify-between gap-4">
      <span class="text-sm text-slate-500">Due Date</span>
      <span class="text-sm font-semibold text-slate-800">
        ${formatDate(bill.dueDate)}
      </span>
    </div>

    <div class="border-t border-slate-100 pt-4">
      <p class="mb-3 text-sm font-semibold text-slate-700">Bill Breakdown</p>

      <div class="space-y-3">
        <div class="flex justify-between text-sm">
          <span class="text-slate-500">Base Rent</span>
          <span class="font-medium">${formatCurrency(bill.baseRent)}</span>
        </div>

        ${charges
          .map(
            (charge) => `
          <div class="flex justify-between text-sm">
            <span class="text-slate-500">${escapeHTML(charge.name)}</span>
            <span class="font-medium">${formatCurrency(charge.amount)}</span>
          </div>
        `,
          )
          .join("")}

        <div class="flex justify-between border-t border-slate-100 pt-3">
          <span class="font-bold text-slate-800">Total Amount</span>
          <span class="text-lg font-bold text-indigo-600">
            ${formatCurrency(bill.totalAmount)}
          </span>
        </div>
      </div>
    </div>

    <div class="flex items-center justify-between rounded-lg bg-slate-50 p-4">
      <span class="text-sm font-medium text-slate-600">Payment Status</span>
      ${getStatusBadge(bill.displayStatus || bill.status)}
    </div>
  `;

  billModal.classList.remove("hidden");
  billModal.classList.add("flex");

  if (window.lucide) lucide.createIcons();
}

function closeBillModal() {
  billModal.classList.add("hidden");
  billModal.classList.remove("flex");
}

rentTableBody.addEventListener("click", (event) => {
  const button = event.target.closest(".viewBillBtn");
  if (!button) return;

  const bill = window.rentBills?.find(
    (item) => String(item._id) === button.dataset.id,
  );

  if (!bill) {
    console.error("Selected rent bill not found:", button.dataset.id);
    return;
  }

  openBillModal(bill);
});

document
  .getElementById("closeBillModal")
  .addEventListener("click", closeBillModal);
document
  .getElementById("closeBillModalBtn")
  .addEventListener("click", closeBillModal);

billModal.addEventListener("click", (event) => {
  if (event.target === billModal) closeBillModal();
});

// RETRY
document.getElementById("retryBtn").addEventListener("click", loadRent);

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
loadRent();
if (window.lucide) lucide.createIcons();
