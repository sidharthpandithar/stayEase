import { apiRequest } from "./api.js";

// Authentication
const token = sessionStorage.getItem("token");
const role = sessionStorage.getItem("role");

if (!token || role !== "admin") {
  window.location.href = "../index.html";
}

// DOM Elements
const adminName = document.getElementById("adminName");

const totalRooms = document.getElementById("totalRooms");
const occupiedRooms = document.getElementById("occupiedRooms");
const availableRooms = document.getElementById("availableRooms");
const maintenanceRooms = document.getElementById("maintenanceRooms");

const roomTableBody = document.getElementById("roomTableBody");
const roomCount = document.getElementById("roomCount");
const searchInput = document.getElementById("searchInput");

const roomModal = document.getElementById("roomModal");
const roomForm = document.getElementById("roomForm");

const addRoomBtn = document.getElementById("addRoomBtn");
const closeModalBtn = document.getElementById("closeModalBtn");
const cancelModalBtn = document.getElementById("cancelModalBtn");

const roomError = document.getElementById("roomError");
const roomSuccess = document.getElementById("roomSuccess");
const saveRoomBtn = document.getElementById("saveRoomBtn");

const assignModal = document.getElementById("assignModal");
const assignForm = document.getElementById("assignForm");
const assignTenantSelect = document.getElementById("assignTenantSelect");
const assignRoomInfo = document.getElementById("assignRoomInfo");

const assignError = document.getElementById("assignError");
const assignSuccess = document.getElementById("assignSuccess");

const assignTenantBtn = document.getElementById("assignTenantBtn");

const closeAssignModalBtn = document.getElementById("closeAssignModalBtn");
const cancelAssignBtn = document.getElementById("cancelAssignBtn");

let selectedRoomId = null;

let allRooms = [];

let editingRoomId = null;

// Admin Details
const admin = JSON.parse(sessionStorage.getItem("user") || "{}");

adminName.textContent = admin.name || admin.fullName || "Admin";

// Initialize Lucide Icons
function refreshIcons() {
  if (window.lucide) {
    window.lucide.createIcons();
  }
}

// Utility Functions
function escapeHTML(value = "") {
  return String(value).replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;",
      })[character],
  );
}

function formatCurrency(amount) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount || 0);
}

// Room Helpers
function getRoomTenant(room) {
  return room.tenant || room.assignedTenant || room.tenantId || null;
}

function getTenantName(room) {
  const tenant = getRoomTenant(room);

  if (!tenant) return "Not Assigned";

  if (typeof tenant === "string") {
    return "Assigned";
  }

  return tenant.name || tenant.fullName || "Assigned";
}

function isOccupied(room) {
  return Boolean(getRoomTenant(room));
}

function getRoomStatus(room) {
  if (room.status === "maintenance") {
    return "maintenance";
  }

  if (isOccupied(room)) {
    return "occupied";
  }

  return "available";
}

// Status Badge
function getStatusBadge(status) {
  const styles = {
    occupied: "bg-blue-50 text-blue-700",
    available: "bg-green-50 text-green-700",
    maintenance: "bg-orange-50 text-orange-700",
  };

  const labels = {
    occupied: "Occupied",
    available: "Available",
    maintenance: "Maintenance",
  };

  return `
        <span class="inline-flex rounded-full px-3 py-1 text-xs font-semibold ${styles[status]}">
            ${labels[status]}
        </span>
    `;
}

// Summary Cards
function renderSummary() {
  const total = allRooms.length;

  const occupied = allRooms.filter(
    (room) => getRoomStatus(room) === "occupied",
  ).length;

  const available = allRooms.filter(
    (room) => getRoomStatus(room) === "available",
  ).length;

  const maintenance = allRooms.filter(
    (room) => getRoomStatus(room) === "maintenance",
  ).length;

  totalRooms.textContent = total;
  occupiedRooms.textContent = occupied;
  availableRooms.textContent = available;
  maintenanceRooms.textContent = maintenance;
}

// Render Rooms
function renderRooms(rooms) {
  roomCount.textContent = `${allRooms.length} rooms`;

  if (rooms.length === 0) {
    roomTableBody.innerHTML = `
            <tr>
                <td colspan="5" class="px-6 py-10 text-center text-sm text-gray-500">
                    No rooms found.
                </td>
            </tr>
        `;
    return;
  }

  roomTableBody.innerHTML = rooms
    .map((room) => {
      const status = getRoomStatus(room);

      return `
            <tr class="hover:bg-gray-50">

                <td class="px-6 py-4 text-sm font-semibold text-gray-900">
                    ${escapeHTML(room.roomNumber)}
                </td>

                <td class="px-6 py-4 text-sm text-gray-700">
                    ${formatCurrency(room.monthlyRent)}
                </td>

                <td class="px-6 py-4 text-sm text-gray-700">
                    ${escapeHTML(getTenantName(room))}
                </td>

                <td class="px-6 py-4">
                    ${getStatusBadge(status)}
                </td>

                
<td class="px-6 py-4 text-center">
  <div class="flex items-center justify-center gap-2">
    ${
      status === "available"
        ? `
          <button
            class="assignRoomBtn inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium text-green-700 hover:bg-green-50"
            data-id="${room._id}">
            <i data-lucide="user-plus" class="h-4 w-4"></i>
            Assign
          </button>
        `
        : ""
    }

    ${
      status === "occupied"
        ? `
          <button
            class="vacateRoomBtn inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
            data-id="${room._id}"
            data-tenant-id="${getRoomTenant(room)?._id || getRoomTenant(room)?.id || ""}">
            <i data-lucide="log-out" class="h-4 w-4"></i>
            Vacate
          </button>
        `
        : ""
    }

    <button
      class="editRoomBtn inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium text-indigo-600 hover:bg-indigo-50"
      data-id="${room._id}">
      <i data-lucide="pencil" class="h-4 w-4"></i>
      Edit
    </button>
  </div>
</td>


            </tr>
        `;
    })
    .join("");

  refreshIcons();
}

async function openAssignModal(room) {
  selectedRoomId = room._id;

  assignForm.reset();

  assignError.classList.add("hidden");
  assignSuccess.classList.add("hidden");

  assignRoomInfo.textContent = `Assigning a tenant to Room ${room.roomNumber}`;

  assignTenantSelect.innerHTML = `
        <option value="">Loading tenants...</option>
    `;

  assignTenantBtn.disabled = true;

  assignModal.classList.remove("hidden");
  assignModal.classList.add("flex");

  try {
    const response = await apiRequest("/admin/tenants");

    const availableTenants = response.data.tenants.filter(
      (tenant) => tenant.status === "active" && !tenant.room,
    );

    if (availableTenants.length === 0) {
      assignTenantSelect.innerHTML = `
                <option value="">No available tenants</option>
            `;
      return;
    }

    assignTenantSelect.innerHTML = `
            <option value="">Select a tenant</option>

            ${availableTenants
              .map(
                (tenant) => `
                <option value="${tenant._id}">
                    ${escapeHTML(tenant.name)} (${escapeHTML(tenant.email)})
                </option>
            `,
              )
              .join("")}
        `;

    assignTenantBtn.disabled = false;
  } catch (error) {
    assignTenantSelect.innerHTML = `
            <option value="">Unable to load tenants</option>
        `;

    assignError.textContent = error.message;
    assignError.classList.remove("hidden");
  }
}

function closeAssignModal() {
  assignModal.classList.add("hidden");
  assignModal.classList.remove("flex");

  assignForm.reset();

  selectedRoomId = null;

  assignError.classList.add("hidden");
  assignSuccess.classList.add("hidden");

  assignTenantBtn.disabled = false;
  assignTenantBtn.textContent = "Assign Tenant";
}

// Load Rooms
async function loadRooms() {
  try {
    roomTableBody.innerHTML = `
            <tr>
                <td colspan="5" class="px-6 py-10 text-center text-sm text-gray-500">
                    Loading rooms...
                </td>
            </tr>
        `;

    const response = await apiRequest("/admin/rooms/occupancy-summary");

    allRooms = response.rooms;

    renderSummary();
    renderRooms(allRooms);
  } catch (error) {
    console.error("Error loading rooms:", error);

    roomTableBody.innerHTML = `
            <tr>
                <td colspan="5" class="px-6 py-10 text-center text-sm text-red-600">
                    ${escapeHTML(error.message)}
                </td>
            </tr>
        `;
  }
}

// Search Rooms
searchInput.addEventListener("input", () => {
  const searchTerm = searchInput.value.trim().toLowerCase();

  const filteredRooms = allRooms.filter((room) =>
    String(room.roomNumber).toLowerCase().includes(searchTerm),
  );

  renderRooms(filteredRooms);
});

assignForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  assignError.classList.add("hidden");
  assignSuccess.classList.add("hidden");

  const tenantId = assignTenantSelect.value;

  if (!selectedRoomId || !tenantId) {
    assignError.textContent = "Please select a tenant.";
    assignError.classList.remove("hidden");
    return;
  }

  try {
    assignTenantBtn.disabled = true;
    assignTenantBtn.textContent = "Assigning...";

    const response = await apiRequest("/admin/rooms/assign", {
      method: "POST",
      body: JSON.stringify({
        roomId: selectedRoomId,
        tenantId,
      }),
    });

    assignSuccess.textContent =
      response.message || "Tenant assigned successfully.";

    assignSuccess.classList.remove("hidden");

    await loadRooms();

    setTimeout(() => {
      closeAssignModal();
    }, 1000);
  } catch (error) {
    assignError.textContent = error.message;
    assignError.classList.remove("hidden");
  } finally {
    assignTenantBtn.disabled = false;
    assignTenantBtn.textContent = "Assign Tenant";
  }
});

roomTableBody.addEventListener("click", async (event) => {
  const editButton = event.target.closest(".editRoomBtn");
  const assignButton = event.target.closest(".assignRoomBtn");
  const vacateButton = event.target.closest(".vacateRoomBtn");

  if (!editButton && !assignButton && !vacateButton) return;

  const button = editButton || assignButton || vacateButton;
  const roomId = button.dataset.id;

  const selectedRoom = allRooms.find((room) => room._id === roomId);

  if (!selectedRoom) return;

  // Assign Tenant
  if (assignButton) {
    openAssignModal(selectedRoom);
    return;
  }

  // Edit Room
  if (editButton) {
    openEditRoomModal(selectedRoom);
    return;
  }

  // Vacate Room
  if (vacateButton) {
    const tenantId = vacateButton.dataset.tenantId;

    if (!tenantId) {
      alert("Unable to identify the assigned tenant.");
      return;
    }

    const confirmed = confirm(
      `Are you sure you want to vacate Room ${selectedRoom.roomNumber}? The tenant's account will remain active.`,
    );

    if (!confirmed) return;

    try {
      vacateButton.disabled = true;
      vacateButton.textContent = "Vacating...";

      const response = await apiRequest("/admin/rooms/vacate", {
        method: "PATCH",
        body: JSON.stringify({ tenantId }),
      });

      alert(response.message || "Room vacated successfully.");

      await loadRooms();
    } catch (error) {
      alert(error.message || "Unable to vacate room.");

      vacateButton.disabled = false;
      vacateButton.innerHTML = `
        <i data-lucide="log-out" class="h-4 w-4"></i>
        Vacate
      `;

      refreshIcons();
    }
  }
});

// Modal Functions
function openRoomModal() {
  editingRoomId = null;

  roomForm.reset();

  roomError.classList.add("hidden");
  roomSuccess.classList.add("hidden");

  document.getElementById("modalTitle").textContent = "Add New Room";

  saveRoomBtn.disabled = false;
  saveRoomBtn.textContent = "Create Room";

  roomModal.classList.remove("hidden");
  roomModal.classList.add("flex");
}

function openEditRoomModal(room) {
  editingRoomId = room._id;

  roomForm.reset();

  roomError.classList.add("hidden");
  roomSuccess.classList.add("hidden");

  document.getElementById("roomNumber").value = room.roomNumber;
  document.getElementById("monthlyRent").value = room.monthlyRent;

  document.getElementById("modalTitle").textContent = "Edit Room";

  saveRoomBtn.textContent = "Save Changes";

  roomModal.classList.remove("hidden");
  roomModal.classList.add("flex");
}

closeAssignModalBtn.addEventListener("click", closeAssignModal);

cancelAssignBtn.addEventListener("click", closeAssignModal);

function closeRoomModal() {
  roomModal.classList.add("hidden");
  roomModal.classList.remove("flex");

  roomForm.reset();

  editingRoomId = null;

  roomError.classList.add("hidden");
  roomSuccess.classList.add("hidden");

  document.getElementById("modalTitle").textContent = "Add New Room";

  saveRoomBtn.textContent = "Create Room";
}

addRoomBtn.addEventListener("click", openRoomModal);
closeModalBtn.addEventListener("click", closeRoomModal);
cancelModalBtn.addEventListener("click", closeRoomModal);

// Add Room
roomForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  roomError.classList.add("hidden");
  roomSuccess.classList.add("hidden");

  const roomData = {
    roomNumber: document.getElementById("roomNumber").value.trim(),
    monthlyRent: Number(document.getElementById("monthlyRent").value),
  };

  if (!roomData.roomNumber || roomData.monthlyRent <= 0) {
    roomError.textContent = "Please enter valid room details.";
    roomError.classList.remove("hidden");
    return;
  }

  const isEditing = Boolean(editingRoomId);

  try {
    saveRoomBtn.disabled = true;
    saveRoomBtn.textContent = isEditing ? "Saving..." : "Creating...";

    let response;

    if (isEditing) {
      response = await apiRequest(
        `/admin/rooms/${encodeURIComponent(editingRoomId)}`,
        {
          method: "PUT",
          body: JSON.stringify(roomData),
        },
      );
    } else {
      response = await apiRequest("/admin/rooms", {
        method: "POST",
        body: JSON.stringify(roomData),
      });
    }

    roomSuccess.textContent =
      response.message ||
      (isEditing ? "Room updated successfully." : "Room created successfully.");

    roomSuccess.classList.remove("hidden");

    await loadRooms();

    setTimeout(() => {
      closeRoomModal();
    }, 1000);
  } catch (error) {
    roomError.textContent = error.message;
    roomError.classList.remove("hidden");
  } finally {
    saveRoomBtn.disabled = false;
    saveRoomBtn.textContent = editingRoomId ? "Save Changes" : "Create Room";
  }
});
// Sidebar
const sidebar = document.getElementById("sidebar");
const sidebarOverlay = document.getElementById("sidebarOverlay");
const menuToggle = document.getElementById("menuToggle");

menuToggle?.addEventListener("click", () => {
  sidebar.classList.remove("-translate-x-full");
  sidebarOverlay.classList.remove("hidden");
});

sidebarOverlay?.addEventListener("click", () => {
  sidebar.classList.add("-translate-x-full");
  sidebarOverlay.classList.add("hidden");
});

// Logout
document.getElementById("logoutBtn").addEventListener("click", () => {
  sessionStorage.clear();
  window.location.href = "../index.html";
});

// Initial Load
refreshIcons();
loadRooms();
