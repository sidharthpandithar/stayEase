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

const paymentsLoading = document.getElementById("paymentsLoading");
const paymentsError = document.getElementById("paymentsError");
const paymentsErrorMessage = document.getElementById("paymentsErrorMessage");
const paymentsContent = document.getElementById("paymentsContent");

const totalPayments = document.getElementById("totalPayments");
const totalAmountPaid = document.getElementById("totalAmountPaid");
const latestPayment = document.getElementById("latestPayment");
const latestPaymentDate = document.getElementById("latestPaymentDate");

const paymentsTableBody = document.getElementById("paymentsTableBody");
const paymentModal = document.getElementById("paymentModal");
const paymentModalContent = document.getElementById("paymentModalContent");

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

// FORMAT PAYMENT METHOD
function formatPaymentMethod(method) {
  const methods = {
    cash: "Cash",
    upi: "UPI",
    bank_transfer: "Bank Transfer",
    other: "Other",
  };

  return methods[method] || "Other";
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

// RENDER PAYMENT HISTORY
function renderPayments(payments) {
  if (!payments.length) {
    paymentsTableBody.innerHTML = `
      <tr>
        <td colspan="6" class="px-5 py-8 text-center text-slate-500">
          No payment records found.
        </td>
      </tr>
    `;
    return;
  }

  paymentsTableBody.innerHTML = payments
    .map(
      (payment) => `
      <tr class="hover:bg-slate-50">
        <td class="whitespace-nowrap px-5 py-4 text-slate-600">
          ${formatDate(payment.paidAt)}
        </td>

        <td class="whitespace-nowrap px-5 py-4 font-medium text-slate-800">
          ${formatBillingMonth(payment.rent?.billingMonth)}
        </td>

        <td class="whitespace-nowrap px-5 py-4 font-semibold text-slate-800">
          ${formatCurrency(payment.amount)}
        </td>

        <td class="whitespace-nowrap px-5 py-4 text-slate-600">
          ${formatPaymentMethod(payment.paymentMethod)}
        </td>

        <td class="whitespace-nowrap px-5 py-4 text-slate-600">
          ${escapeHTML(payment.reference || "--")}
        </td>

        <td class="whitespace-nowrap px-5 py-4 text-right">
          <button
            type="button"
            class="viewPaymentBtn rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-indigo-600 transition hover:bg-indigo-50"
            data-id="${escapeHTML(payment._id)}">
            View
          </button>
        </td>
      </tr>
    `,
    )
    .join("");
}

// VIEW PAYMENT DETAILS
function openPaymentModal(payment) {
  paymentModalContent.innerHTML = `
    <div class="rounded-xl bg-slate-50 p-4">
      <p class="text-xs font-medium uppercase tracking-wide text-slate-500">
        Amount Paid
      </p>
      <p class="mt-1 text-2xl font-bold text-slate-900">
        ${formatCurrency(payment.amount)}
      </p>
    </div>

    <div class="space-y-3">
      <div class="flex justify-between gap-4">
        <span class="text-sm text-slate-500">Payment ID</span>
        <span class="break-all text-right text-sm font-medium text-slate-800">
          ${escapeHTML(payment._id)}
        </span>
      </div>

      <div class="flex justify-between gap-4">
        <span class="text-sm text-slate-500">Payment Date</span>
        <span class="text-right text-sm font-medium text-slate-800">
          ${formatDate(payment.paidAt)}
        </span>
      </div>

      <div class="flex justify-between gap-4">
        <span class="text-sm text-slate-500">Billing Month</span>
        <span class="text-right text-sm font-medium text-slate-800">
          ${formatBillingMonth(payment.rent?.billingMonth)}
        </span>
      </div>

      <div class="flex justify-between gap-4">
        <span class="text-sm text-slate-500">Payment Method</span>
        <span class="text-right text-sm font-medium text-slate-800">
          ${formatPaymentMethod(payment.paymentMethod)}
        </span>
      </div>

      <div class="flex justify-between gap-4">
        <span class="text-sm text-slate-500">Reference ID</span>
        <span class="break-all text-right text-sm font-medium text-slate-800">
          ${escapeHTML(payment.reference || "Not provided")}
        </span>
      </div>

      <div class="flex justify-between gap-4">
        <span class="text-sm text-slate-500">Payment Status</span>
        <span class="text-sm font-semibold text-green-600">Paid</span>
      </div>
    </div>
  `;

  paymentModal.classList.remove("hidden");
  paymentModal.classList.add("flex");

  if (window.lucide) {
    lucide.createIcons();
  }
}

function closePaymentModal() {
  paymentModal.classList.add("hidden");
  paymentModal.classList.remove("flex");
}

// LOAD PAYMENTS
async function loadPayments() {
  paymentsLoading.classList.remove("hidden");
  paymentsError.classList.add("hidden");
  paymentsContent.classList.add("hidden");

  try {
    const response = await apiRequest("/tenant/payments");
    await loadProfile();
    const payments = response.payments || [];
    window.tenantPayments = payments;

    // Calculate summary
    const totalAmount = payments.reduce(
      (sum, payment) => sum + Number(payment.amount || 0),
      0,
    );

    totalPayments.textContent = payments.length;
    totalAmountPaid.textContent = formatCurrency(totalAmount);

    // Latest payment
    if (payments.length > 0) {
      latestPayment.textContent = formatCurrency(payments[0].amount);
      latestPaymentDate.textContent = formatDate(payments[0].paidAt);
    } else {
      latestPayment.textContent = "--";
      latestPaymentDate.textContent = "No payments yet";
    }

    renderPayments(payments);

    paymentsContent.classList.remove("hidden");
  } catch (error) {
    console.error("Error loading payments:", error);

    paymentsErrorMessage.textContent =
      error.message || "Unable to load payment history.";

    paymentsError.classList.remove("hidden");
  } finally {
    paymentsLoading.classList.add("hidden");

    if (window.lucide) {
      lucide.createIcons();
    }
  }
}

// RETRY
document.getElementById("retryBtn").addEventListener("click", loadPayments);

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

// PAYMENT TABLE VIEW BUTTON
paymentsTableBody.addEventListener("click", (event) => {
  const button = event.target.closest(".viewPaymentBtn");

  if (!button) return;

  const paymentId = button.dataset.id;

  const payment = (window.tenantPayments || []).find(
    (item) => item._id === paymentId,
  );

  if (payment) {
    openPaymentModal(payment);
  }
});

// CLOSE MODAL
document
  .getElementById("closePaymentModal")
  .addEventListener("click", closePaymentModal);

document
  .getElementById("closePaymentModalBtn")
  .addEventListener("click", closePaymentModal);

// CLOSE WHEN CLICKING OUTSIDE
paymentModal.addEventListener("click", (event) => {
  if (event.target === paymentModal) {
    closePaymentModal();
  }
});

// CLOSE WITH ESCAPE KEY
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !paymentModal.classList.contains("hidden")) {
    closePaymentModal();
  }
});

// LOGOUT
document.getElementById("logoutBtn").addEventListener("click", () => {
  sessionStorage.removeItem("token");
  sessionStorage.removeItem("role");
  sessionStorage.removeItem("user");
  window.location.href = "../index.html";
});

// INITIALIZE
loadPayments();

if (window.lucide) {
  lucide.createIcons();
}
