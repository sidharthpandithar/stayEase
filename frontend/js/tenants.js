import { apiRequest } from "./api.js";

let editingTenantId = null;

const modalTitle = document.getElementById("modalTitle");
const passwordField = document.getElementById("passwordField");
const tenantPassword = document.getElementById("tenantPassword");
const tenantStatusField = document.getElementById("tenantStatusField");
const tenantStatus = document.getElementById("tenantStatus");

// Authentication Check
const token = sessionStorage.getItem("token");
const role = sessionStorage.getItem("role");

if (!token || role !== "admin") {
  window.location.href = "../index.html";
}

// Admin Details
const admin = JSON.parse(sessionStorage.getItem("user") || "{}");

document.getElementById("adminName").textContent =
  admin.name || admin.fullName || "Admin";

// DOM Elements
const tenantTableBody = document.getElementById("tenantTableBody");
const tenantCount = document.getElementById("tenantCount");
const searchInput = document.getElementById("searchInput");
const tableMessage = document.getElementById("tableMessage");

// Add Tenant Modal Elements
const tenantModal = document.getElementById("tenantModal");
const addTenantBtn = document.getElementById("addTenantBtn");
const closeModalBtn = document.getElementById("closeModalBtn");
const cancelModalBtn = document.getElementById("cancelModalBtn");

const addTenantForm = document.getElementById("addTenantForm");
const saveTenantBtn = document.getElementById("saveTenantBtn");

const tenantError = document.getElementById("tenantError");
const tenantSuccess = document.getElementById("tenantSuccess");

// Store tenants
let allTenants = [];

// Escape HTML to safely display API data
function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };

    return entities[char];
  });
}

// Format date
function formatDate(date) {
  if (!date) return "—";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

// Render tenants

function renderTenants(tenants) {
  tenantCount.textContent = allTenants.length;

  tableMessage.classList.add("hidden");

  if (tenants.length === 0) {
    tenantTableBody.innerHTML = "";

    tableMessage.textContent = "No tenants found.";
    tableMessage.classList.remove("hidden");

    return;
  }

  tenantTableBody.innerHTML = tenants
    .map((tenant) => {
      const id = escapeHTML(tenant.id || tenant._id);
      const name = escapeHTML(tenant.name);
      const email = escapeHTML(tenant.email);
      const phone = escapeHTML(tenant.phone);
      const joinedAt = formatDate(tenant.joinedAt);

      const isActive = tenant.status === "active";

      const statusHTML = isActive
        ? `<span class="px-3 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700">Active</span>`
        : `<span class="px-3 py-1 rounded-full text-xs font-medium bg-red-50 text-red-700">Inactive</span>`;

      return `
            <tr class="hover:bg-slate-50 transition">

                <td class="px-6 py-4">
                    <div class="font-medium text-slate-800">${name}</div>
                    <div class="text-xs text-slate-500 mt-1">${email}</div>
                </td>

                <td class="px-6 py-4 text-slate-600">
                    ${phone || "—"}
                </td>

                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
    ${escapeHTML(
      tenant.room?.roomNumber ||
        tenant.room?.room?.roomNumber ||
        "Not Assigned",
    )}
</td>
                <td class="px-6 py-4 text-slate-600">
                    ${joinedAt}
                </td>

                <td class="px-6 py-4">
                    ${statusHTML}
                </td>

                <td class="px-6 py-4">
                    <div class="flex justify-end items-center gap-2">

                        <button
                            class="editTenantBtn p-2 rounded-lg text-indigo-600 hover:bg-indigo-50"
                            data-id="${id}"
                            title="Edit Tenant"
                        >
                            <i data-lucide="pencil" class="w-4 h-4"></i>
                        </button>

                        ${
                          isActive
                            ? `
                            <button
                                class="deactivateTenantBtn p-2 rounded-lg text-red-600 hover:bg-red-50"
                                data-id="${id}"
                                title="Deactivate Tenant"
                            >
                                <i data-lucide="user-x" class="w-4 h-4"></i>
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

  lucide.createIcons();
}

// Search tenants
searchInput.addEventListener("input", () => {
  const searchTerm = searchInput.value.trim().toLowerCase();

  const filteredTenants = allTenants.filter((tenant) => {
    return (
      tenant.name?.toLowerCase().includes(searchTerm) ||
      tenant.email?.toLowerCase().includes(searchTerm) ||
      tenant.phone?.toLowerCase().includes(searchTerm)
    );
  });

  renderTenants(filteredTenants);
});

// Fetch tenants
async function loadTenants() {
  try {
    const response = await apiRequest("/admin/tenants");

    allTenants = response.data.tenants;

    renderTenants(allTenants);
  } catch (error) {
    console.error("Tenant Fetch Error:", error);

    tenantTableBody.innerHTML = "";

    tableMessage.textContent = error.message || "Unable to load tenants.";
    tableMessage.classList.remove("hidden");
  }
}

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

function openTenantModal() {
  editingTenantId = null;

  addTenantForm.reset();
  tenantStatusField.classList.add("hidden");
  tenantStatus.value = "active";
  modalTitle.textContent = "Add New Tenant";
  saveTenantBtn.textContent = "Create Tenant";

  passwordField.classList.remove("hidden");
  tenantPassword.required = true;

  tenantError.classList.add("hidden");
  tenantSuccess.classList.add("hidden");

  tenantModal.classList.remove("hidden");
  tenantModal.classList.add("flex");
}

// Open modal for editing a tenant
function openEditTenantModal(tenant) {
  editingTenantId = tenant.id || tenant._id;

  modalTitle.textContent = "Edit Tenant";
  saveTenantBtn.textContent = "Save Changes";

  document.getElementById("tenantName").value = tenant.name || "";
  document.getElementById("tenantEmail").value = tenant.email || "";
  document.getElementById("tenantPhone").value = tenant.phone || "";
  tenantStatusField.classList.remove("hidden");
  tenantStatus.value = tenant.status || "active";

  // Password is not editable through this endpoint
  passwordField.classList.add("hidden");
  tenantPassword.required = false;

  tenantError.classList.add("hidden");
  tenantSuccess.classList.add("hidden");

  tenantModal.classList.remove("hidden");
  tenantModal.classList.add("flex");
}

// Close modal
function closeTenantModal() {
  tenantModal.classList.add("hidden");
  tenantModal.classList.remove("flex");
  tenantStatusField.classList.add("hidden");
  addTenantForm.reset();

  editingTenantId = null;

  tenantError.classList.add("hidden");
  tenantSuccess.classList.add("hidden");

  passwordField.classList.remove("hidden");
  tenantPassword.required = true;
}

// Modal Events
addTenantBtn.addEventListener("click", openTenantModal);

closeModalBtn.addEventListener("click", closeTenantModal);

cancelModalBtn.addEventListener("click", closeTenantModal);

// Close when clicking outside modal
tenantModal.addEventListener("click", (event) => {
  if (event.target === tenantModal) {
    closeTenantModal();
  }
});

// Create Tenant

addTenantForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const isEditing = Boolean(editingTenantId);

  const tenantData = {
    name: document.getElementById("tenantName").value.trim(),
    email: document.getElementById("tenantEmail").value.trim(),
    phone: document.getElementById("tenantPhone").value.trim(),
  };

  // Include status only when editing
  if (isEditing) {
    tenantData.status = tenantStatus.value;
  }

  // Add password only during creation
  if (!isEditing) {
    tenantData.password = tenantPassword.value;
  }

  tenantError.classList.add("hidden");
  tenantSuccess.classList.add("hidden");

  saveTenantBtn.disabled = true;
  saveTenantBtn.textContent = isEditing ? "Saving..." : "Creating...";

  try {
    let response;

    if (isEditing) {
      response = await apiRequest(
        `/admin/tenants/${encodeURIComponent(editingTenantId)}`,
        {
          method: "PUT",
          body: JSON.stringify(tenantData),
        },
      );
    } else {
      response = await apiRequest("/admin/tenants", {
        method: "POST",
        body: JSON.stringify(tenantData),
      });
    }

    tenantSuccess.textContent = response.message || "Operation successful.";

    tenantSuccess.classList.remove("hidden");

    await loadTenants();

    setTimeout(() => {
      closeTenantModal();
    }, 1000);
  } catch (error) {
    tenantError.textContent = error.message;
    tenantError.classList.remove("hidden");
  } finally {
    saveTenantBtn.disabled = false;
    saveTenantBtn.textContent = editingTenantId
      ? "Save Changes"
      : "Create Tenant";
  }
});

// Initialize
lucide.createIcons();
loadTenants();

// Tenant Table Actions
tenantTableBody.addEventListener("click", async (event) => {
  const editButton = event.target.closest(".editTenantBtn");
  const deactivateButton = event.target.closest(".deactivateTenantBtn");

  // Edit Tenant
  if (editButton) {
    const tenantId = editButton.dataset.id;

    const tenant = allTenants.find(
      (item) => String(item.id || item._id) === tenantId,
    );

    if (tenant) {
      openEditTenantModal(tenant);
    }
  }

  // Deactivate Tenant
  if (deactivateButton) {
    const tenantId = deactivateButton.dataset.id;

    const confirmed = confirm(
      "Are you sure you want to deactivate this tenant? Their room assignment will be released.",
    );

    if (!confirmed) return;

    try {
      const response = await apiRequest(
        `/admin/tenants/${encodeURIComponent(tenantId)}/deactivate`,
        {
          method: "PATCH",
        },
      );

      alert(response.message || "Tenant deactivated successfully.");

      await loadTenants();
    } catch (error) {
      alert(error.message || "Unable to deactivate tenant.");
    }
  }
});
