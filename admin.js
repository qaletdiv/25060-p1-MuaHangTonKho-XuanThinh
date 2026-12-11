let messageAdmin = document.getElementById("message");
function showMessage(text, isError = false) {
  if (!messageAdmin) return;
  messageAdmin.textContent = text;
  messageAdmin.classList.toggle("error", isError);
  messageAdmin.classList.toggle("success", !isError);
}
// admin input
const adminName = document.getElementById("admin-name");

const adminEmail = document.getElementById("email");
const adminAddress = document.getElementById("address");
let originalAdminValues = null;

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

// Get all Admin Data
async function fetchAdminData() {
  try {
    const response = await fetch("http://localhost:3000/users");
    if (!response.ok) {
      throw new Error("HTTP lỗi ! Status: ", response.status);
    }
    const data = await response.json();
    const adminContainer = document.querySelector("#admin");
    const html = data
      .map((item, index) => {
        return `<tr>
              <td>${index + 1}</td>
              <td>${item.name}</td>
              <td>${item.email}</td>
              <td>${item.address}</td>
              <td>
                            <button type="button" class="edit-button" onclick="editAdmin('${item.id}')">Edit</button>
                            <button type="button" class="delete-button" onclick="deleteAdmin('${item.id}')">Delete</button>
                        </td>
                    </tr>`;
      })
      .join("");

    adminContainer.innerHTML = html;
  } catch (error) {
    console.error("Lỗi fetch API: ", error);
    return error;
  }
}
fetchAdminData();
// Admin form
const adminForm = document.getElementById("adminForm");
const adminSaveButton = adminForm.querySelector('button[type="submit"]');
const closeAdminForm = document.getElementById("adminCloseModal");
// Add more admin btn
const adminBtn = document.getElementById("addAdmin");
const adminModal = document.getElementById("adminModal");
const adminDeleteModal = document.getElementById("adminDeleteConfirmModal");
const confirmAdminDeleteButton = document.getElementById("confirmAdminDelete");
const cancelAdminDeleteButton = document.getElementById("cancelAdminDelete");

// Add admin function
async function addAdminData() {
  const newAdmin = {
    name: adminName.value.trim(),
    email: adminEmail.value.trim(),

    address: adminAddress.value.trim(),
  };
  try {
    const response = await fetch("http://localhost:3000/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newAdmin),
    });
    if (!response.ok) {
      showMessage("Nhà cung cấp không hợp lệ", true);
      throw new Error("Nhà cung cấp không hợp lệ, HTTP lỗi");
    }
    adminModal.hidden = true;

    await fetchAdminData();
  } catch (err) {
    console.error(err);
    showMessage("Sản phẩm không hợp lệ", true);
    return err;
  }
}
// Edit form
let isEdit = null;
async function editAdmin(itemId) {
  try {
    const response = await fetch(`http://localhost:3000/users/${itemId}`);
    if (!response.ok) {
      throw new Error("Không sửa được nhà cung cấp");
    }
    const admin = await response.json();
    isEdit = itemId;
    adminName.value = admin.name;
    adminEmail.value = admin.email;

    adminAddress.value = admin.address;
    originalAdminValues = {
      name: adminName.value.trim(),
      email: adminEmail.value.trim(),
      address: adminAddress.value.trim(),
    };
    updateAdminSaveState();
    adminModal.hidden = false;
    return admin;
  } catch (err) {
    console.error(err);
    showMessage("Nhà cung cấp không hợp lệ", true);
    return err;
  }
}
async function updateAdmin() {
  const update = {
    name: adminName.value.trim(),
    email: adminEmail.value.trim(),

    address: adminAddress.value.trim(),
  };
  try {
    const response = await fetch(`http://localhost:3000/users/${isEdit}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(update),
    });
    if (!response.ok) {
      throw new Error("Không sửa được nhà cung cấp");
    }
    adminModal.hidden = true;
    await fetchAdminData();
  } catch (err) {
    console.error(err);
    showMessage("Nhà cung cấp không hợp lệ", true);
    return err;
  }
}

let adminIdToDelete = null;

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
    const response = await fetch(`http://localhost:3000/users/${itemId}`, {
      method: "DELETE",
    });
    if (!response.ok) {
      throw new Error("Không thể xóa nhà cung cấp");
    }

    await fetchAdminData();
    showMessage("Đã xóa nhà cung cấp thành công", false);
    messageAdmin.style.display = "block";
    setTimeout(() => {
      messageAdmin.style.display = "none";
    }, 2000);
  } catch (err) {
    console.error("Lỗi xóa nhà cung cấp:", err);
    showMessage("Không thể xóa nhà cung cấp", true);
    messageAdmin.style.display = "block";
    setTimeout(() => {
      messageAdmin.style.display = "none";
    }, 2000);
  }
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

// Toggle form
adminBtn.addEventListener("click", () => {
  isEdit = null;
  originalAdminValues = null;
  adminForm.reset();
  updateAdminSaveState();
  adminModal.hidden = false;
});
closeAdminForm.addEventListener("click", () => {
  adminModal.hidden = true;
});
adminModal.addEventListener("click", (event) => {
  if (event.target === adminModal) {
    adminModal.hidden = true;
  }
});
document.getElementById("admin-cancel-btn").addEventListener("click", () => {
  adminModal.hidden = true;
});
adminForm.addEventListener("input", updateAdminSaveState);

// Submit form
adminForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (isEdit !== null) {
    event.preventDefault();
    await updateAdmin();
    messageAdmin.style.display = "block";
    showMessage("Sửa nhà cung cấp thành công", false);

    setTimeout(() => {
      messageAdmin.style.display = "none";
    }, 2000);
  } else {
    await addAdminData();
    messageAdmin.style.display = "block";
    showMessage("Thêm nhà cung cấp thành công", false);

    setTimeout(() => {
      messageAdmin.style.display = "none";
    }, 2000);
  }
  await fetchAdminData();
  adminModal.hidden = true;
  adminForm.reset();
  isEdit = null;
  originalAdminValues = null;
  updateAdminSaveState();
});
