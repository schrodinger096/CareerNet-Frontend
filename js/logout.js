// CareerNet Logout Handler
document.addEventListener("DOMContentLoaded", () => {
  const logoutButtons = document.querySelectorAll(".logout-btn");
  
  logoutButtons.forEach(button => {
    button.addEventListener("click", (e) => {
      e.preventDefault();
      
      // Confirm logout
      if (confirm("Are you sure you want to log out?")) {
        logout();
      }
    });
  });
});
