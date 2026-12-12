const inventoryApiUrl = "http://localhost:3000/products";
const inventorySearchForm = document.getElementById("inventorySearchForm");
const inventorySearchInput = document.getElementById("inventory-search-input");
const inventoryResults = document.getElementById("inventory-results");
const inventoryMessage = document.getElementById("inventory-message");

function showInventoryMessage(text, isError = false) {
  inventoryMessage.textContent = text;
  inventoryMessage.classList.toggle("error", isError);
  inventoryMessage.classList.toggle("success", !isError);
}

function renderInventoryMessage(text) {
  inventoryResults.replaceChildren();

  const row = document.createElement("tr");
  const cell = document.createElement("td");
  cell.colSpan = 3;
  cell.className = "empty-table-message";
  cell.textContent = text;
  row.appendChild(cell);
  inventoryResults.appendChild(row);
}

function renderInventoryResults(products) {
  inventoryResults.replaceChildren();

  if (!products.length) {
    renderInventoryMessage("Không tìm thấy sản phẩm phù hợp.");
    return;
  }

  products.forEach((product) => {
    const row = document.createElement("tr");
    const values = [
      String(product.id ?? ""),
      String(product.title ?? ""),
      String(product.stock ?? "Không có dữ liệu"),
    ];

    values.forEach((value) => {
      const cell = document.createElement("td");
      cell.textContent = value;
      row.appendChild(cell);
    });

    inventoryResults.appendChild(row);
  });
}
renderInventoryResults(inventoryResults);

async function searchInventory(event) {
  event.preventDefault();
  const keyword = inventorySearchInput.value.trim().toLowerCase();

  if (!keyword) {
    showInventoryMessage("Vui lòng nhập mã hoặc tên sản phẩm.", true);
    renderInventoryMessage("Chưa có từ khóa tra cứu.");
    return;
  }

  showInventoryMessage("Đang tra cứu...");

  try {
    const response = await fetch(inventoryApiUrl);
    if (!response.ok) {
      throw new Error(`Không thể tải dữ liệu tồn kho (${response.status})`);
    }

    const products = await response.json();
    const matches = products.filter((product) => {
      const productId = String(product.id ?? "").toLowerCase();
      const productName = String(product.title ?? "").toLowerCase();
      return productId.includes(keyword) || productName.includes(keyword);
    });

    renderInventoryResults(matches);
    showInventoryMessage(
      matches.length
        ? `Tìm thấy ${matches.length} sản phẩm phù hợp.`
        : "Không tìm thấy sản phẩm phù hợp.",
      !matches.length,
    );
  } catch (error) {
    console.error("Lỗi tra cứu tồn kho:", error);
    renderInventoryMessage("Không thể tải dữ liệu tồn kho.");
    showInventoryMessage("Không thể tra cứu tồn kho. Vui lòng thử lại.", true);
  }
}

inventorySearchForm.addEventListener("submit", searchInventory);
