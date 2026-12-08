// Form of input item
const productModal = document.getElementById("productModal");
const formTitle = document.getElementById("modalTitle");
const formModal = document.getElementById("productForm");
const cancelBtn = document.getElementById("cancel-btn");

// Close form
const closeForm = document.getElementById("closeModal");

// Add product button
const addProduct = document.getElementById("addProducts");
// Edit button
let editingProductId = null;

// Input of modal
const inputTitle = document.getElementById("item-title");
const inputPrice = document.getElementById("item-price");
const inputImage = document.getElementById("item-image");

// Message status
const message = document.getElementById("message");
async function fetchData() {
  try {
    const response = await fetch("http://localhost:3000/products");
    if (!response.ok) {
      throw new Error("HTTP lỗi ! Status: ", response.status);
    }
    const data = await response.json();
    const productContainer = document.querySelector("#product");
    const html = data
      .map((item, index) => {
        return `<tr>
              <td>${index + 1}</td>
              <td>${item.title}</td>
              <td>${item.price}</td>
              <td><img src="${item.images}" alt="${item.title}" width="100"></td>
              <td>
                            <button class="edit-button" onclick="editProduct('${item.id}')">Edit</button>
                            <button class="delete-button" onclick="deleteProduct('${item.id}')">Delete</button>
                        </td>
                    </tr>`;
      })
      .join("");

    productContainer.innerHTML = html;
    console.log(data);
  } catch (error) {
    console.error("Lỗi fetch API: ", error);
    return error;
  }
}
fetchData();

// show a message status function
function showMessage(text, isError = false) {
  if (!message) return;
  message.textContent = text;
  message.classList.toggle("error", isError);
  message.classList.toggle("success", !isError);
}
// Add new product function
async function createNewProduct() {
  try {
    const response = await fetch("http://localhost:3000/products");
    const products = await response.json();

    // Convert Number Id
    const findNumberId = products
      .map((items) => Number(items.id))
      .filter((items) => Number.isSafeInteger(items) && items > 0);
    // Find Max Id
    const maxId = Math.max(0, ...findNumberId);
    // Add new next id if we create new product dynamic
    const nextId = String(maxId + 1);
    const newProduct = {
      id: nextId,
      title: inputTitle.value.trim(),
      price: Number(inputPrice.value.trim()),
      images: inputImage.value.trim(),
    };
    const createNewProd = await fetch("http://localhost:3000/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newProduct),
    });
    if (!createNewProd.ok) {
      throw new Error("Không thể tạo được sản phẩm");
    }
    productModal.hidden = true;
    await fetchData();
  } catch (err) {
    console.error("Lỗi tạo sản phẩm: ", err);
    showMessage("Sản phẩm ko hợp lệ", true);
  }
}
// Edit Product
async function editProduct(itemId) {
  try {
    // 1. Get the existing product from the API
    const response = await fetch(`http://localhost:3000/products/${itemId}`);

    if (!response.ok) {
      throw new Error("Không tìm thấy sản phẩm");
    }

    const product = await response.json();

    // 2. Store the product ID
    editingProductId = itemId;

    // 3. Change the modal title
    formTitle.textContent = "Sửa Sản Phẩm";

    // 4. Put existing product data into the inputs
    inputTitle.value = product.title;
    inputPrice.value = product.price;
    inputImage.value = Array.isArray(product.images)
      ? product.images[0]
      : product.images;

    // 5. Show the modal
    productModal.hidden = false;
    return product;
  } catch (err) {
    showMessage("Không sửa được sản phẩm", true);
    console.error(err);
  }
}
// Update Product Function

async function updateProduct() {
  try {
    const newProd = {
      title: inputTitle.value.trim(),
      price: Number(inputPrice.value),
      images: inputImage.value.trim(),
    };
    await fetch(`http://localhost:3000/products/${editingProductId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newProd),
    });

    productModal.hidden = true;
    await fetchData();
  } catch (err) {
    showMessage("Cập nhập sản phẩm bị lỗi", true);
    console.error(err);
  }
}

// Delete Product
async function deleteProduct(itemId) {
  try {
    const response = await fetch(`http://localhost:3000/products/${itemId}`, {
      method: "DELETE",
    });

    if (!response.ok) {
      throw new Error("Hệ thống sản phẩm bị lỗi");
    }
    const data = await response.json();
    alert(`Sản phẩm ${data.title} đã xóa thành công!`);
    await fetchData();
  } catch (err) {
    console.error(err);
    showMessage("Xóa ko được làm ơn, làm lại", true);
  }
}
addProduct.addEventListener("click", () => {
  editingProductId = null;

  formTitle.textContent = "Thêm sản phẩm";

  formModal.reset();

  productModal.hidden = false;
});
cancelBtn.addEventListener("click", () => (productModal.hidden = true));
closeForm.addEventListener("click", () => (productModal.hidden = true));
productModal.addEventListener("click", (event) => {
  if (event.target === productModal) {
    productModal.hidden = true;
  }
});

formModal.addEventListener("submit", async (event) => {
  event.preventDefault();
  try {
    if (editingProductId !== null) {
      await updateProduct();
      showMessage("Sản phẩm đã cập nhật thành công", false);
      message.style.display = "block";
      setTimeout(() => {
        message.style.display = "none";
      }, 1500);
    } else {
      await createNewProduct();
      showMessage("Thêm sản phẩm thành công", false);
      message.style.display = "block";
      setTimeout(() => {
        message.style.display = "none";
      }, 1500);
    }
    await fetchData();
    productModal.hidden = true;
    formModal.reset();
    editingProductId = null;
  } catch (err) {
    console.error(err);
  }
});
