const mongoose = require("mongoose");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "../.env") });

const LabProgram = require("../models/LabProgram");
const Paper = require("../models/paper");
const { invalidateFeedCache } = require("../controllers/feedController");

async function removeThree() {
  console.log("Connecting to MongoDB Atlas...");
  await mongoose.connect(process.env.MONGO_URI, { dbName: process.env.DB_NAME || "test" });

  const targetIds = {
    dsLab: "6af35090416c5924b7cc34aa",
    aiLab: "6a71b4ae01e0ae25cf1e065f",
    nagasaiPaper: "6a4916b6fb3764beca996f8f",
  };

  console.log("\nDeleting Item 1 (Data Structures Through C/c++ Laboratory Manual):");
  const res1 = await LabProgram.findByIdAndDelete(targetIds.dsLab);
  console.log("  Deleted LabProgram:", res1 ? `${res1.title} (${res1._id})` : "Not found");

  console.log("\nDeleting Item 2 (Ai - CSS206):");
  const res2 = await LabProgram.findByIdAndDelete(targetIds.aiLab);
  console.log("  Deleted LabProgram:", res2 ? `${res2.title} (${res2._id})` : "Not found");

  console.log("\nDeleting Item 3 (Nagasai - ME Sem 3-1):");
  const res3 = await Paper.findByIdAndDelete(targetIds.nagasaiPaper);
  console.log("  Deleted Paper:", res3 ? `${res3.title} (${res3._id})` : "Not found");

  console.log("\nInvalidating Feed Cache...");
  if (typeof invalidateFeedCache === "function") {
    invalidateFeedCache();
    console.log("  Feed cache invalidated.");
  }

  await mongoose.disconnect();
  console.log("\nCompleted successfully!");
}

removeThree().catch((err) => {
  console.error("Removal failed:", err);
  process.exit(1);
});
