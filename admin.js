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
                            <button class="edit-button" onclick="editAdmin('${item.id}')">Edit</button>
                            <button class="delete-button" onclick="deleteAdmin('${item.id}')">Delete</button>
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
