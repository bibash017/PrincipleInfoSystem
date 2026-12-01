// find-food.js - gets the donations from the database (through server.js)
// and shows the available ones as cards above the example cards

document.addEventListener("DOMContentLoaded", async function () {

  // Log Out: forget who is logged in (the link then opens index.html)
  document.getElementById("logout").addEventListener("click", function () {
    localStorage.removeItem("foodbridgeCurrentUser");
  });

  const listingArea = document.getElementById("new-listings");

  try {
    const response = await fetch("/api/donations");        // ask the server for all donations
    const allDonations = await response.json();            // text -> array of objects

    // only show donations that are still available
    const availableDonations = allDonations.filter(donation => donation.status === "Available");

    availableDonations.forEach(function (donation) {
      // <article class="listing"> ... </article>, the same as the example cards
      const card = document.createElement("article");
      card.className = "listing";

      const title = document.createElement("h3");
      title.textContent = donation.food_item;            // textContent = plain text only (XSS-safe)

      const place = document.createElement("p");
      place.textContent = donation.org_name + " · " + donation.pickup_address;

      const details = document.createElement("p");
      const pickupTime = new Date(donation.pickup_by).toLocaleString("en-CA", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
      details.textContent = donation.quantity + " available · Pickup by " + pickupTime;

      card.appendChild(title);
      card.appendChild(place);
      card.appendChild(details);

      listingArea.appendChild(card);                      // already newest first
    });
  } catch (error) {
    console.log("Can't reach the server. Is node server.js running?");
  }

});
