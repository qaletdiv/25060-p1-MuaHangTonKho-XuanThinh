const adminApiUrl = "http://localhost:3000/users";
const messageAdmin = document.getElementById("message");
const adminName = document.getElementById("admin-name");
const adminEmail = document.getElementById("email");
const adminAddress = document.getElementById("address");
const adminForm = document.getElementById("adminForm");
const adminSaveButton = adminForm.querySelector('button[type="submit"]');
const closeAdminForm = document.getElementById("adminCloseModal");
const adminBtn = document.getElementById("addAdmin");
const adminModal = document.getElementById("adminModal");
const adminModalTitle = document.getElementById("adminModalTitle");
const adminDeleteModal = document.getElementById("adminDeleteConfirmModal");
const confirmAdminDeleteButton = document.getElementById("confirmAdminDelete");
const cancelAdminDeleteButton = document.getElementById("cancelAdminDelete");
let isEdit = null;
let adminIdToDelete = null;
let originalAdminValues = null;

function showAdminMessage(text, isError = false) {
  messageAdmin.textContent = text;
  messageAdmin.classList.toggle("error", isError);
  messageAdmin.classList.toggle("success", !isError);
  messageAdmin.style.display = "block";
  clearTimeout(showAdminMessage.timeoutId);
  showAdminMessage.timeoutId = setTimeout(() => {
    messageAdmin.style.display = "none";
  }, 2000);
}

function updateAdminSaveState() {
  if (isEdit === null || originalAdminValues === null) {
    adminSaveButton.disabled = false;
    return;
  }

  adminSaveButton.disabled =
    adminName.value.trim() === originalAdminValues.name &&
    adminEmail.value.trim() === originalAdminValues.email &&
    adminAddress.value.trim() === originalAdminValues.address;
}

async function fetchAdminData() {
  const response = await fetch(adminApiUrl);
  if (!response.ok) {
    throw new Error(`Không thể tải danh sách nhà cung cấp (HTTP ${response.status})`);
  }

  const suppliers = await response.json();
  const adminContainer = document.querySelector("#admin");
  adminContainer.innerHTML = suppliers
    .map(
      (item, index) => `<tr>
        <td>${index + 1}</td>
        <td>${escapeHtml(item.name)}</td>
        <td>${escapeHtml(item.email)}</td>
        <td>${escapeHtml(item.address)}</td>
        <td>
          <button type="button" class="edit-button" onclick="editAdmin('${escapeHtml(item.id)}')">Sửa</button>
          <button type="button" class="delete-button" onclick="deleteAdmin('${escapeHtml(item.id)}')">Xóa</button>
        </td>
      </tr>`,
    )
    .join("");
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character];
  });
}

function getAdminFormValues() {
  return {
    name: adminName.value.trim(),
    email: adminEmail.value.trim(),
    address: adminAddress.value.trim(),
  };
}

async function addAdminData(supplier) {
  const response = await fetch(adminApiUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(supplier),
  });
  if (!response.ok) {
    throw new Error(`Không thể tạo nhà cung cấp (HTTP ${response.status})`);
  }
}

async function editAdmin(itemId) {
  try {
    const response = await fetch(`${adminApiUrl}/${encodeURIComponent(itemId)}`);
    if (!response.ok) {
      throw new Error(`Không tìm thấy nhà cung cấp (HTTP ${response.status})`);
    }

    const supplier = await response.json();
    isEdit = itemId;
    adminModalTitle.textContent = "Sửa nhà cung cấp";
    adminName.value = supplier.name ?? "";
    adminEmail.value = supplier.email ?? "";
    adminAddress.value = supplier.address ?? "";
    originalAdminValues = getAdminFormValues();
    updateAdminSaveState();
    adminModal.hidden = false;
  } catch (error) {
    console.error("Lỗi tải nhà cung cấp:", error);
    showAdminMessage("Không tải được thông tin nhà cung cấp", true);
  }
}

async function updateAdmin(supplier) {
  const response = await fetch(
    `${adminApiUrl}/${encodeURIComponent(isEdit)}`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(supplier),
    },
  );
  if (!response.ok) {
    throw new Error(`Không thể cập nhật nhà cung cấp (HTTP ${response.status})`);
  }
}

function deleteAdmin(itemId) {
  adminIdToDelete = itemId;
  adminDeleteModal.hidden = false;
  cancelAdminDeleteButton.focus();
}

async function confirmAdminDeletion() {
  if (adminIdToDelete === null) return;

  const itemId = adminIdToDelete;
  adminIdToDelete = null;
  adminDeleteModal.hidden = true;

  try {
    const response = await fetch(
      `${adminApiUrl}/${encodeURIComponent(itemId)}`,
      { method: "DELETE" },
    );
    if (!response.ok) {
      throw new Error(`Không thể xóa nhà cung cấp (HTTP ${response.status})`);
    }
    await fetchAdminData();
    showAdminMessage("Đã xóa nhà cung cấp thành công");
  } catch (error) {
    console.error("Lỗi xóa nhà cung cấp:", error);
    showAdminMessage("Không thể xóa nhà cung cấp", true);
  }
}

function closeAdminModal() {
  adminModal.hidden = true;
  adminForm.reset();
  isEdit = null;
  originalAdminValues = null;
  updateAdminSaveState();
}

confirmAdminDeleteButton.addEventListener("click", confirmAdminDeletion);
cancelAdminDeleteButton.addEventListener("click", () => {
  adminIdToDelete = null;
  adminDeleteModal.hidden = true;
});
adminDeleteModal.addEventListener("click", (event) => {
  if (event.target === adminDeleteModal) {
    adminIdToDelete = null;
    adminDeleteModal.hidden = true;
  }
});

adminBtn.addEventListener("click", () => {
  isEdit = null;
  originalAdminValues = null;
  adminModalTitle.textContent = "Thêm nhà cung cấp";
  adminForm.reset();
  updateAdminSaveState();
  adminModal.hidden = false;
});
closeAdminForm.addEventListener("click", closeAdminModal);
document.getElementById("admin-cancel-btn").addEventListener("click", closeAdminModal);
adminModal.addEventListener("click", (event) => {
  if (event.target === adminModal) closeAdminModal();
});
adminForm.addEventListener("input", updateAdminSaveState);
adminForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const supplier = getAdminFormValues();

  try {
    if (isEdit === null) {
      await addAdminData(supplier);
      showAdminMessage("Thêm nhà cung cấp thành công");
    } else {
      await updateAdmin(supplier);
      showAdminMessage("Cập nhật nhà cung cấp thành công");
    }
    await fetchAdminData();
    closeAdminModal();
  } catch (error) {
    console.error("Lỗi lưu nhà cung cấp:", error);
    showAdminMessage(error.message || "Không thể lưu nhà cung cấp", true);
  }
});

fetchAdminData().catch((error) => {
  console.error("Lỗi tải danh sách nhà cung cấp:", error);
  showAdminMessage("Không tải được danh sách nhà cung cấp", true);
});
