// CareerNet Register

document.addEventListener("DOMContentLoaded", () => {

  let selectedRole = "CUSTOMER";

  const roleOptions = document.querySelectorAll(".role-option");

  roleOptions.forEach(option => {

      option.addEventListener("click", () => {

          roleOptions.forEach(opt => opt.classList.remove("active"));

          option.classList.add("active");

          selectedRole = option.dataset.role.toUpperCase();

      });

  });

  const registerForm = document.getElementById("register-form");
  const registerError = document.getElementById("register-error");

  registerForm.addEventListener("submit", async function (e) {

      e.preventDefault();

      registerError.style.display = "none";

      const name = document.getElementById("name").value.trim();
      const phone = document.getElementById("phone").value.trim();
      const email = document.getElementById("email").value.trim();
      const password = document.getElementById("password").value.trim();

      if (!name || !phone || !email || !password) {

          registerError.style.display = "block";
          registerError.innerHTML = "Please fill all fields.";

          return;
      }

      try {

          await apiRequest(
              "/auth/register",
              "POST",
              {
                  name: name,
                  email: email,
                  phone: phone,
                  password: password,
                  role: selectedRole
              },
              false
          );

          alert("Registration Successful!");

          window.location.href = "login.html";

      }

      catch (error) {

          registerError.style.display = "block";
          registerError.innerHTML = error.message;

      }

  });

});