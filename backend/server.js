const app = require('./src/app');
const https = require("https");
const fs = require("fs");

const PORT = process.env.PORT || 4000;

if (process.env.ENABLE_HTTPS === "true") {
  const keyPath = process.env.SSL_KEY_PATH;
  const certPath = process.env.SSL_CERT_PATH;
  if (!keyPath || !certPath) {
    throw new Error("SSL_KEY_PATH and SSL_CERT_PATH are required when ENABLE_HTTPS=true");
  }
  const options = {
    key: fs.readFileSync(keyPath),
    cert: fs.readFileSync(certPath),
  };
  https.createServer(options, app).listen(PORT, "0.0.0.0", () => {
    console.log(`Secure server running on https://0.0.0.0:${PORT}`);
  });
} else {
  app.listen(PORT, '127.0.0.1', () => {
    console.log(`Server running on http://127.0.0.1:${PORT}`);
  });
}
