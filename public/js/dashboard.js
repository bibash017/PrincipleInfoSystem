// dashboard.js - gets this donor's donations from the database (through server.js)
// and adds them to the top of the "Recent donations" table

document.addEventListener("DOMContentLoaded", async function () {

  // Log Out: forget who is logged in (the link then opens index.html)
  document.getElementById("logout").addEventListener("click", function () {
    localStorage.removeItem("foodbridgeCurrentUser");
  });

  const tableBody = document.getElementById("donation-rows");
  const currentUser = JSON.parse(localStorage.getItem("foodbridgeCurrentUser"));

  // Makes one table cell. textContent shows the text as plain text only,
  // so nothing typed into the form can ever run as code (XSS-safe).
  function makeCell(row, text) {
    const cell = document.createElement("td");
    cell.textContent = text;
    row.appendChild(cell);
  }

  if (currentUser) {
    try {
      const response = await fetch("/api/donations");      // ask the server for all donations
      const allDonations = await response.json();          // text -> array of objects

      // keep only the donations this donor posted
      const myDonations = allDonations.filter(donation => donation.donor_id === currentUser.id);

      // the server sends newest first, so we go through them backwards and prepend each one
      myDonations.reverse().forEach(function (donation) {
        const row = document.createElement("tr");

        makeCell(row, donation.food_item);
        row.firstChild.className = "food-name";          // bold, like the other rows
        makeCell(row, "Not claimed yet");
        makeCell(row, donation.quantity);
        // turn "2026-11-24T16:00" into something easier to read, e.g. "Nov 24, 4:00 p.m."
        makeCell(row, new Date(donation.pickup_by).toLocaleString("en-CA", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }));

        // status badge
        const statusCell = document.createElement("td");
        const badge = document.createElement("span");
        badge.className = "badge available";
        badge.textContent = donation.status;
        statusCell.appendChild(badge);
        row.appendChild(statusCell);

        // action button
        const actionCell = document.createElement("td");
        const button = document.createElement("button");
        button.type = "button";
        button.className = "table-btn";
        button.textContent = "Edit";
        actionCell.appendChild(button);
        row.appendChild(actionCell);

        tableBody.prepend(row);                           // put it at the TOP of the table
      });
    } catch (error) {
      console.log("Can't reach the server. Is node server.js running?");
    }
  }

});
