// server.js - FoodBridge web server + database
//
//   1. Sends our pages (HTML, CSS, JS, images) from the "public" folder
//   2. Answers 4 requests from our JavaScript and saves/reads the SQL database:
//        POST /api/signup      create an account
//        POST /api/login       check email + password
//        POST /api/donations   save a new donation
//        GET  /api/donations   list all donations
//
// 
// Everything here is built into Node.js (version 22.13 or newer), so there is nothing to install.

const http = require("http");                     // makes the web server
const fs = require("fs");                         // reads files
const path = require("path");                     // joins folder and file names
const crypto = require("crypto");                 // scrambles (hashes) passwords
const { DatabaseSync } = require("node:sqlite");  // the SQL database

const PORT = 3000;
const PUBLIC_FOLDER = path.join(__dirname, "public");
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;


// 1. Open the database and create the tables 
const database = new DatabaseSync(path.join(__dirname, "database", "foodbridge.db"));
database.exec(fs.readFileSync(path.join(__dirname, "database", "schema.sql"), "utf8"));


//  2. Helpers 

// Sends an answer to our JavaScript as JSON (text the browser turns back into an object)
function sendJSON(response, statusCode, data) {
  response.writeHead(statusCode, { "Content-Type": "application/json" });
  response.end(JSON.stringify(data));
}

// The data from fetch() arrives in small pieces ("chunks"). We join them,
// then JSON.parse turns the text into an object.
function readJSON(request, whenFinished) {
  let bodyText = "";
  request.on("data", function (chunk) {
    bodyText += chunk;
  });
  request.on("end", function () {
    let data = {};
    try {
      data = JSON.parse(bodyText);
    } catch (error) {
      data = {};                                  // not valid JSON: treat it as empty
    }
    whenFinished(data);
  });
}

// Tells the browser what kind of file it is receiving
const fileTypes = {
  ".html": "text/html",
  ".css": "text/css",
  ".js": "text/javascript",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg"
};

// Sends a page, picture, CSS or JS file from the public folder
function sendFile(response, urlPath) {
  let filePath = path.join(PUBLIC_FOLDER, urlPath);
  if (urlPath === "/") {
    filePath = path.join(PUBLIC_FOLDER, "index.html");
  }

  // Security: never send files from outside the public folder
  if (!filePath.startsWith(PUBLIC_FOLDER)) {
    response.writeHead(404);
    response.end("Page not found");
  } else {
    fs.readFile(filePath, function (error, fileData) {
      if (error) {
        response.writeHead(404, { "Content-Type": "text/plain" });
        response.end("Page not found");
      } else {
        response.writeHead(200, { "Content-Type": fileTypes[path.extname(filePath)] || "application/octet-stream" });
        response.end(fileData);
      }
    });
  }
}


// ---------- 3. The server ----------
const server = http.createServer(function (request, response) {
  const urlPath = decodeURIComponent(request.url.split("?")[0]);

  // --- SIGN UP ---
  if (request.method === "POST" && urlPath === "/api/signup") {
    readJSON(request, function (data) {
      const email = String(data.email || "").trim().toLowerCase();
      const roles = ["donor", "recipient", "volunteer"];

      // The ? marks are filled in safely by the database (stops SQL injection)
      const existingUser = database.prepare("SELECT id FROM users WHERE email = ?").get(email);

      if (!roles.includes(data.role) || !data.fullName || !data.orgName || !emailPattern.test(email) || !data.password) {
        sendJSON(response, 400, { error: "Please fill in every field with a valid email." });
      } else if (existingUser) {
        sendJSON(response, 409, { error: "An account with this email already exists. Please log in." });
      } else {
        // Password hashing: a random "salt" is mixed with the password, then scrypt scrambles it.
        // We save "salt:scrambledPassword". The real password is never saved.
        const salt = crypto.randomBytes(16).toString("hex");
        const passwordHash = salt + ":" + crypto.scryptSync(String(data.password), salt, 64).toString("hex");

        const result = database
          .prepare("INSERT INTO users (role, full_name, org_name, email, password_hash) VALUES (?, ?, ?, ?, ?)")
          .run(data.role, String(data.fullName).trim(), String(data.orgName).trim(), email, passwordHash);

        sendJSON(response, 201, {
          user: { id: Number(result.lastInsertRowid), role: data.role, fullName: data.fullName, orgName: data.orgName, email: email }
        });
      }
    });

  // --- LOG IN ---
  } else if (request.method === "POST" && urlPath === "/api/login") {
    readJSON(request, function (data) {
      const email = String(data.email || "").trim().toLowerCase();
      const user = database.prepare("SELECT * FROM users WHERE email = ?").get(email);

      // Scramble the typed password with the SAME salt, then compare it with the saved one
      let passwordMatches = false;
      if (user) {
        const salt = user.password_hash.split(":")[0];
        const typedHash = salt + ":" + crypto.scryptSync(String(data.password || ""), salt, 64).toString("hex");
        passwordMatches = typedHash === user.password_hash;
      }

      if (passwordMatches) {
        sendJSON(response, 200, {
          user: { id: user.id, role: user.role, fullName: user.full_name, orgName: user.org_name, email: user.email }
        });
      } else {
        sendJSON(response, 401, { error: "Email or password is incorrect." });
      }
    });

  // --- SAVE A NEW DONATION ---
  } else if (request.method === "POST" && urlPath === "/api/donations") {
    readJSON(request, function (data) {
      if (!data.donorId || !data.foodItem || !data.quantity || !data.pickupBy || !data.address) {
        sendJSON(response, 400, { error: "Please fill in every field." });
      } else {
        database
          .prepare("INSERT INTO donations (donor_id, food_item, quantity, pickup_by, pickup_address) VALUES (?, ?, ?, ?, ?)")
          .run(Number(data.donorId), String(data.foodItem).trim(), String(data.quantity).trim(), String(data.pickupBy), String(data.address).trim());
        sendJSON(response, 201, { message: "Donation saved" });
      }
    });

  // --- LIST ALL DONATIONS (newest first), with the donor's organization name ---
  } else if (request.method === "GET" && urlPath === "/api/donations") {
    const donations = database.prepare(
      "SELECT donations.*, users.org_name FROM donations " +
      "JOIN users ON donations.donor_id = users.id " +
      "ORDER BY donations.id DESC"
    ).all();
    sendJSON(response, 200, donations);

  // --- anything else: a page or file ---
  } else {
    sendFile(response, urlPath);
  }
});

server.listen(PORT, function () {
  console.log("FoodBridge is running at http://localhost:" + PORT);
});