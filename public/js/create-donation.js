// create-donation.js - sends a new donation to server.js, which saves it in the
// SQL database, then goes back to the dashboard.

document.addEventListener("DOMContentLoaded", function () {

  // Log Out: forget who is logged in (the link then opens index.html)
  document.getElementById("logout").addEventListener("click", function () {
    localStorage.removeItem("foodbridgeCurrentUser");
  });

  const donationForm = document.getElementById("donation-form");

  donationForm.addEventListener("submit", async function (event) {
    event.preventDefault();          // stop the page from reloading

    // who is logged in (saved by auth.js when they logged in or signed up)
    const currentUser = JSON.parse(localStorage.getItem("foodbridgeCurrentUser"));

    if (!currentUser) {
      alert("Please log in first.");
      window.location.href = "login.html";
    } else {
      // one donation = one object
      const newDonation = {
        donorId: currentUser.id,                                     // links it to this user
        foodItem: document.getElementById("food-item").value.trim(),
        quantity: document.getElementById("quantity").value.trim(),
        pickupBy: document.getElementById("pickup-by").value,        // e.g. "2026-11-24T16:00"
        address: document.getElementById("address").value.trim()
      };

      try {
        await fetch("/api/donations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(newDonation)
        });
        window.location.href = "donor-dashboard.html";
      } catch (error) {
        alert("Can't reach the server. Is node server.js running?");
      }
    }
  });

});
