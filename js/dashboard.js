// CareerNet Global Dashboard UI Utilities
document.addEventListener("DOMContentLoaded", async () => {
  const currentUser = await fetchCurrentUser();
  if (!currentUser) return;

  // Populate user data across widgets
  const namePlaceholders = document.querySelectorAll(".user-name-placeholder");
  namePlaceholders.forEach(el => {
    el.textContent = currentUser.name;
  });

  const emailPlaceholders = document.querySelectorAll(".user-email-placeholder");
  emailPlaceholders.forEach(el => {
    el.textContent = currentUser.email;
  });

  const avatarPlaceholders = document.querySelectorAll(".user-avatar-placeholder");
  avatarPlaceholders.forEach(el => {
    if (currentUser.profilePic) {
      el.src = currentUser.profilePic;
    }
  });

  // Role badge updates
  const rolePlaceholders = document.querySelectorAll(".user-role-placeholder");
  rolePlaceholders.forEach(el => {
    el.textContent = currentUser.role;
  });
  
  // Highlight active link in sidebar
  const currentPath = window.location.pathname;
  const sidebarLinks = document.querySelectorAll(".sidebar-link");
  sidebarLinks.forEach(link => {
    const hrefAttr = link.getAttribute("href");
    if (hrefAttr && currentPath.includes(hrefAttr.replace("../", ""))) {
      link.classList.add("active");
    } else {
      link.classList.remove("active");
    }
  });
});
