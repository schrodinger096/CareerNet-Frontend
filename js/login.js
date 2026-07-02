// CareerNet Login

document.addEventListener("DOMContentLoaded", () => {

  const loginForm = document.getElementById("login-form");

  const loginError = document.getElementById("login-error");

  loginForm.addEventListener("submit", async function(e) {

      e.preventDefault();

      const email = document.getElementById("email").value.trim();

      const password = document.getElementById("password").value.trim();

      if (loginError) {
          loginError.style.display = "none";
          loginError.innerHTML = "";
      }

      try {

          const data = await apiRequest(
              "/auth/login",
              "POST",
              {
                  email,
                  password
              },
              false
          );

          const normalizedRole = String(data.role || "").toUpperCase();

          saveSession(data.token, normalizedRole);

          // Redirect based on backend role

          switch(normalizedRole){

              case "ADMIN":

                  window.location.href = "admin/dashboard.html";

                  break;

              case "CUSTOMER":

                  window.location.href = "customer/dashboard.html";

                  break;

              case "WORKER":

                  window.location.href = "worker/dashboard.html";

                  break;

              default:

                  alert("Unknown Role");

          }

      }

      catch(error){

          loginError.style.display="block";

          loginError.innerHTML=error.message;

      }

  });

});