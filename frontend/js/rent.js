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

const billingMonth = document.getElementById("billingMonth");

const expectedRent = document.getElementById("expectedRent");
const totalCollected = document.getElementById("totalCollected");
const pendingRent = document.getElementById("pendingRent");
const overdueRent = document.getElementById("overdueRent");

const collectionRate = document.getElementById("collectionRate");
const collectionProgress = document.getElementById("collectionProgress");

const rentTableBody = document.getElementById("rentTableBody");
const rentCount = document.getElementById("rentCount");

const searchInput = document.getElementById("searchInput");
const statusFilter = document.getElementById("statusFilter");

const refreshRentBtn = document.getElementById("refreshRentBtn");

// ==========================================
// STATE
// ==========================================

let allRents = [];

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
  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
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

// ==========================================
// GET RENT STATUS
// ==========================================

function getRentStatus(rent) {
  if (rent.status === "paid") {
    return "paid";
  }

  if (new Date(rent.dueDate) < new Date()) {
    return "overdue";
  }

  return "pending";
}

// ==========================================
// LOAD MONTHLY SUMMARY
// ==========================================

async function loadRentSummary() {
  const month = billingMonth.value;

  const response = await apiRequest(
    `/admin/rent/summary?billingMonth=${month}`,
  );

  const summary = response.summary;

  expectedRent.textContent = formatCurrency(summary.expectedRent);

  totalCollected.textContent = formatCurrency(summary.totalCollected);

  pendingRent.textContent = formatCurrency(summary.pendingRent);

  overdueRent.textContent = formatCurrency(summary.overdueRent);

  const rate = summary.collectionRate || 0;

  collectionRate.textContent = `${rate}%`;

  collectionProgress.style.width = `${Math.min(rate, 100)}%`;
}

// ==========================================
// LOAD RENT BILLS
// ==========================================

async function loadRentBills() {
  const response = await apiRequest("/admin/rent");

  allRents = response.data.rents || [];

  renderRentBills();
}

// ==========================================
// RENDER RENT BILLS
// ==========================================

function renderRentBills() {
  const selectedMonth = billingMonth.value;
  const searchTerm = searchInput.value.trim().toLowerCase();
  const selectedStatus = statusFilter.value;

  const filteredRents = allRents.filter((rent) => {
    const tenantName = rent.tenant?.name || "";
    const roomNumber = rent.room?.roomNumber || "";

    const status = getRentStatus(rent);

    const matchesMonth = rent.billingMonth === selectedMonth;

    const matchesSearch =
      tenantName.toLowerCase().includes(searchTerm) ||
      roomNumber.toLowerCase().includes(searchTerm);

    const matchesStatus = selectedStatus === "all" || status === selectedStatus;

    return matchesMonth && matchesSearch && matchesStatus;
  });

  if (filteredRents.length === 0) {
    rentTableBody.innerHTML = `
            <tr>
                <td colspan="7" class="px-6 py-12 text-center text-gray-500">
                    No rent bills found for the selected filters.
                </td>
            </tr>
        `;

    rentCount.textContent = "0 rent bills";

    return;
  }

  rentTableBody.innerHTML = filteredRents
    .map((rent) => {
      const tenantName = rent.tenant?.name || "Unknown Tenant";
      const roomNumber = rent.room?.roomNumber || "—";

      const status = getRentStatus(rent);

      const statusStyles = {
        paid: "bg-green-50 text-green-700",
        pending: "bg-yellow-50 text-yellow-700",
        overdue: "bg-red-50 text-red-700",
      };

      const statusLabels = {
        paid: "Paid",
        pending: "Pending",
        overdue: "Overdue",
      };

      return `
            <tr class="transition hover:bg-gray-50">

                <td class="px-6 py-4">
                    <div class="font-medium text-gray-900">
                        ${escapeHTML(tenantName)}
                    </div>
                    <div class="mt-1 text-xs text-gray-500">
                        ${escapeHTML(rent.tenant?.email || "")}
                    </div>
                </td>

                <td class="px-6 py-4 text-gray-600">
                    ${escapeHTML(roomNumber)}
                </td>

                <td class="px-6 py-4 text-gray-600">
                    ${escapeHTML(rent.billingMonth)}
                </td>

                <td class="px-6 py-4 font-semibold text-gray-900">
                    ${formatCurrency(rent.totalAmount)}
                </td>

                <td class="px-6 py-4 text-gray-600">
                    ${formatDate(rent.dueDate)}
                </td>

                <td class="px-6 py-4 text-center">
                    <span class="inline-flex rounded-full px-3 py-1 text-xs font-medium ${statusStyles[status]}">
                        ${statusLabels[status]}
                    </span>
                </td>

                <td class="px-6 py-4">
    <div class="flex items-center justify-center gap-2">

        <button
            class="view-rent-btn rounded-lg p-2 text-indigo-600 hover:bg-indigo-50"
            data-rent-id="${escapeHTML(rent._id)}"
            title="View Rent Bill"
        >
            <i data-lucide="eye" class="h-4 w-4"></i>
        </button>

        ${
          status !== "paid"
            ? `
            <button
                class="pay-rent-btn rounded-lg p-2 text-green-600 hover:bg-green-50"
                data-rent-id="${escapeHTML(rent._id)}"
                title="Record Payment"
            >
                <i data-lucide="banknote" class="h-4 w-4"></i>
            </button>
        `
            : ""
        }

    </div>
</td>

            </tr>
        `;
    })
    .join("");

  rentCount.textContent = `${filteredRents.length} rent bill${filteredRents.length !== 1 ? "s" : ""}`;
  lucide.createIcons();
}

// ==========================================
// LOAD PAGE DATA
// ==========================================

async function loadRentData() {
  rentTableBody.innerHTML = `
        <tr>
            <td colspan="7" class="px-6 py-12 text-center text-gray-500">
                Loading rent bills...
            </td>
        </tr>
    `;

  try {
    await Promise.all([loadRentSummary(), loadRentBills()]);
  } catch (error) {
    console.error("Rent loading error:", error);

    rentTableBody.innerHTML = `
            <tr>
                <td colspan="7" class="px-6 py-12 text-center text-red-500">
                    ${escapeHTML(error.message || "Failed to load rent data.")}
                </td>
            </tr>
        `;

    rentCount.textContent = "Unable to load rent bills";
  }
}

// ==========================================
// EVENT LISTENERS
// ==========================================

// Billing month change
billingMonth.addEventListener("change", loadRentData);

// Search
searchInput.addEventListener("input", renderRentBills);

// Status filter
statusFilter.addEventListener("change", renderRentBills);

// Refresh
refreshRentBtn.addEventListener("click", loadRentData);

// ==========================================
// SIDEBAR
// ==========================================

const sidebar = document.getElementById("sidebar");
const sidebarOverlay = document.getElementById("sidebarOverlay");
const menuToggle = document.getElementById("menuToggle");

function closeSidebar() {
  sidebar.classList.add("-translate-x-full");
  sidebarOverlay.classList.add("hidden");
}

menuToggle.addEventListener("click", () => {
  sidebar.classList.toggle("-translate-x-full");
  sidebarOverlay.classList.toggle("hidden");
});

sidebarOverlay.addEventListener("click", closeSidebar);

// ==========================================
// LOGOUT
// ==========================================

document.getElementById("logoutBtn").addEventListener("click", () => {
  sessionStorage.clear();
  window.location.href = "../index.html";
});

// ==========================================
// GENERATE RENT MODAL
// ==========================================

const generateRentBtn = document.getElementById("generateRentBtn");
const generateRentModal = document.getElementById("generateRentModal");
const closeRentModal = document.getElementById("closeRentModal");
const cancelRentModal = document.getElementById("cancelRentModal");

async function openGenerateRentModal() {
  generateRentModal.classList.remove("hidden");
  generateRentModal.classList.add("flex");

  generateRentForm.reset();

  generateBillingMonth.value = billingMonth.value;

  housekeepingAmountWrapper.classList.add("hidden");
  laundryAmountWrapper.classList.add("hidden");

  housekeepingAmount.required = false;
  laundryAmount.required = false;

  generateRentError.classList.add("hidden");
  generateRentSuccess.classList.add("hidden");

  await loadEligibleTenants();
}

function closeGenerateRentModal() {
  generateRentModal.classList.add("hidden");
  generateRentModal.classList.remove("flex");
}

generateRentBtn.addEventListener("click", openGenerateRentModal);

closeRentModal.addEventListener("click", closeGenerateRentModal);

cancelRentModal.addEventListener("click", closeGenerateRentModal);

generateRentModal.addEventListener("click", (event) => {
  if (event.target === generateRentModal) {
    closeGenerateRentModal();
  }
});

// ==========================================
// GENERATE RENT - TENANT SELECTION
// ==========================================

const generateTenantSelect = document.getElementById("generateTenantSelect");
const generateBillingMonth = document.getElementById("generateBillingMonth");

const generateRentForm = document.getElementById("generateRentForm");
const submitGenerateRent = document.getElementById("submitGenerateRent");

const generateRentError = document.getElementById("generateRentError");
const generateRentSuccess = document.getElementById("generateRentSuccess");

// Additional charges
const housekeepingCheckbox = document.getElementById("housekeepingCheckbox");
const housekeepingAmount = document.getElementById("housekeepingAmount");
const housekeepingAmountWrapper = document.getElementById(
  "housekeepingAmountWrapper",
);

const laundryCheckbox = document.getElementById("laundryCheckbox");
const laundryAmount = document.getElementById("laundryAmount");
const laundryAmountWrapper = document.getElementById("laundryAmountWrapper");

// Load active tenants who have an assigned room
async function loadEligibleTenants() {
  try {
    generateTenantSelect.innerHTML = `
            <option value="">Loading tenants...</option>
        `;

    const response = await apiRequest("/admin/tenants");

    const tenants = response.data.tenants.filter((tenant) => {
      return tenant.status === "active" && tenant.room;
    });

    if (tenants.length === 0) {
      generateTenantSelect.innerHTML = `
                <option value="">No eligible tenants available</option>
            `;
      return;
    }

    generateTenantSelect.innerHTML = `
            <option value="">Select a tenant</option>

            ${tenants
              .map(
                (tenant) => `
                <option value="${escapeHTML(tenant._id)}">
                    ${escapeHTML(tenant.name)}
                </option>
            `,
              )
              .join("")}
        `;
  } catch (error) {
    console.error("Tenant loading error:", error);

    generateTenantSelect.innerHTML = `
            <option value="">Failed to load tenants</option>
        `;
  }
}

// ==========================================
// ADDITIONAL CHARGE TOGGLES
// ==========================================

housekeepingCheckbox.addEventListener("change", () => {
  housekeepingAmountWrapper.classList.toggle(
    "hidden",
    !housekeepingCheckbox.checked,
  );

  housekeepingAmount.required = housekeepingCheckbox.checked;
});

laundryCheckbox.addEventListener("change", () => {
  laundryAmountWrapper.classList.toggle("hidden", !laundryCheckbox.checked);

  laundryAmount.required = laundryCheckbox.checked;
});

// ==========================================
// GENERATE RENT BILL
// ==========================================

generateRentForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  generateRentError.classList.add("hidden");
  generateRentSuccess.classList.add("hidden");

  const tenantId = generateTenantSelect.value;
  const selectedMonth = generateBillingMonth.value;

  const additionalCharges = [];

  // Housekeeping
  if (housekeepingCheckbox.checked) {
    additionalCharges.push({
      name: "housekeeping",
      amount: Number(housekeepingAmount.value),
    });
  }

  // Laundry
  if (laundryCheckbox.checked) {
    additionalCharges.push({
      name: "laundry",
      amount: Number(laundryAmount.value),
    });
  }

  // Validate amounts
  const invalidCharge = additionalCharges.some((charge) => {
    return !Number.isFinite(charge.amount) || charge.amount < 0;
  });

  if (!tenantId || !selectedMonth || invalidCharge) {
    generateRentError.textContent =
      "Please complete all required fields correctly.";
    generateRentError.classList.remove("hidden");
    return;
  }

  const requestBody = {
    tenantId,
    billingMonth: selectedMonth,
    additionalCharges,
  };

  try {
    submitGenerateRent.disabled = true;
    submitGenerateRent.textContent = "Generating...";

    const response = await apiRequest("/admin/rent/generate", {
      method: "POST",
      body: JSON.stringify(requestBody),
    });

    generateRentSuccess.textContent =
      response.message || "Rent bill generated successfully.";

    generateRentSuccess.classList.remove("hidden");

    // Refresh selected month's data
    billingMonth.value = selectedMonth;
    await loadRentData();

    // Reset form
    generateRentForm.reset();

    housekeepingAmountWrapper.classList.add("hidden");
    laundryAmountWrapper.classList.add("hidden");

    housekeepingAmount.required = false;
    laundryAmount.required = false;

    // Keep the success message visible until the modal is closed
    console.log("Generated rent bill:", response.data.rent);
  } catch (error) {
    generateRentError.textContent = error.message;
    generateRentError.classList.remove("hidden");
  } finally {
    submitGenerateRent.disabled = false;
    submitGenerateRent.textContent = "Generate Bill";
  }
});

// ==========================================
// VIEW RENT BILL DETAILS
// ==========================================

const viewRentModal = document.getElementById("viewRentModal");
const rentDetailsContent = document.getElementById("rentDetailsContent");

function closeViewRentModalFn() {
  viewRentModal.classList.add("hidden");
  viewRentModal.classList.remove("flex");
}

document
  .getElementById("closeViewRentModal")
  .addEventListener("click", closeViewRentModalFn);

document
  .getElementById("closeViewRentBtn")
  .addEventListener("click", closeViewRentModalFn);

viewRentModal.addEventListener("click", (event) => {
  if (event.target === viewRentModal) {
    closeViewRentModalFn();
  }
});

rentTableBody.addEventListener("click", async (event) => {
  const button = event.target.closest(".view-rent-btn");

  if (!button) return;

  const rentId = button.dataset.rentId;

  viewRentModal.classList.remove("hidden");
  viewRentModal.classList.add("flex");

  rentDetailsContent.innerHTML = `
        <p class="text-center text-sm text-gray-500">
            Loading bill details...
        </p>
    `;

  try {
    const response = await apiRequest(`/admin/rent/${rentId}`);

    const rent = response.data.rent;
    const status = getRentStatus(rent);

    const statusStyles = {
      paid: "bg-green-50 text-green-700",
      pending: "bg-yellow-50 text-yellow-700",
      overdue: "bg-red-50 text-red-700",
    };

    const statusLabels = {
      paid: "Paid",
      pending: "Pending",
      overdue: "Overdue",
    };

    const additionalCharges = rent.additionalCharges || [];

    rentDetailsContent.innerHTML = `
            <div class="flex items-center justify-between">
                <div>
                    <p class="text-xs text-gray-500">Billing Month</p>
                    <p class="font-semibold text-gray-900">
                        ${escapeHTML(rent.billingMonth)}
                    </p>
                </div>

                <span class="rounded-full px-3 py-1 text-xs font-medium ${statusStyles[status]}">
                    ${statusLabels[status]}
                </span>
            </div>

            <div class="grid grid-cols-2 gap-4 rounded-lg bg-gray-50 p-4">

                <div>
                    <p class="text-xs text-gray-500">Tenant</p>
                    <p class="mt-1 text-sm font-semibold text-gray-900">
                        ${escapeHTML(rent.tenant?.name || "—")}
                    </p>
                    <p class="text-xs text-gray-500">
                        ${escapeHTML(rent.tenant?.email || "")}
                    </p>
                    <p class="text-xs text-gray-500">
                        ${escapeHTML(rent.tenant?.phone || "")}
                    </p>
                </div>

                <div>
                    <p class="text-xs text-gray-500">Room</p>
                    <p class="mt-1 text-sm font-semibold text-gray-900">
                        ${escapeHTML(rent.room?.roomNumber || "—")}
                    </p>
                </div>

            </div>

            <div class="space-y-3">

                <div class="flex justify-between text-sm">
                    <span class="text-gray-600">Base Rent</span>
                    <span class="font-medium">${formatCurrency(rent.baseRent)}</span>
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
                    <span class="font-semibold text-gray-900">Total Amount</span>
                    <span class="text-lg font-bold text-indigo-600">
                        ${formatCurrency(rent.totalAmount)}
                    </span>
                </div>

            </div>

            <div class="grid grid-cols-2 gap-4 border-t border-gray-100 pt-4">

                <div>
                    <p class="text-xs text-gray-500">Due Date</p>
                    <p class="mt-1 text-sm font-medium text-gray-900">
                        ${formatDate(rent.dueDate)}
                    </p>
                </div>

                <div>
                    <p class="text-xs text-gray-500">Paid At</p>
                    <p class="mt-1 text-sm font-medium text-gray-900">
                        ${rent.paidAt ? formatDate(rent.paidAt) : "Not paid"}
                    </p>
                </div>

            </div>
        `;
  } catch (error) {
    rentDetailsContent.innerHTML = `
            <p class="text-center text-sm text-red-500">
                ${escapeHTML(error.message)}
            </p>
        `;
  }
});

// ==========================================
// RECORD RENT PAYMENT
// ==========================================

const paymentModal = document.getElementById("paymentModal");
const paymentForm = document.getElementById("paymentForm");

const paymentRentId = document.getElementById("paymentRentId");
const paymentAmount = document.getElementById("paymentAmount");
const paymentTenant = document.getElementById("paymentTenant");

const paymentMethod = document.getElementById("paymentMethod");
const paymentReference = document.getElementById("paymentReference");

const paymentError = document.getElementById("paymentError");
const submitPayment = document.getElementById("submitPayment");

function closePaymentModalFn() {
  paymentModal.classList.add("hidden");
  paymentModal.classList.remove("flex");
}

function openPaymentModal(rent) {
  paymentForm.reset();
  paymentError.classList.add("hidden");

  paymentRentId.value = rent._id;
  paymentAmount.textContent = formatCurrency(rent.totalAmount);
  paymentTenant.textContent = `${rent.tenant?.name || "Unknown Tenant"} | ${rent.billingMonth}`;

  paymentModal.classList.remove("hidden");
  paymentModal.classList.add("flex");
}

// Close modal
document
  .getElementById("closePaymentModal")
  .addEventListener("click", closePaymentModalFn);

document
  .getElementById("cancelPayment")
  .addEventListener("click", closePaymentModalFn);

paymentModal.addEventListener("click", (event) => {
  if (event.target === paymentModal) {
    closePaymentModalFn();
  }
});

// Open payment modal from rent table
rentTableBody.addEventListener("click", (event) => {
  const button = event.target.closest(".pay-rent-btn");

  if (!button) return;

  const rent = allRents.find((item) => item._id === button.dataset.rentId);

  if (!rent || getRentStatus(rent) === "paid") return;

  openPaymentModal(rent);
});

// Submit payment
paymentForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  paymentError.classList.add("hidden");

  const requestBody = {
    rentId: paymentRentId.value,
    paymentMethod: paymentMethod.value,
    reference: paymentReference.value.trim(),
  };

  try {
    submitPayment.disabled = true;
    submitPayment.textContent = "Recording...";

    const response = await apiRequest("/admin/payments/record", {
      method: "POST",
      body: JSON.stringify(requestBody),
    });

    closePaymentModalFn();

    await loadRentData();

    alert(response.message || "Payment recorded successfully.");
  } catch (error) {
    paymentError.textContent = error.message;
    paymentError.classList.remove("hidden");
  } finally {
    submitPayment.disabled = false;
    submitPayment.textContent = "Confirm Payment";
  }
});

// ==========================================
// INITIALIZE
// ==========================================

billingMonth.value = getCurrentMonth();

loadRentData();

lucide.createIcons();
