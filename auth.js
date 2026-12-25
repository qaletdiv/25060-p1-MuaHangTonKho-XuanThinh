const authForm = document.getElementById("authForm");

const messageEl = document.getElementById("message");

function showAuthMessage(text, isError = false) {
  messageEl.textContent = text;
  messageEl.classList.toggle("success", !isError);
  messageEl.classList.toggle("error", isError);
  messageEl.style.display = "block";
}
function isEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}
authForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const usernameInput = document.getElementById("username");
  const passwordInput = document.getElementById("password");
  const identifier = usernameInput.value.trim();
  const password = passwordInput.value;

  if (!identifier) {
    showAuthMessage("Tên, Email hoặc mật khẩu không chính xác!", true);
    return;
  }

  if (!authForm.reportValidity()) {
    return;
  }

  try {
    const loginField = isEmail(identifier) ? "email" : "name";
    const params = new URLSearchParams({
      [loginField]: identifier,
      password,
    });
    const response = await fetch(
      `http://localhost:3000/users?${params.toString()}`,
    );
    if (!response.ok) {
      throw new Error(`Authentication request failed: ${response.status}`);
    }

    const users = await response.json();
    if (users.length > 0) {
      const user = users[0];
      showAuthMessage(
        "Đăng nhập thành công! Đang chuyển hướng sang trang chủ.",
      );
      localStorage.setItem("user", JSON.stringify(user));
      setTimeout(() => {
        window.location.href = "index.html";
      }, 1000);
    } else {
      showAuthMessage("Tên, Email hoặc mật khẩu không chính xác!", true);
    }
  } catch (error) {
    console.error("Không thể lưu phiên đăng nhập:", error);
    showAuthMessage(
      "Không thể lưu phiên đăng nhập trên trình duyệt này.",
      true,
    );
  }
});
