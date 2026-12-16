const storedUser = localStorage.getItem("user");
let currentUser = null;

try {
  currentUser = storedUser ? JSON.parse(storedUser) : null;
} catch (error) {
  console.error("Phiên đăng nhập được lưu không hợp lệ:", error);
}

if (
  !currentUser ||
  typeof currentUser.email !== "string" ||
  !currentUser.email.trim()
) {
  localStorage.removeItem("user");
  window.location.replace("auth.html");
} else {
  const welcomeUser = document.getElementById("textUser");
  if (welcomeUser) {
    welcomeUser.textContent = `Xin chào, ${currentUser.name}`;
  }
}

const logOutUser = document.getElementById("logout");
logOutUser.addEventListener("click", (event) => {
  event.preventDefault();
  localStorage.removeItem("user");
  window.location.replace("auth.html");
});

// Page navigation of id
const pages = Array.from(document.querySelectorAll(".page-content"));
const pageLinks = Array.from(document.querySelectorAll("[data-page-link]"));

function showCurrentPage() {
  const requestedPage = window.location.hash.slice(1);
  const activePage =
    pages.find((page) => page.id === requestedPage) ||
    pages.find((page) => page.id === "order-page");

  pages.forEach((page) => {
    page.hidden = page !== activePage;
  });

  pageLinks.forEach((link) => {
    const isActive = link.dataset.pageLink === activePage.id;
    link.classList.toggle("active", isActive);
    if (isActive) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  });
}

window.addEventListener("hashchange", showCurrentPage);
showCurrentPage();
