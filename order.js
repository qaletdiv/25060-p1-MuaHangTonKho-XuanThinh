let selectedOrder = sessionStorage.getItem("selectedOrderId");
sessionStorage.setItem("selectedOrderId", selectedOrder);
document.getElementById("backToOrders").addEventListener("click", () => {
  sessionStorage.removeItem("selectedOrderId");
  selectedOrderId = null;
  window.location.hash = "order-page";
});

const orderApiUrl = "http://localhost:3000/orders";
const productsApiUrl = "http://localhost:3000/products";
const suppliersApiUrl = "http://localhost:3000/users";
const orderList = document.getElementById("order-list");
const orderFilterForm = document.getElementById("orderFilterForm");
const orderCodeFilter = document.getElementById("order-code-filter");
const supplierNameFilter = document.getElementById("supplier-name-filter");
const orderDetailForm = document.getElementById("orderDetailForm");
const orderDetailTitle = document.getElementById("order-detail-title");
const orderItemsContainer = document.getElementById("order-items");
let orders = [];
let products = [];
let suppliers = [];
let orderDetailMode = "edit";
let selectedOrderId = null;
let isReceivingOrder = false;

function showOrderMessage(text, isError = false) {
  const message = document.getElementById("message");
  if (!message) return;

  message.textContent = text;
  message.classList.toggle("error", isError);
  message.classList.toggle("success", !isError);
  message.style.display = "block";

  window.setTimeout(() => {
    message.style.display = "none";
  }, 2500);
}

function formatOrderDate(dateValue) {
  if (!dateValue) return "";
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(dateValue)) return dateValue;

  const date = new Date(`${dateValue}T00:00:00`);
  if (Number.isNaN(date.getTime())) return dateValue;
  return new Intl.DateTimeFormat("vi-VN").format(date);
}

function formatOrderTotal(total) {
  const numericTotal = Number(total);
  if (!Number.isFinite(numericTotal)) return String(total || "");
  return `${new Intl.NumberFormat("vi-VN", {
    maximumFractionDigits: 2,
  }).format(numericTotal)} ₫`;
}

function createOrderRow(order, index) {
  const row = document.createElement("tr");
  row.tabIndex = 1;
  row.dataset.orderId = order.id;
  row.setAttribute("aria-label", `Xem chi tiết đơn hàng ${order.id}`);

  const values = [
    index + 1,
    order.id,
    order.name,
    formatOrderDate(order.date),
    order.employee || "Chưa phân công",
    formatOrderTotal(order.total),
    order.status,
  ];

  values.forEach((value) => {
    const cell = document.createElement("td");
    cell.textContent = value;
    row.appendChild(cell);
  });

  const statusCell = row.lastElementChild;
  const statusBadge = document.createElement("span");
  statusBadge.className = `status-badge status-${String(order.status)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/đ/g, "d")
    .replace(/\s+/g, "-")}`;
  statusBadge.textContent = order.status;
  statusCell.textContent = "";
  statusCell.appendChild(statusBadge);

  const openDetail = () => {
    selectedOrderId = order.id;
    orderDetailMode = "edit";
    window.location.hash = "order-detail";
  };

  row.addEventListener("click", openDetail);
  row.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openDetail();
    }
  });

  return row;
}

function renderOrderList(data = orders) {
  orderList.replaceChildren();

  if (!data.length) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");
    cell.colSpan = 7;
    cell.className = "empty-table-message";
    cell.textContent = "Không tìm thấy đơn mua hàng phù hợp.";
    row.appendChild(cell);
    orderList.appendChild(row);
    return;
  }

  data.forEach((order, index) =>
    orderList.appendChild(createOrderRow(order, index)),
  );
}

async function fetchOrders() {
  try {
    const response = await fetch(orderApiUrl);
    if (!response.ok) {
      throw new Error(`Không thể tải đơn mua hàng (${response.status})`);
    }

    orders = await response.json();
    renderOrderList();
  } catch (error) {
    console.error("Lỗi tải đơn mua hàng:", error);
    showOrderMessage("Không thể tải danh sách đơn mua hàng.", true);
  }
}

async function fetchProducts() {
  try {
    const response = await fetch(productsApiUrl);
    if (!response.ok) {
      throw new Error(`Không thể tải sản phẩm (${response.status})`);
    }

    products = await response.json();
  } catch (error) {
    console.error("Lỗi tải sản phẩm:", error);
    showOrderMessage("Không thể tải danh sách sản phẩm.", true);
  }
}

async function fetchSuppliers() {
  const supplierStatus = document.getElementById("supplier-load-status");
  try {
    const response = await fetch(suppliersApiUrl);
    if (!response.ok) {
      throw new Error(`Không thể tải nhà cung cấp (${response.status})`);
    }

    const data = await response.json();
    if (!Array.isArray(data)) {
      throw new Error("Dữ liệu nhà cung cấp không đúng định dạng");
    }

    suppliers = data.filter(
      (supplier) =>
        supplier &&
        supplier.id !== undefined &&
        typeof supplier.name === "string" &&
        supplier.name.trim(),
    );
    supplierStatus.hidden = suppliers.length > 0;
    supplierStatus.textContent = suppliers.length
      ? ""
      : "Chưa có nhà cung cấp. Hãy thêm nhà cung cấp trước khi tạo đơn.";
    supplierStatus.classList.toggle("error", suppliers.length === 0);
    return suppliers.length > 0;
  } catch (error) {
    suppliers = [];
    supplierStatus.hidden = false;
    supplierStatus.textContent =
      "Không tải được nhà cung cấp. Kiểm tra API users.";
    supplierStatus.classList.add("error");
    console.error("Lỗi tải nhà cung cấp:", error);
    showOrderMessage("Không thể tải danh sách nhà cung cấp.", true);
    return false;
  }
}

function applyOrderFilters(event) {
  event.preventDefault();

  const codeKeyword = orderCodeFilter.value.trim().toLowerCase();
  const supplierKeyword = supplierNameFilter.value.trim().toLowerCase();

  const filteredOrders = orders.filter((order) => {
    const matchesCode = String(order.id).toLowerCase().includes(codeKeyword);
    const matchesSupplier = String(order.name || "")
      .toLowerCase()
      .includes(supplierKeyword);
    return matchesCode && matchesSupplier;
  });

  renderOrderList(filteredOrders);
}

function dateForInput(dateValue) {
  if (!dateValue) return "";
  const parts = dateValue.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  return parts ? `${parts[3]}-${parts[2]}-${parts[1]}` : dateValue;
}

function dateForStorage(dateValue) {
  const parts = dateValue.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return parts ? `${parts[3]}/${parts[2]}/${parts[1]}` : dateValue;
}

function generateOrderId() {
  const year = new Date().getFullYear();
  const prefix = `PO-${year}-`;
  const highestSequence = orders.reduce((highest, order) => {
    const match = String(order.id).match(new RegExp(`^PO-${year}-(\\d+)$`));
    return match ? Math.max(highest, Number(match[1])) : highest;
  }, 0);

  return `${prefix}${String(highestSequence + 1).padStart(4, "0")}`;
}

function renderSupplierOptions(selectedSupplierId = "", supplierName = "") {
  const supplierSelect = document.getElementById("order-supplier");
  supplierSelect.replaceChildren();

  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.textContent = "Chọn nhà cung cấp";
  supplierSelect.appendChild(placeholder);

  suppliers.forEach((supplier) => {
    const option = document.createElement("option");
    option.value = String(supplier.id);
    option.textContent = supplier.name;
    supplierSelect.appendChild(option);
  });

  let selectedValue = selectedSupplierId ? String(selectedSupplierId) : "";
  if (!selectedValue && supplierName) {
    const matchingSupplier = suppliers.find(
      (supplier) => supplier.name === supplierName,
    );
    selectedValue = matchingSupplier ? String(matchingSupplier.id) : "";
  }

  if (
    supplierName &&
    !suppliers.some((supplier) => String(supplier.id) === selectedValue)
  ) {
    selectedValue = `legacy:${supplierName}`;
    const option = document.createElement("option");
    option.value = selectedValue;
    option.textContent = supplierName;
    supplierSelect.appendChild(option);
  }
  supplierSelect.value = selectedValue;
}

function updateOrderTotal() {
  const total = Array.from(orderItemsContainer.querySelectorAll("tr")).reduce(
    (sum, row) => {
      const quantity = Number(row.querySelector(".order-item-quantity").value);
      const unitPrice = Number(row.querySelector(".order-item-price").value);
      if (!Number.isFinite(quantity) || !Number.isFinite(unitPrice)) {
        return sum;
      }
      return sum + quantity * unitPrice;
    },
    0,
  );

  document.getElementById("order-total").value = formatOrderTotal(total);
  return total;
}

function updateOrderItemRow(row) {
  const quantityInput = row.querySelector(".order-item-quantity");
  const priceInput = row.querySelector(".order-item-price");
  const lineTotal = row.querySelector(".order-item-line-total");
  const quantity = Number(quantityInput.value);
  const unitPrice = Number(priceInput.value);

  lineTotal.textContent =
    Number.isFinite(quantity) && Number.isFinite(unitPrice)
      ? formatOrderTotal(quantity * unitPrice)
      : "0 ₫";

  updateOrderTotal();
}

function createOrderItemRow(item = {}) {
  const row = document.createElement("tr");
  row.className = "order-item-row";

  const productCodeCell = document.createElement("td");
  const productSelect = document.createElement("select");
  productSelect.className = "order-item-control order-item-product";
  productSelect.required = true;
  productSelect.setAttribute("aria-label", "Mã sản phẩm");

  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.textContent = "Chọn sản phẩm";
  productSelect.appendChild(placeholder);

  products.forEach((product) => {
    const option = document.createElement("option");
    option.value = Number(product.id);
    option.textContent = product.id;
    productSelect.appendChild(option);
  });

  const matchingProduct = products.find(
    (product) =>
      String(product.id) === String(item.productId || item.id || "") ||
      product.id,
  );
  const selectedProductId = String(
    matchingProduct?.id || item.productId || item.id || "",
  );
  if (
    selectedProductId &&
    !products.some((product) => String(product.id) === selectedProductId)
  ) {
    const option = document.createElement("option");
    option.value = selectedProductId;
    option.textContent = item.id || selectedProductId;
    productSelect.appendChild(option);
  }
  productSelect.value = selectedProductId;
  productCodeCell.appendChild(productSelect);

  const productNameCell = document.createElement("td");
  const productNameInput = document.createElement("input");
  productNameInput.type = "text";
  productNameInput.className = "order-item-control order-item-name";
  productNameInput.readOnly = true;
  productNameInput.value =
    matchingProduct?.title || item.productName || item.name || "";
  productNameInput.setAttribute("aria-label", "Tên sản phẩm");
  productNameCell.appendChild(productNameInput);

  const quantityCell = document.createElement("td");
  const quantityInput = document.createElement("input");
  quantityInput.type = "number";
  quantityInput.className = "order-item-control order-item-quantity";
  quantityInput.min = "1";
  quantityInput.step = "1";
  quantityInput.required = true;
  quantityInput.value = item.quantity || "";
  quantityInput.setAttribute("aria-label", "Số lượng");
  quantityCell.appendChild(quantityInput);

  const priceCell = document.createElement("td");
  const priceInput = document.createElement("input");
  priceInput.type = "number";
  priceInput.className = "order-item-control order-item-price";
  priceInput.min = "0";
  priceInput.step = "0.01";
  priceInput.required = true;
  priceInput.value =
    item.unitPrice !== undefined
      ? item.unitPrice
      : (matchingProduct?.price ?? "");
  priceInput.setAttribute("aria-label", "Đơn giá");
  priceCell.appendChild(priceInput);

  const lineTotalCell = document.createElement("td");
  const lineTotal = document.createElement("span");
  lineTotal.className = "order-item-line-total";
  lineTotalCell.appendChild(lineTotal);

  const actionCell = document.createElement("td");
  const removeButton = document.createElement("button");
  removeButton.type = "button";
  removeButton.className = "order-item-control delete-button order-item-remove";
  removeButton.textContent = "Xóa";
  actionCell.appendChild(removeButton);

  row.append(
    productCodeCell,
    productNameCell,
    quantityCell,
    priceCell,
    lineTotalCell,
    actionCell,
  );

  productSelect.addEventListener("change", () => {
    const selectedProduct = products.find(
      (product) => String(product.id) === productSelect.value,
    );
    if (selectedProduct) {
      productNameInput.value = selectedProduct.title;
      priceInput.value = selectedProduct.price ?? "";
    } else {
      productNameInput.value = "";
    }
    updateOrderItemRow(row);
  });
  quantityInput.addEventListener("input", () => updateOrderItemRow(row));
  priceInput.addEventListener("input", () => updateOrderItemRow(row));
  removeButton.addEventListener("click", () => {
    row.remove();
    updateOrderTotal();
  });

  orderItemsContainer.appendChild(row);
  updateOrderItemRow(row);
  return row;
}

function renderOrderItems(items = []) {
  orderItemsContainer.replaceChildren();
  items.forEach((item) => createOrderItemRow(item));
  updateOrderTotal();
}

function updateDetailActions() {
  const status = document.getElementById("order-status").value;
  const isDraft = status === "Bản nháp";
  const isConfirmed = status === "Đã xác nhận";
  const isCreate = orderDetailMode === "create";

  document.getElementById("saveOrder").hidden = !isDraft;
  document.getElementById("confirmOrder").hidden = !isDraft || isCreate;
  document.getElementById("receiveOrder").hidden = !isConfirmed;
}

function setOrderDetailReadOnly(isReadOnly) {
  const fields = orderDetailForm.querySelectorAll("input, select, textarea");
  fields.forEach((field) => {
    field.disabled = isReadOnly || field.id === "order-status";
  });

  orderItemsContainer
    .querySelectorAll(".order-item-control")
    .forEach((control) => {
      control.disabled = isReadOnly;
    });
  document.getElementById("addOrderItem").disabled = isReadOnly;
  updateDetailActions();
}

async function openCreateOrder() {
  await Promise.all([fetchSuppliers(), fetchProducts()]);
  orderDetailMode = "create";
  selectedOrderId = null;
  orderDetailTitle.textContent = "Tạo Đơn mua hàng";
  orderDetailForm.reset();
  document.getElementById("order-code").value = generateOrderId();
  renderSupplierOptions();
  document.getElementById("order-status").value = "Bản nháp";
  document.getElementById("order-total").value = "0 ₫";
  renderOrderItems();
  setOrderDetailReadOnly(false);
  window.location.hash = "order-detail";
}

function openOrderDetail(orderId) {
  const order = orders.find((item) => String(item.id) === String(orderId));
  if (!order) {
    showOrderMessage("Không tìm thấy đơn mua hàng.", true);
    return;
  }

  orderDetailMode = "edit";
  orderDetailTitle.textContent = `Chi tiết Đơn mua hàng ${order.id}`;
  document.getElementById("order-code").value = order.id;
  renderSupplierOptions(order.supplierId || "", order.name || "");
  document.getElementById("order-date").value = dateForInput(order.date);
  document.getElementById("order-employee").value = order.employee || "";
  document.getElementById("order-notes").value = order.notes || "";
  document.getElementById("order-status").value = order.status || "Bản nháp";
  renderOrderItems(order.items || []);
  setOrderDetailReadOnly((order.status || "Bản nháp") !== "Bản nháp");
}

function handleOrderRoute() {
  if (window.location.hash !== "#order-detail") return;

  if (orderDetailMode === "create") {
    orderDetailTitle.textContent = "Tạo Đơn mua hàng";
    return;
  }

  if (selectedOrderId) {
    openOrderDetail(selectedOrderId);
  } else {
    window.location.hash = "order-page";
  }
}

function collectOrderData() {
  const supplierSelect = document.getElementById("order-supplier");
  const supplierId = supplierSelect.value.startsWith("legacy:")
    ? orders.find((order) => order.id === selectedOrderId)?.supplierId || ""
    : supplierSelect.value;
  const supplier = suppliers.find((item) => String(item.id) === supplierId);
  const supplierName =
    supplier?.name ||
    (supplierSelect.value.startsWith("legacy:")
      ? supplierSelect.value.slice("legacy:".length)
      : "");
  const items = Array.from(
    orderItemsContainer.querySelectorAll(".order-item-row"),
  ).map((row, index) => {
    const productId = row.querySelector(".order-item-product").value;
    const product = products.find((item) => String(item.id) === productId);
    return {
      productId,
      productSku: index,
      productName: product?.title || "",
      quantity: Number(row.querySelector(".order-item-quantity").value),
      unitPrice: Number(row.querySelector(".order-item-price").value),
    };
  });

  return {
    id: document.getElementById("order-code").value.trim(),
    supplierId,
    name: supplierName,
    date: dateForStorage(document.getElementById("order-date").value),
    employee: document.getElementById("order-employee").value.trim(),
    notes: document.getElementById("order-notes").value.trim(),
    status: "Bản nháp",
    items,
    total:
      Math.round(
        items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0) *
          100,
      ) / 100,
  };
}

function validateOrderData(orderData) {
  if (!orderDetailForm.reportValidity()) {
    showOrderMessage("Vui lòng điền đầy đủ các trường bắt buộc.", true);
    return false;
  }

  if (!orderData.items.length) {
    showOrderMessage("Vui lòng thêm ít nhất một sản phẩm.", true);
    return false;
  }

  const invalidItem = orderData.items.some(
    (item) =>
      !item.productId ||
      !Number.isFinite(item.quantity) ||
      item.quantity <= 0 ||
      !Number.isFinite(item.unitPrice) ||
      item.unitPrice < 0,
  );

  if (invalidItem) {
    showOrderMessage("Số lượng phải lớn hơn 0 và đơn giá không được âm.", true);
    return false;
  }

  return true;
}

async function persistDraftOrder() {
  const orderData = collectOrderData();
  if (!validateOrderData(orderData)) return;

  const isCreate = orderDetailMode === "create";
  const endpoint = isCreate
    ? orderApiUrl
    : `${orderApiUrl}/${encodeURIComponent(selectedOrderId)}`;
  const response = await fetch(endpoint, {
    method: isCreate ? "POST" : "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(orderData),
  });

  if (!response.ok) {
    throw new Error(`Không thể lưu đơn hàng (${response.status})`);
  }

  const savedOrder = await response.json();
  if (isCreate) {
    orders.push(savedOrder);
  } else {
    orders = orders.map((order) =>
      String(order.id) === String(selectedOrderId) ? savedOrder : order,
    );
  }

  selectedOrderId = savedOrder.id;
  orderDetailMode = "edit";
  renderOrderList();
  openOrderDetail(savedOrder.id);
  return savedOrder;
}

async function saveDraftOrder(event) {
  event.preventDefault();
  event.stopPropagation();

  try {
    const savedOrder = await persistDraftOrder();
    if (!savedOrder) return;
    showOrderMessage("Lưu đơn mua hàng thành công.");
  } catch (error) {
    console.error("Lỗi lưu đơn mua hàng:", error);
    showOrderMessage("Không thể lưu đơn mua hàng.", true);
  }
}

async function confirmOrder(event) {
  event.preventDefault();
  event.stopPropagation();
  if (
    orderDetailMode === "create" ||
    document.getElementById("order-status").value !== "Bản nháp"
  )
    return true;
  try {
    const savedOrder = await persistDraftOrder();
    if (!savedOrder) return;

    const response = await fetch(
      `${orderApiUrl}/${encodeURIComponent(savedOrder.id)}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "Đã xác nhận" }),
      },
    );
    if (!response.ok) {
      throw new Error(`Không thể xác nhận đơn hàng (${response.status})`);
    }

    const confirmedOrder = await response.json();
    orders = orders.map((order) =>
      String(order.id) === String(confirmedOrder.id) ? confirmedOrder : order,
    );
    selectedOrderId = confirmedOrder.id;
    renderOrderList();
    openOrderDetail(confirmedOrder.id);
    showOrderMessage("Xác nhận đơn hàng thành công.");
    return orders;
  } catch (error) {
    console.error("Lỗi xác nhận đơn hàng:", error);
    showOrderMessage("Không thể xác nhận đơn hàng.", true);
  }
}

async function receiveOrder(event) {
  event.preventDefault();
  event.stopPropagation();
  if (isReceivingOrder) return true;

  const order = orders.find(
    (item) => String(item.id) === String(selectedOrderId),
  );
  if (!order || order.status !== "Đã xác nhận") return;

  if (!order.items || !order.items.length) {
    showOrderMessage("Đơn hàng không có sản phẩm để nhập kho.", true);
    return;
  }

  isReceivingOrder = true;
  document.getElementById("receiveOrder").disabled = true;
  const updatedProducts = [];

  try {
    // Kiểm tra lại trạng thái đơn trên server để tránh nhập kho hai lần
    const latestResponse = await fetch(
      `${orderApiUrl}/${encodeURIComponent(order.id)}`,
    );
    if (!latestResponse.ok) {
      throw new Error(`Không thể kiểm tra đơn hàng (${latestResponse.status})`);
    }
    const latestOrder = await latestResponse.json();
    if (latestOrder.status !== "Đã xác nhận") {
      showOrderMessage(
        "Đơn này đã được xử lý ở nơi khác. Danh sách đã được tải lại.",
        true,
      );
      await fetchOrders();
      openOrderDetail(order.id);
    }

    for (const item of order.items) {
      const productResponse = await fetch(
        `${productsApiUrl}/${encodeURIComponent(item.productId)}`,
      );
      if (!productResponse.ok) {
        throw new Error(
          `Không thể tải sản phẩm ${item.productId} (${productResponse.status})`,
        );
      }

      const product = await productResponse.json();
      const oldStock = Number(product.stock);
      const quantity = Number(item.quantity);
      if (
        !Number.isSafeInteger(oldStock) ||
        oldStock < 0 ||
        !Number.isSafeInteger(quantity) ||
        quantity <= 0 ||
        !Number.isSafeInteger(oldStock + quantity)
      ) {
        throw new Error(`Dữ liệu tồn kho của ${item.productId} không hợp lệ`);
      }

      const stockResponse = await fetch(
        `${productsApiUrl}/${encodeURIComponent(item.productId)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ stock: oldStock + quantity }),
        },
      );
      if (!stockResponse.ok) {
        throw new Error(
          `Không thể cập nhật tồn kho ${item.productId} (${stockResponse.status})`,
        );
      }

      const productIndex = products.findIndex(
        (storedProduct) => String(storedProduct.id) === String(item.productId),
      );
      if (productIndex >= 0) {
        products[productIndex] = {
          ...products[productIndex],
          stock: oldStock + quantity,
        };
      }
      updatedProducts.push({ id: item.productId, oldStock });
    }

    const orderResponse = await fetch(
      `${orderApiUrl}/${encodeURIComponent(order.id)}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "Đã nhập kho" }),
      },
    );
    if (!orderResponse.ok) {
      throw new Error(
        `Không thể cập nhật trạng thái đơn hàng (${orderResponse.status})`,
      );
    }

    const receivedOrder = await orderResponse.json();
    orders = orders.map((item) =>
      String(item.id) === String(receivedOrder.id) ? receivedOrder : item,
    );
    renderOrderList();
    openOrderDetail(receivedOrder.id);
    showOrderMessage("Xác nhận nhập kho thành công.");
  } catch (error) {
    console.error("Lỗi xác nhận nhập kho:", error);

    for (const item of updatedProducts.reverse()) {
      try {
        const response = await fetch(
          `${productsApiUrl}/${encodeURIComponent(item.id)}`,
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ stock: item.oldStock }),
          },
        );
        if (!response.ok) {
          throw new Error(
            `HTTP ${response.status} khi hoàn tác tồn kho ${item.id}`,
          );
        }
        const productIndex = products.findIndex(
          (storedProduct) => String(storedProduct.id) === String(item.id),
        );
        if (productIndex >= 0) {
          products[productIndex] = {
            ...products[productIndex],
            stock: item.oldStock,
          };
        }
      } catch (rollbackError) {
        console.error("Lỗi hoàn tác tồn kho:", rollbackError);
      }
    }

    showOrderMessage("Không thể xác nhận nhập kho.", true);
  } finally {
    isReceivingOrder = false;
    document.getElementById("receiveOrder").disabled = false;
  }
}

document
  .getElementById("createOrder")
  .addEventListener("click", openCreateOrder);
document
  .getElementById("addOrderItem")
  .addEventListener("click", () => createOrderItemRow());
orderFilterForm.addEventListener("submit", applyOrderFilters);
orderDetailForm.addEventListener("submit", saveDraftOrder);
document.getElementById("confirmOrder").addEventListener("click", confirmOrder);
document.getElementById("receiveOrder").addEventListener("click", receiveOrder);
document.getElementById("backToOrders").addEventListener("click", () => {
  window.location.hash = "order-page";
});
window.addEventListener("hashchange", handleOrderRoute);

Promise.all([fetchOrders(), fetchProducts(), fetchSuppliers()]).then(
  handleOrderRoute,
);
