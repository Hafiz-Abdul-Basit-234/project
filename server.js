require("dotenv").config();

const app = require("./index");
const connectDB = require("./config/db");
const createAdmin = require("./services/admin.service");

(async () => {
  try {
    await connectDB();
    await createAdmin();

    const port = process.env.PORT || 4000;

    app.listen(port, () => {
      console.log(`ChatDukan server running on port ${port}`);
    });
  } catch (error) {
    console.error("Startup failed:", error.message);
    process.exit(1);
  }
})();
