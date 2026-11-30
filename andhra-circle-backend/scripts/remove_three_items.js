const mongoose = require("mongoose");
const path = require("path");
const fs = require("fs");
require("dotenv").config({ path: path.join(__dirname, "../.env") });

const { invalidateFeedCache } = require("../controllers/feedController");

async function removeThree() {
  console.log("Connecting to MongoDB Atlas cluster...");
  await mongoose.connect(process.env.MONGO_URI);

  const dbsToClean = ["andhra-circle", "test"];
  const collectionsToCheck = ["labprograms", "paper", "notes", "syllabuses", "usermaterials"];

  for (const dbName of dbsToClean) {
    console.log(`\nChecking database: [${dbName}]`);
    const db = mongoose.connection.client.db(dbName);

    for (const colName of collectionsToCheck) {
      const col = db.collection(colName);
      const query = {
        $or: [
          { _id: new mongoose.Types.ObjectId("6af35090416c5924b7cc34aa") },
          { _id: new mongoose.Types.ObjectId("6a71b4ae01e0ae25cf1e065f") },
          { _id: new mongoose.Types.ObjectId("6a4916b6fb3764beca996f8f") },
          { _id: new mongoose.Types.ObjectId("6a491638fb3764beca996f8e") },
          { title: { $regex: /nagasai/i } },
          { title: { $regex: /^ai$/i } },
          { subjectCode: "CSS206" },
          { title: { $regex: /Data Structures Through C\/C\+\+ Laboratory Manual/i } }
        ]
      };

      const matchedDocs = await col.find(query).toArray();
      for (const doc of matchedDocs) {
        console.log(`  Deleting: [${dbName}].[${colName}] -> _id=${doc._id}, title="${doc.title}"`);
        const fileRel = doc.pdfUrl || doc.fileUrl;
        if (fileRel) {
          const possiblePaths = [
            path.join(__dirname, "..", fileRel.replace(/^\//, "")),
            path.join(__dirname, "..", "uploads", path.basename(fileRel)),
            path.join(__dirname, "..", "..", "uploads", path.basename(fileRel))
          ];
          for (const p of possiblePaths) {
            if (fs.existsSync(p)) {
              try { fs.unlinkSync(p); } catch (e) {}
            }
          }
        }
        await col.deleteOne({ _id: doc._id });
      }
    }
  }

  if (typeof invalidateFeedCache === "function") {
    invalidateFeedCache();
  }

  await mongoose.disconnect();
  console.log("\nPurge complete!");
}

removeThree().catch((err) => {
  console.error("Removal failed:", err);
  process.exit(1);
});
