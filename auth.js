const authForm = document.getElementById("authForm");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const authError = document.getElementById("authError");

authForm.addEventListener("submit", (event) => {
  event.preventDefault();

  if (!authForm.reportValidity()) {
    return;
  }

  const user = { email: emailInput.value.trim() };
  try {
    localStorage.setItem("user", JSON.stringify(user));
    window.location.replace("index.html");
  } catch (error) {
    console.error("Không thể lưu phiên đăng nhập:", error);
    authError.textContent = "Không thể lưu phiên đăng nhập trên trình duyệt này.";
    authError.hidden = false;
  }
});
