import { apiRequest } from "./api.js";

// ==========================================
// AUTHENTICATION
// ==========================================

const token = sessionStorage.getItem("token");
const role = sessionStorage.getItem("role");

if (!token || role !== "admin") {
  window.location.href = "../index.html";
}

// ==========================================
// DOM ELEMENTS
// ==========================================

const paymentTableBody = document.getElementById("paymentTableBody");
const paymentCount = document.getElementById("paymentCount");

const searchInput = document.getElementById("searchInput");
const billingMonthFilter = document.getElementById("billingMonthFilter");
const paymentMethodFilter = document.getElementById("paymentMethodFilter");
const refreshPaymentsBtn = document.getElementById("refreshPaymentsBtn");

const totalCollected = document.getElementById("totalCollected");
const paymentsThisMonth = document.getElementById("paymentsThisMonth");
const totalTransactions = document.getElementById("totalTransactions");
const averagePayment = document.getElementById("averagePayment");

const viewPaymentModal = document.getElementById("viewPaymentModal");
const paymentDetailsContent = document.getElementById("paymentDetailsContent");
const viewPaymentContent = document.getElementById("viewPaymentContent");

// ==========================================
// STATE
// ==========================================

let allPayments = [];

// ==========================================
// HELPER FUNCTIONS
// ==========================================

function getCurrentMonth() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");

  return `${year}-${month}`;
}

function formatCurrency(amount) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount || 0);
}

function formatDate(date) {
  if (!date) return "—";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatDateTime(date) {
  if (!date) return "—";

  return new Date(date).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;",
    };

    return entities[char];
  });
}

function getPaymentMethodLabel(method) {
  const labels = {
    cash: "Cash",
    upi: "UPI",
    bank_transfer: "Bank Transfer",
    other: "Other",
  };

  return labels[method] || "—";
}

function getBillingMonthLabel(month) {
  if (!month) return "—";

  const [year, monthNumber] = month.split("-");
  const date = new Date(Number(year), Number(monthNumber) - 1, 1);

  return date.toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });
}

// ==========================================
// SUMMARY CARDS
// ==========================================

function renderPaymentSummary() {
  const now = new Date();

  const currentMonthPayments = allPayments.filter((payment) => {
    if (!payment.paidAt) return false;

    const paidDate = new Date(payment.paidAt);

    return (
      paidDate.getFullYear() === now.getFullYear() &&
      paidDate.getMonth() === now.getMonth()
    );
  });

  const totalAmount = allPayments.reduce(
    (sum, payment) => sum + Number(payment.amount || 0),
    0,
  );

  const currentMonthAmount = currentMonthPayments.reduce(
    (sum, payment) => sum + Number(payment.amount || 0),
    0,
  );

  const transactionCount = allPayments.length;

  const averageAmount =
    transactionCount > 0 ? totalAmount / transactionCount : 0;

  if (totalCollected) {
    totalCollected.textContent = formatCurrency(totalAmount);
  }

  if (paymentsThisMonth) {
    paymentsThisMonth.textContent = formatCurrency(currentMonthAmount);
  }

  if (totalTransactions) {
    totalTransactions.textContent = transactionCount.toLocaleString("en-IN");
  }

  if (averagePayment) {
    averagePayment.textContent = formatCurrency(averageAmount);
  }
}

// ==========================================
// FILTER AND RENDER PAYMENT HISTORY
// ==========================================

function updateSummary() {
  const totalCollected = allPayments.reduce(
    (total, payment) => total + (payment.amount || 0),
    0,
  );

  const now = new Date();

  const paymentsThisMonth = allPayments.filter((payment) => {
    const paidDate = new Date(payment.paidAt);

    return (
      paidDate.getMonth() === now.getMonth() &&
      paidDate.getFullYear() === now.getFullYear()
    );
  });

  const monthlyTotal = paymentsThisMonth.reduce(
    (total, payment) => total + (payment.amount || 0),
    0,
  );

  const totalTransactions = allPayments.length;

  const averagePayment =
    totalTransactions > 0 ? totalCollected / totalTransactions : 0;

  document.getElementById("totalCollected").textContent =
    formatCurrency(totalCollected);

  document.getElementById("paymentsThisMonth").textContent =
    formatCurrency(monthlyTotal);

  document.getElementById("totalTransactions").textContent = totalTransactions;

  document.getElementById("averagePayment").textContent =
    formatCurrency(averagePayment);
}

function renderPayments() {
  if (!paymentTableBody) {
    console.error("Payment table body not found. Check paymentTableBody ID.");
    return;
  }

  const searchTerm = searchInput?.value.trim().toLowerCase() || "";
  const selectedMethod = paymentMethodFilter?.value || "all";

  const filteredPayments = allPayments.filter((payment) => {
    const tenantName = payment.tenant?.name || "";
    const roomNumber = payment.rent?.room?.roomNumber || "";
    const reference = payment.reference || "";

    const matchesSearch =
      tenantName.toLowerCase().includes(searchTerm) ||
      roomNumber.toLowerCase().includes(searchTerm) ||
      reference.toLowerCase().includes(searchTerm);

    const matchesMethod =
      selectedMethod === "all" || payment.paymentMethod === selectedMethod;

    return matchesSearch && matchesMethod;
  });

  if (filteredPayments.length === 0) {
    paymentTableBody.innerHTML = `
      <tr>
        <td colspan="8" class="px-6 py-12 text-center text-gray-500">
          No payments found.
        </td>
      </tr>
    `;

    if (paymentCount) paymentCount.textContent = "0 payments";
    return;
  }

  paymentTableBody.innerHTML = filteredPayments
    .map((payment) => {
      const tenantName = payment.tenant?.name || "Unknown Tenant";
      const roomNumber = payment.rent?.room?.roomNumber || "—";
      const billingMonth = payment.rent?.billingMonth || "—";
      const method = getPaymentMethodLabel(payment.paymentMethod);
      const reference = payment.reference || "—";

      return `
      <tr class="transition hover:bg-gray-50">
        <td class="px-6 py-4">
          <div class="font-medium text-gray-900">
            ${escapeHTML(tenantName)}
          </div>
          <div class="mt-1 text-xs text-gray-500">
            ${escapeHTML(payment.tenant?.email || "")}
          </div>
        </td>

        <td class="px-6 py-4 text-gray-600">${escapeHTML(roomNumber)}</td>
        <td class="px-6 py-4 text-gray-600">${escapeHTML(billingMonth)}</td>
        <td class="px-6 py-4 font-semibold text-gray-900">${formatCurrency(payment.amount)}</td>
        <td class="px-6 py-4 text-gray-600">${escapeHTML(method)}</td>
        <td class="px-6 py-4 text-gray-600">${escapeHTML(reference)}</td>
        <td class="px-6 py-4 text-gray-600">${formatDate(payment.paidAt)}</td>

        <td class="px-6 py-4 text-center">
          <button
            class="view-payment-btn rounded-lg p-2 text-indigo-600 hover:bg-indigo-50"
            data-payment-id="${escapeHTML(payment._id)}"
            title="View Payment Details"
          >
            <i data-lucide="eye" class="h-4 w-4"></i>
          </button>
        </td>
      </tr>
    `;
    })
    .join("");

  if (paymentCount) {
    paymentCount.textContent = `${filteredPayments.length} payment${filteredPayments.length !== 1 ? "s" : ""}`;
  }

  if (window.lucide) lucide.createIcons();
}

// ==========================================
// LOAD PAYMENTS
// ==========================================

async function loadPayments() {
  try {
    const response = await apiRequest("/admin/payments");

    console.log("API response:", response);

    allPayments = response.payments || [];

    console.log("Payments loaded:", allPayments.length);
    console.log("Table element:", paymentTableBody);
    console.log("Payments available:", allPayments.length);
    renderPaymentSummary();
    renderPayments();
  } catch (error) {
    console.error("Error loading payments:", error);
  }
}

// ==========================================
// VIEW PAYMENT DETAILS
// ==========================================

function closeViewPaymentModal() {
  if (!viewPaymentModal) return;

  viewPaymentModal.classList.add("hidden");
  viewPaymentModal.classList.remove("flex");
}

function openPaymentDetails(payment) {
  if (!viewPaymentModal || !paymentDetailsContent) return;

  const rent = payment.rent || {};
  const tenant = payment.tenant || {};

  const roomNumber = rent.room?.roomNumber || "—";
  const additionalCharges = rent.additionalCharges || [];

  viewPaymentContent.innerHTML = `
    <div class="flex items-center justify-between">

      <div>
        <p class="text-xs text-gray-500">Billing Month</p>

        <p class="font-semibold text-gray-900">
          ${escapeHTML(getBillingMonthLabel(rent.billingMonth))}
        </p>
      </div>

      <span class="rounded-full bg-green-50 px-3 py-1 text-xs font-medium text-green-700">
        Paid
      </span>

    </div>

    <div class="grid grid-cols-2 gap-4 rounded-lg bg-gray-50 p-4">

      <div>
        <p class="text-xs text-gray-500">Tenant</p>

        <p class="mt-1 text-sm font-semibold text-gray-900">
          ${escapeHTML(tenant.name || "—")}
        </p>

        <p class="text-xs text-gray-500">
          ${escapeHTML(tenant.email || "")}
        </p>

        <p class="text-xs text-gray-500">
          ${escapeHTML(tenant.phone || "")}
        </p>
      </div>

      <div>
        <p class="text-xs text-gray-500">Room</p>

        <p class="mt-1 text-sm font-semibold text-gray-900">
          ${escapeHTML(roomNumber)}
        </p>
      </div>

    </div>

    <div class="space-y-3">

      <div class="flex justify-between text-sm">
        <span class="text-gray-600">Base Rent</span>

        <span class="font-medium">
          ${formatCurrency(rent.baseRent)}
        </span>
      </div>

      ${additionalCharges
        .map(
          (charge) => `
            <div class="flex justify-between text-sm">

              <span class="text-gray-600">
                ${escapeHTML(charge.name)}
              </span>

              <span class="font-medium">
                ${formatCurrency(charge.amount)}
              </span>

            </div>
          `,
        )
        .join("")}

      <div class="flex justify-between border-t border-gray-200 pt-3">

        <span class="font-semibold text-gray-900">
          Total Paid
        </span>

        <span class="text-lg font-bold text-indigo-600">
          ${formatCurrency(payment.amount)}
        </span>

      </div>

    </div>

    <div class="grid grid-cols-2 gap-4 border-t border-gray-100 pt-4">

      <div>
        <p class="text-xs text-gray-500">Payment Method</p>

        <p class="mt-1 text-sm font-medium text-gray-900">
          ${escapeHTML(getPaymentMethodLabel(payment.paymentMethod))}
        </p>
      </div>

      <div>
        <p class="text-xs text-gray-500">Reference</p>

        <p class="mt-1 break-all text-sm font-medium text-gray-900">
          ${escapeHTML(payment.reference || "—")}
        </p>
      </div>

      <div class="col-span-2">
        <p class="text-xs text-gray-500">Paid On</p>

        <p class="mt-1 text-sm font-medium text-gray-900">
          ${formatDateTime(payment.paidAt)}
        </p>
      </div>

    </div>
  `;

  console.log("Modal before opening:", viewPaymentModal.className);

  viewPaymentModal.classList.remove("hidden");
  viewPaymentModal.classList.add("flex");

  console.log("Modal after opening:", viewPaymentModal.className);
  console.log("Modal dimensions:", viewPaymentModal.getBoundingClientRect());
}

function closePaymentDetails() {
  viewPaymentModal.classList.add("hidden");
  viewPaymentModal.classList.remove("flex");
}

document
  .getElementById("closePaymentModal")
  ?.addEventListener("click", closePaymentDetails);

document
  .getElementById("closePaymentModalFooter")
  ?.addEventListener("click", closePaymentDetails);

viewPaymentModal?.addEventListener("click", (event) => {
  if (event.target === viewPaymentModal) {
    closePaymentDetails();
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && viewPaymentModal) {
    closePaymentDetails();
  }
});

// ==========================================
// EVENT LISTENERS
// ==========================================

// Search
searchInput?.addEventListener("input", renderPayments);

// Billing month filter
billingMonthFilter?.addEventListener("change", renderPayments);

// Payment method filter
paymentMethodFilter?.addEventListener("change", renderPayments);

// Refresh
refreshPaymentsBtn?.addEventListener("click", loadPayments);

// View payment details
paymentTableBody?.addEventListener("click", (event) => {
  const button = event.target.closest(".view-payment-btn");

  if (!button) return;

  const payment = allPayments.find(
    (item) => item._id === button.dataset.paymentId,
  );

  if (payment) {
    openPaymentDetails(payment);
  }
});

// ==========================================
// PAYMENT DETAILS MODAL CONTROLS
// ==========================================

document
  .getElementById("closeViewPaymentModal")
  ?.addEventListener("click", closeViewPaymentModal);

document
  .getElementById("closeViewPaymentBtn")
  ?.addEventListener("click", closeViewPaymentModal);

viewPaymentModal?.addEventListener("click", (event) => {
  if (event.target === viewPaymentModal) {
    closeViewPaymentModal();
  }
});

// ==========================================
// SIDEBAR
// ==========================================

const sidebar = document.getElementById("sidebar");
const sidebarOverlay = document.getElementById("sidebarOverlay");
const menuToggle = document.getElementById("menuToggle");

function closeSidebar() {
  sidebar?.classList.add("-translate-x-full");
  sidebarOverlay?.classList.add("hidden");
}

menuToggle?.addEventListener("click", () => {
  sidebar?.classList.toggle("-translate-x-full");
  sidebarOverlay?.classList.toggle("hidden");
});

sidebarOverlay?.addEventListener("click", closeSidebar);

// ==========================================
// LOGOUT
// ==========================================

document.getElementById("logoutBtn")?.addEventListener("click", () => {
  sessionStorage.clear();
  window.location.href = "../index.html";
});

// ==========================================
// INITIALIZE
// ==========================================

loadPayments();

if (window.lucide) {
  lucide.createIcons();
}
