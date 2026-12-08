const authForm = document.getElementById("authForm");
let emailInput = document.getElementById("email");
let passwordInput = document.getElementById("password");

authForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const newUser = {
    email: emailInput.value.trim(),
    password: passwordInput.value.trim(),
  };
  localStorage.setItem("user", JSON.stringify(newUser));

  emailInput.value = "";
  passwordInput.value = "";
});
