const express = require("express");
const fs = require("fs");

const app = express();
app.use(express.json());

const LICENSE_FILE = "./licenses.json";

function loadLicenses() {
  if (!fs.existsSync(LICENSE_FILE)) {
    fs.writeFileSync(LICENSE_FILE, JSON.stringify({}));
  }
  return JSON.parse(fs.readFileSync(LICENSE_FILE));
}

function saveLicenses(data) {
  fs.writeFileSync(LICENSE_FILE, JSON.stringify(data, null, 2));
}

// VERIFY LICENSE (BOT SIDE)
app.post("/verify", (req, res) => {
  const { licenseKey, deviceId } = req.body;
  const licenses = loadLicenses();

  if (!licenses[licenseKey]) {
    return res.status(403).json({ status: "DENIED", reason: "INVALID_LICENSE" });
  }

  const lic = licenses[licenseKey];

  if (lic.expiry && Date.now() > lic.expiry) {
    return res.status(403).json({ status: "DENIED", reason: "EXPIRED" });
  }

  if (!lic.deviceId) {
    lic.deviceId = deviceId;
    saveLicenses(licenses);
  } else if (lic.deviceId !== deviceId) {
    return res
      .status(403)
      .json({ status: "DENIED", reason: "DEVICE_MISMATCH" });
  }

  res.json({ status: "OK", expiry: lic.expiry });
});

// CREATE LICENSE (ADMIN)
app.post("/create", (req, res) => {
  const { days } = req.body;
  const licenses = loadLicenses();

  const key =
    "MONARCH-" + Math.random().toString(36).substring(2, 10).toUpperCase();

  const expiry = days ? Date.now() + days * 86400000 : null;

  licenses[key] = {
    expiry,
    deviceId: null,
    created: Date.now(),
  };

  saveLicenses(licenses);

  res.json({ licenseKey: key, expiry });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () =>
  console.log("✅ MONARCH License Server running on port " + PORT)
);
// deploy refresh
