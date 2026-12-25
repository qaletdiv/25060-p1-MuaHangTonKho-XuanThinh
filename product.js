const productApiUrl = "http://localhost:3000/products";
const productModal = document.getElementById("productModal");
const deleteConfirmModal = document.getElementById("deleteConfirmModal");
const confirmDeleteButton = document.getElementById("confirmDelete");
const cancelDeleteButton = document.getElementById("cancelDelete");
const formTitle = document.getElementById("productModalTitle");
const formModal = document.getElementById("productForm");
const productSaveButton = formModal.querySelector('button[type="submit"]');
const cancelBtn = document.getElementById("cancel-btn");
const closeForm = document.getElementById("closeModal");
const addProduct = document.getElementById("addProducts");
const inputTitle = document.getElementById("item-title");
const inputUnit = document.getElementById("item-unit");
const inputStock = document.getElementById("item-stock");
const stockLabel = document.getElementById("item-stock-label");
const inputPrice = document.getElementById("item-price");
const inputImage = document.getElementById("item-image");
const productPriceGroup = document.getElementById("productPriceGroup");
const productImageGroup = document.getElementById("productImageGroup");
const message = document.getElementById("message");
let editingProductId = null;
let productIdToDelete = null;
let originalProductValues = null;

function showProductMessage(text, isError = false) {
  message.textContent = text;
  message.classList.toggle("error", isError);
  message.classList.toggle("success", !isError);
  message.style.display = "block";
  clearTimeout(showProductMessage.timeoutId);
  showProductMessage.timeoutId = setTimeout(() => {
    message.style.display = "none";
  }, 2000);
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

function updateProductSaveState() {
  if (editingProductId === null || originalProductValues === null) {
    productSaveButton.disabled = false;
    return;
  }

  productSaveButton.disabled =
    inputTitle.value.trim() === originalProductValues.title &&
    inputUnit.value.trim() === originalProductValues.unit &&
    inputStock.value === originalProductValues.id;
}

function setProductFormMode(isEditing) {
  stockLabel.firstChild.textContent = isEditing ? "Mã sản phẩm " : "Số lượng ";
  inputStock.placeholder = isEditing ? "Nhập mã sản phẩm" : "Nhập số lượng";

  [productPriceGroup, productImageGroup].forEach((group) => {
    group.hidden = isEditing;
    const input = group.querySelector("input");
    input.disabled = isEditing;
    input.required = !isEditing;
  });
}

async function fetchData() {
  const response = await fetch(productApiUrl);
  if (!response.ok) {
    throw new Error(
      `Không thể tải danh sách sản phẩm (HTTP ${response.status})`,
    );
  }

  const products = await response.json();
  const productContainer = document.querySelector("#product");
  productContainer.innerHTML = products
    .map((item, index) => {
      const image = Array.isArray(item.images) ? item.images[0] : item.images;
      return `<tr>
        <td>${escapeHtml(item.id)}</td>
        <td>${escapeHtml(item.title)}</td>
        <td>${escapeHtml(item.unit)}</td>
      
        <td>${escapeHtml(item.stock ?? 0)}</td>
        <td>${image ? `<img src="${escapeHtml(image)}" alt="${escapeHtml(item.title)}" width="100">` : ""}</td>
        <td>
          <button type="button" class="edit-button" onclick="editProduct('${escapeHtml(item.id)}')">Sửa</button>
          <button type="button" class="delete-button" onclick="deleteProduct('${escapeHtml(item.id)}')">Xóa</button>
        </td>
      </tr>`;
    })
    .join("");
}

function getProductFormValues() {
  return {
    title: inputTitle.value.trim(),
    unit: inputUnit.value.trim(),
    ...(editingProductId === null
      ? {
          stock: Number(inputStock.value),
          price: Number(inputPrice.value),
          images: inputImage.value.trim(),
        }
      : { id: inputStock.value }),
  };
}

async function saveNewProduct(product) {
  const listResponse = await fetch(productApiUrl);
  if (!listResponse.ok) {
    throw new Error(
      `Không thể kiểm tra mã sản phẩm (HTTP ${listResponse.status})`,
    );
  }
  const products = await listResponse.json();
  const numericIds = products
    .map((item) => Number(item.id))
    .filter((id) => Number.isSafeInteger(id) && id > 0);
  const response = await fetch(productApiUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ...product,
      id: String(Math.max(0, ...numericIds) + 1),
    }),
  });
  if (!response.ok) {
    throw new Error(`Không thể tạo sản phẩm (HTTP ${response.status})`);
  }
}

async function editProduct(itemId) {
  try {
    const response = await fetch(
      `${productApiUrl}/${encodeURIComponent(itemId)}`,
    );
    if (!response.ok) {
      throw new Error(`Không tìm thấy sản phẩm (HTTP ${response.status})`);
    }

    const product = await response.json();
    editingProductId = itemId;
    formTitle.textContent = "Sửa sản phẩm";

    inputTitle.value = product.title ?? "";
    inputUnit.value = product.unit ?? "";
    inputStock.value = product.id ?? "";
    setProductFormMode(true);
    originalProductValues = {
      title: inputTitle.value.trim(),
      unit: inputUnit.value.trim(),
      id: inputStock.value,
    };

    updateProductSaveState();

    productModal.hidden = false;
    if (inputStock.value.includes(originalProductValues.id)) {
      showProductMessage("Mã id đã có sẵn", true);
      document.querySelector(".edit-button").disabled = true;
      return;
    }
  } catch (error) {
    console.error("Lỗi tải sản phẩm:", error);
    showProductMessage("Không tải được thông tin sản phẩm", true);
  }
}

async function updateProduct(product) {
  const response = await fetch(
    `${productApiUrl}/${encodeURIComponent(editingProductId)}`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(product),
    },
  );
  if (!response.ok) {
    throw new Error(`Không thể cập nhật sản phẩm (HTTP ${response.status})`);
  }
}

function deleteProduct(itemId) {
  productIdToDelete = itemId;
  deleteConfirmModal.hidden = false;
  cancelDeleteButton.focus();
}

async function confirmProductDeletion() {
  if (productIdToDelete === null) return;

  const itemId = productIdToDelete;
  productIdToDelete = null;
  deleteConfirmModal.hidden = true;

  try {
    const response = await fetch(
      `${productApiUrl}/${encodeURIComponent(itemId)}`,
      { method: "DELETE" },
    );
    if (!response.ok) {
      throw new Error(`Không thể xóa sản phẩm (HTTP ${response.status})`);
    }
    await fetchData();
    showProductMessage("Đã xóa sản phẩm thành công");
  } catch (error) {
    console.error("Lỗi xóa sản phẩm:", error);
    showProductMessage("Không thể xóa sản phẩm", true);
  }
}

function closeProductForm() {
  productModal.hidden = true;
  formModal.reset();
  editingProductId = null;
  originalProductValues = null;
  setProductFormMode(false);
  updateProductSaveState();
}

confirmDeleteButton.addEventListener("click", confirmProductDeletion);
cancelDeleteButton.addEventListener("click", () => {
  productIdToDelete = null;
  deleteConfirmModal.hidden = true;
});
deleteConfirmModal.addEventListener("click", (event) => {
  if (event.target === deleteConfirmModal) {
    productIdToDelete = null;
    deleteConfirmModal.hidden = true;
  }
});

addProduct.addEventListener("click", () => {
  editingProductId = null;
  originalProductValues = null;
  formTitle.textContent = "Thêm sản phẩm";
  formModal.reset();
  setProductFormMode(false);
  updateProductSaveState();
  productModal.hidden = false;
});
cancelBtn.addEventListener("click", closeProductForm);
closeForm.addEventListener("click", closeProductForm);
productModal.addEventListener("click", (event) => {
  if (event.target === productModal) closeProductForm();
});
formModal.addEventListener("input", updateProductSaveState);
formModal.addEventListener("submit", async (event) => {
  event.preventDefault();
  const product = getProductFormValues();

  try {
    if (editingProductId === null) {
      await saveNewProduct(product);
      showProductMessage("Thêm sản phẩm thành công");
    } else {
      await updateProduct(product);
      showProductMessage("Cập nhật sản phẩm thành công");
    }
    await fetchData();
    closeProductForm();
  } catch (error) {
    console.error("Lỗi lưu sản phẩm:", error);
    showProductMessage(error.message || "Không thể lưu sản phẩm", true);
  }
});

fetchData().catch((error) => {
  console.error("Lỗi tải danh sách sản phẩm:", error);
  showProductMessage("Không tải được danh sách sản phẩm", true);
});
