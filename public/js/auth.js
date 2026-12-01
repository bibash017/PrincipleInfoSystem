// auth.js - used by signup.html and login.html
// Sends the form to server.js, which saves / checks the account in the SQL database.
// The logged-in user is remembered in localStorage (stays saved until you click Log Out).

document.addEventListener("DOMContentLoaded", function () {

  const signupForm = document.getElementById("signup-form");   // only on signup.html
  const loginForm = document.getElementById("login-form");     // only on login.html
  const messageBox = document.getElementById("form-message");
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  // Remembers who is logged in, then opens the right page for their role
  function startSession(user) {
    localStorage.setItem("foodbridgeCurrentUser", JSON.stringify(user));

    if (user.role === "donor") {
      window.location.href = "donor-dashboard.html";
    } else {
      window.location.href = "find-food.html";
    }
  }

  // Already logged in on this browser? Skip the form and go straight in.
  const savedUser = JSON.parse(localStorage.getItem("foodbridgeCurrentUser"));
  if (savedUser) {
    startSession(savedUser);
  }

  // Sends data to the server and handles the answer.
  // "async" lets us use "await": wait for the server before going on.
  async function sendToServer(address, formData) {
    try {
      const response = await fetch(address, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData)                // object -> text
      });
      const answer = await response.json();          // text -> object

      if (response.ok) {
        startSession(answer.user);
      } else {
        messageBox.textContent = answer.error;        // e.g. "Email or password is incorrect."
      }
    } catch (error) {
      messageBox.textContent = "Can't reach the server. Is node server.js running?";
    }
  }


  // ----- SIGN UP -----
  if (signupForm) {
    signupForm.addEventListener("submit", function (event) {
      event.preventDefault();          // stop the page from reloading

      const email = document.getElementById("email").value.trim();

      if (!emailPattern.test(email)) {
        messageBox.textContent = "Please enter a valid email address, e.g. name@example.com.";
      } else {
        sendToServer("/api/signup", {
          role: document.getElementById("role").value,
          fullName: document.getElementById("full-name").value.trim(),
          orgName: document.getElementById("org-name").value.trim(),
          email: email,
          password: document.getElementById("password").value
        });
      }
    });
  }


  // ----- LOG IN -----
  if (loginForm) {
    loginForm.addEventListener("submit", function (event) {
      event.preventDefault();

      const email = document.getElementById("email").value.trim();

      if (!emailPattern.test(email)) {
        messageBox.textContent = "Please enter a valid email address, e.g. name@example.com.";
      } else {
        sendToServer("/api/login", {
          email: email,
          password: document.getElementById("password").value
        });
      }
    });
  }

});
