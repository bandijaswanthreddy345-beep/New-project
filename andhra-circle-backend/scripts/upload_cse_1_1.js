const mongoose = require("mongoose");
const fs = require("fs");
const path = require("path");
const { PDFDocument } = require("pdf-lib");

require("dotenv").config({ path: path.join(__dirname, "../.env") });

const Note = require("../models/note");
const LabProgram = require("../models/LabProgram");
const { invalidateFeedCache } = require("../controllers/feedController");

const SOURCE_BASE = "C:\\Users\\B Keerthi\\Downloads\\cse notes\\1-1";
const BACKEND_UPLOADS = path.join(__dirname, "../uploads");
const ROOT_UPLOADS = path.join(__dirname, "../../uploads");

function copyFileSafe(srcPath, destName) {
  if (!fs.existsSync(srcPath)) {
    throw new Error(`Source file does not exist: ${srcPath}`);
  }

  [BACKEND_UPLOADS, ROOT_UPLOADS].forEach((dir) => {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const dest = path.join(dir, destName);
    fs.copyFileSync(srcPath, dest);
  });

  const size = fs.statSync(path.join(BACKEND_UPLOADS, destName)).size;
  console.log(`  [COPIED] -> ${destName} (${(size / 1024).toFixed(1)} KB)`);
  return `/uploads/${destName}`;
}

async function mergePdfs(pdfPaths, destName) {
  const mergedPdf = await PDFDocument.create();
  for (const p of pdfPaths) {
    if (!fs.existsSync(p)) {
      throw new Error(`PDF to merge does not exist: ${p}`);
    }
    const bytes = fs.readFileSync(p);
    const pdf = await PDFDocument.load(bytes);
    const pages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
    pages.forEach((page) => mergedPdf.addPage(page));
  }
  const mergedBytes = await mergedPdf.save();

  [BACKEND_UPLOADS, ROOT_UPLOADS].forEach((dir) => {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const dest = path.join(dir, destName);
    fs.writeFileSync(dest, mergedBytes);
  });

  console.log(
    `  [MERGED] -> ${destName} (${(mergedBytes.length / 1024).toFixed(1)} KB, from ${pdfPaths.length} files)`
  );
  return `/uploads/${destName}`;
}

async function uploadCse1_1() {
  console.log("==================================================");
  console.log("STARTING CSE 1-1 CURRICULUM INGESTION");
  console.log("Separate Notes (Theory) & Lab Programs (Labs)");
  console.log(`Source: ${SOURCE_BASE}`);
  console.log("==================================================");

  if (!fs.existsSync(SOURCE_BASE)) {
    throw new Error(`Directory not found: ${SOURCE_BASE}`);
  }

  await mongoose.connect(process.env.MONGO_URI);
  console.log("Connected to MongoDB Atlas cluster!\n");

  const notesToInsert = [];
  const labsToInsert = [];

  // =========================================================================
  // 1. 23A10501 Introduction to Programming (Theory)
  // =========================================================================
  console.log("1. Processing Theory: 23A10501 Introduction to Programming");
  const itDir = path.join(SOURCE_BASE, "23A10501 Introduction to Programming");
  const itFiles = [
    { file: "Unit_1_Introduction_to_Programming_and_Problem_Solving.pdf", title: "Unit 1: Introduction to Programming and Problem Solving", dest: "CSE_1-1_23A10501_Unit1_Introduction_to_Programming.pdf" },
    { file: "Unit_2_Control_Structures.pdf", title: "Unit 2: Control Structures", dest: "CSE_1-1_23A10501_Unit2_Control_Structures.pdf" },
    { file: "Unit_3_Arrays_and_Strings.pdf", title: "Unit 3: Arrays and Strings", dest: "CSE_1-1_23A10501_Unit3_Arrays_and_Strings.pdf" },
    { file: "Unit_4_Pointers_and_User_Defined_Data_Types.pdf", title: "Unit 4: Pointers and User Defined Data Types", dest: "CSE_1-1_23A10501_Unit4_Pointers_and_User_Defined_Data_Types.pdf" },
    { file: "Unit_5_Functions_and_File_Handling.pdf", title: "Unit 5: Functions and File Handling", dest: "CSE_1-1_23A10501_Unit5_Functions_and_File_Handling.pdf" },
  ];

  const itSources = [];
  const itUrls = [];
  for (const f of itFiles) {
    const src = path.join(itDir, f.file);
    itSources.push(src);
    itUrls.push(copyFileSafe(src, f.dest));
    copyFileSafe(src, f.file);
  }
  const itMergedUrl = await mergePdfs(itSources, "CSE_1-1_23A10501_Introduction_to_Programming_Complete_Notes.pdf");

  notesToInsert.push({
    title: "Introduction to Programming",
    branch: "CSE",
    semester: "1-1",
    regulation: "R23",
    subject: "Introduction to Programming",
    subjectCode: "23A10501",
    description: "Complete lecture notes covering Introduction to Programming & Problem Solving, Control Structures, Arrays & Strings, Pointers & User-Defined Data Types, and Functions & File Handling for CSE 1-1.",
    credits: "3",
    module1: itFiles[0].title,
    module2: itFiles[1].title,
    module3: itFiles[2].title,
    module4: itFiles[3].title,
    module5: itFiles[4].title,
    module1Pdf: itUrls[0],
    module2Pdf: itUrls[1],
    module3Pdf: itUrls[2],
    module4Pdf: itUrls[3],
    module5Pdf: itUrls[4],
    pdfUrl: itMergedUrl,
    imageUrl: "",
    likes: 0,
    views: 0,
    downloads: 0,
  });
  console.log("  [PREPARED] 23A10501 Introduction to Programming Note\n");

  // =========================================================================
  // 2. 23A10502 Computer Programming Lab (Lab Program)
  // =========================================================================
  console.log("2. Processing Lab: 23A10502 Computer Programming Lab");
  const cpLabDir = path.join(SOURCE_BASE, "23A10502 Computer Programming Lab");
  const cpLabSrc = path.join(cpLabDir, "C_Programming_Lab_Programs_and_Output.pdf");
  const cpLabUrl = copyFileSafe(cpLabSrc, "CSE_1-1_23A10502_Computer_Programming_Lab_Manual.pdf");
  copyFileSafe(cpLabSrc, "C_Programming_Lab_Programs_and_Output.pdf");

  labsToInsert.push({
    title: "Computer Programming Lab Manual & Programs",
    branch: "CSE",
    semester: "1-1",
    regulation: "R23",
    subject: "Computer Programming Lab",
    subjectCode: "23A10502",
    description: "Complete laboratory manual, C programming practice exercises, flowchart implementations, algorithm implementations, syntax guides, and executed output records for Computer Programming Lab (23A10502) under JNTU R23 Curriculum for CSE 1-1 semester.",
    pdfUrl: cpLabUrl,
    likes: 0,
    views: 0,
    downloads: 0,
  });
  console.log("  [PREPARED] 23A10502 Computer Programming Lab\n");

  // =========================================================================
  // 3. 23A11301 Basic Civil & Mechanical Engineering Part-A (Theory)
  // =========================================================================
  console.log("3. Processing Theory: 23A11301 Basic Civil & Mechanical Engineering (Part-A: Civil)");
  const bcDir = path.join(SOURCE_BASE, "23A11301 Basic Civil & Mechanical Engineering part-A");
  const bcFiles = [
    { file: "Unit_1_Basics_of_Civil_Engineering_23A01201T.pdf", title: "Unit 1: Basics of Civil Engineering", dest: "CSE_1-1_23A11301_PartA_Unit1_Basics_of_Civil_Engineering.pdf" },
    { file: "Unit_2_Surveying_23A01201T.pdf", title: "Unit 2: Surveying", dest: "CSE_1-1_23A11301_PartA_Unit2_Surveying.pdf" },
    { file: "Unit_3_Transportation_Water_Environmental_23A01201T.pdf", title: "Unit 3: Transportation, Water Resources & Environmental Engineering", dest: "CSE_1-1_23A11301_PartA_Unit3_Transportation_Water_Environmental.pdf" }
  ];

  const bcSources = [];
  const bcUrls = [];
  for (const f of bcFiles) {
    const src = path.join(bcDir, f.file);
    bcSources.push(src);
    bcUrls.push(copyFileSafe(src, f.dest));
    copyFileSafe(src, f.file);
  }
  const bcMergedUrl = await mergePdfs(bcSources, "CSE_1-1_23A11301_Basic_Civil_Engineering_PartA_Complete_Notes.pdf");

  notesToInsert.push({
    title: "Basic Civil and Mechanical Engineering (Part-A: Civil Engineering)",
    branch: "CSE",
    semester: "1-1",
    regulation: "R23",
    subject: "Basic Civil and Mechanical Engineering (Part-A)",
    subjectCode: "23A11301",
    description: "JNTUA R23 Basic Civil Engineering (Part-A) complete lecture notes covering Basics of Civil Engineering, Surveying principles & modern instruments, and Transportation, Water Resources & Environmental Engineering for CSE 1-1.",
    credits: "1.5",
    module1: bcFiles[0].title,
    module2: bcFiles[1].title,
    module3: bcFiles[2].title,
    module4: "",
    module5: "",
    module1Pdf: bcUrls[0],
    module2Pdf: bcUrls[1],
    module3Pdf: bcUrls[2],
    module4Pdf: "",
    module5Pdf: "",
    pdfUrl: bcMergedUrl,
    imageUrl: "",
    likes: 0,
    views: 0,
    downloads: 0,
  });
  console.log("  [PREPARED] 23A11301 Basic Civil Engineering Part-A Note\n");

  // =========================================================================
  // 4. 23A11301 Basic Civil & Mechanical Engineering Part-B (Theory)
  // =========================================================================
  console.log("4. Processing Theory: 23A11301 Basic Civil & Mechanical Engineering (Part-B: Mechanical)");
  const bmDir = path.join(SOURCE_BASE, "23A11301 Basic Civil & Mechanical Engineering part-B");
  const bmFiles = [
    { file: "Unit_1_Intro_Mechanical_Engg_and_Materials.pdf", title: "Unit 1: Introduction to Mechanical Engineering and Materials", dest: "CSE_1-1_23A11301_PartB_Unit1_Intro_Mechanical_Engg_and_Materials.pdf" },
    { file: "Unit_2_Manufacturing_and_Thermal_Engg.pdf", title: "Unit 2: Manufacturing Processes and Thermal Engineering", dest: "CSE_1-1_23A11301_PartB_Unit2_Manufacturing_and_Thermal_Engg.pdf" },
    { file: "Unit_3_Power_Plants_Transmission_Robotics.pdf", title: "Unit 3: Power Plants, Mechanical Transmission and Robotics", dest: "CSE_1-1_23A11301_PartB_Unit3_Power_Plants_Transmission_Robotics.pdf" }
  ];

  const bmSources = [];
  const bmUrls = [];
  for (const f of bmFiles) {
    const src = path.join(bmDir, f.file);
    bmSources.push(src);
    bmUrls.push(copyFileSafe(src, f.dest));
    copyFileSafe(src, f.file);
  }
  const bmMergedUrl = await mergePdfs(bmSources, "CSE_1-1_23A11301_Basic_Mechanical_Engineering_PartB_Complete_Notes.pdf");

  notesToInsert.push({
    title: "Basic Civil and Mechanical Engineering (Part-B: Mechanical Engineering)",
    branch: "CSE",
    semester: "1-1",
    regulation: "R23",
    subject: "Basic Civil and Mechanical Engineering (Part-B)",
    subjectCode: "23A11301",
    description: "JNTUA R23 Basic Mechanical Engineering (Part-B) comprehensive lecture notes covering Introduction to Mechanical Engineering & Materials, Manufacturing Processes & Thermal Engineering, and Power Plants, Transmission & Robotics for CSE 1-1.",
    credits: "1.5",
    module1: bmFiles[0].title,
    module2: bmFiles[1].title,
    module3: bmFiles[2].title,
    module4: "",
    module5: "",
    module1Pdf: bmUrls[0],
    module2Pdf: bmUrls[1],
    module3Pdf: bmUrls[2],
    module4Pdf: "",
    module5Pdf: "",
    pdfUrl: bmMergedUrl,
    imageUrl: "",
    likes: 0,
    views: 0,
    downloads: 0,
  });
  console.log("  [PREPARED] 23A11301 Basic Mechanical Engineering Part-B Note\n");

  // =========================================================================
  // 5. 23A15101 Linear Algebra & Calculus (Theory)
  // =========================================================================
  console.log("5. Processing Theory: 23A15101 Linear Algebra & Calculus");
  const lacDir = path.join(SOURCE_BASE, "23A15101 Linear Algebra & Calculus(3)");
  const lacFiles = [
    { file: "LAC_Unit_I_Matrices_Handwritten_Notes.pdf", title: "Unit 1: Matrices & System of Linear Equations", dest: "CSE_1-1_23A15101_Unit1_Matrices_Handwritten_Notes.pdf" },
    { file: "LAC_Unit_II_Eigenvalues_Handwritten_Notes.pdf", title: "Unit 2: Eigenvalues, Eigenvectors & Cayley-Hamilton Theorem", dest: "CSE_1-1_23A15101_Unit2_Eigenvalues_Handwritten_Notes.pdf" },
    { file: "LAC_Unit_III_Mean_Value_Theorems_Handwritten_Notes.pdf", title: "Unit 3: Mean Value Theorems & Single Variable Calculus", dest: "CSE_1-1_23A15101_Unit3_Mean_Value_Theorems_Handwritten_Notes.pdf" },
    { file: "LAC_Unit_IV_Partial_Differentiation_Handwritten_Notes.pdf", title: "Unit 4: Partial Differentiation & Multivariable Calculus", dest: "CSE_1-1_23A15101_Unit4_Partial_Differentiation_Handwritten_Notes.pdf" },
    { file: "LAC_Unit_V_Multiple_Integrals_Handwritten_Notes.pdf", title: "Unit 5: Multiple Integrals & Beta-Gamma Functions", dest: "CSE_1-1_23A15101_Unit5_Multiple_Integrals_Handwritten_Notes.pdf" },
  ];

  const lacSources = [];
  const lacUrls = [];
  for (const f of lacFiles) {
    const src = path.join(lacDir, f.file);
    lacSources.push(src);
    lacUrls.push(copyFileSafe(src, f.dest));
    copyFileSafe(src, f.file);
  }
  const lacMergedUrl = await mergePdfs(lacSources, "CSE_1-1_23A15101_Linear_Algebra_and_Calculus_Complete_Notes.pdf");

  notesToInsert.push({
    title: "Linear Algebra & Calculus",
    branch: "CSE",
    semester: "1-1",
    regulation: "R23",
    subject: "Linear Algebra & Calculus",
    subjectCode: "23A15101",
    description: "Complete handwritten lecture notes covering Matrices & System of Linear Equations, Eigenvalues & Eigenvectors, Mean Value Theorems, Partial Differentiation, and Multiple Integrals for CSE 1-1.",
    credits: "3",
    module1: lacFiles[0].title,
    module2: lacFiles[1].title,
    module3: lacFiles[2].title,
    module4: lacFiles[3].title,
    module5: lacFiles[4].title,
    module1Pdf: lacUrls[0],
    module2Pdf: lacUrls[1],
    module3Pdf: lacUrls[2],
    module4Pdf: lacUrls[3],
    module5Pdf: lacUrls[4],
    pdfUrl: lacMergedUrl,
    hasHandwritten: true,
    imageUrl: "",
    likes: 0,
    views: 0,
    downloads: 0,
  });
  console.log("  [PREPARED] 23A15101 Linear Algebra & Calculus Note\n");

  // =========================================================================
  // 6. 23A15301 Chemistry (Theory)
  // =========================================================================
  console.log("6. Processing Theory: 23A15301 Engineering Chemistry");
  const chemDir = path.join(SOURCE_BASE, "23A15301 Chemistry (3)");
  const chemFiles = [
    { file: "Unit_1_Structure_and_Bonding_Models.pdf", title: "Unit 1: Structure and Bonding Models", dest: "CSE_1-1_23A15301_Unit1_Structure_and_Bonding_Models.pdf" },
    { file: "Unit_2_Modern_Engineering_Materials.pdf", title: "Unit 2: Modern Engineering Materials", dest: "CSE_1-1_23A15301_Unit2_Modern_Engineering_Materials.pdf" },
    { file: "Unit_3_Electrochemistry.pdf", title: "Unit 3: Electrochemistry and Applications", dest: "CSE_1-1_23A15301_Unit3_Electrochemistry.pdf" },
    { file: "Unit_4_Polymer_Chemistry.pdf", title: "Unit 4: Polymer Chemistry", dest: "CSE_1-1_23A15301_Unit4_Polymer_Chemistry.pdf" },
    { file: "Unit_5_Instrumental_Methods.pdf", title: "Unit 5: Instrumental Methods and Applications", dest: "CSE_1-1_23A15301_Unit5_Instrumental_Methods.pdf" },
  ];

  const chemSources = [];
  const chemUrls = [];
  for (const f of chemFiles) {
    const src = path.join(chemDir, f.file);
    chemSources.push(src);
    chemUrls.push(copyFileSafe(src, f.dest));
    copyFileSafe(src, f.file);
  }
  const chemMergedUrl = await mergePdfs(chemSources, "CSE_1-1_23A15301_Engineering_Chemistry_Complete_Notes.pdf");

  notesToInsert.push({
    title: "Engineering Chemistry",
    branch: "CSE",
    semester: "1-1",
    regulation: "R23",
    subject: "Engineering Chemistry",
    subjectCode: "23A15301",
    description: "Complete lecture notes covering Structure and Bonding Models, Modern Engineering Materials, Electrochemistry, Polymer Chemistry, and Instrumental Methods for CSE 1-1.",
    credits: "3",
    module1: chemFiles[0].title,
    module2: chemFiles[1].title,
    module3: chemFiles[2].title,
    module4: chemFiles[3].title,
    module5: chemFiles[4].title,
    module1Pdf: chemUrls[0],
    module2Pdf: chemUrls[1],
    module3Pdf: chemUrls[2],
    module4Pdf: chemUrls[3],
    module5Pdf: chemUrls[4],
    pdfUrl: chemMergedUrl,
    imageUrl: "",
    likes: 0,
    views: 0,
    downloads: 0,
  });
  console.log("  [PREPARED] 23A15301 Engineering Chemistry Note\n");

  // =========================================================================
  // 7. 23A15302 Chemistry Lab (Lab Program)
  // =========================================================================
  console.log("7. Processing Lab: 23A15302 Engineering Chemistry Lab");
  const chemLabDir = path.join(SOURCE_BASE, "23A15302 Chemistry Lab");
  const chemLabSrc = path.join(chemLabDir, "Chemistry_Lab_Handwritten_Record.pdf");
  const chemLabUrl = copyFileSafe(chemLabSrc, "CSE_1-1_23A15302_Chemistry_Lab_Record_and_Manual.pdf");
  copyFileSafe(chemLabSrc, "Chemistry_Lab_Handwritten_Record.pdf");

  labsToInsert.push({
    title: "Engineering Chemistry Lab Record & Manual",
    branch: "CSE",
    semester: "1-1",
    regulation: "R23",
    subject: "Engineering Chemistry Lab",
    subjectCode: "23A15302",
    description: "Complete handwritten observation records, titration experiment calculations, pH meter & conductometry experiments, instrumentation diagrams, and viva preparation questions for Engineering Chemistry Laboratory (23A15302) under JNTU R23 Curriculum for CSE 1-1 semester.",
    pdfUrl: chemLabUrl,
    likes: 0,
    views: 0,
    downloads: 0,
  });
  console.log("  [PREPARED] 23A15302 Engineering Chemistry Lab\n");

  // =========================================================================
  // DATABASE INSERTION (Across both databases: andhra-circle and test)
  // =========================================================================
  const dbs = ["andhra-circle", "test"];
  for (const dbName of dbs) {
    console.log(`\n========================================`);
    console.log(`INSERTING INTO DATABASE: [${dbName}]`);
    console.log(`========================================`);

    const db = mongoose.connection.client.db(dbName);
    const noteCol = db.collection("notes");
    const labCol = db.collection("labprograms");

    // Clean existing CSE 1-1 notes & labs if any
    const delNotes = await noteCol.deleteMany({ branch: "CSE", semester: "1-1" });
    const delLabs = await labCol.deleteMany({ branch: "CSE", semester: "1-1" });
    console.log(`  Cleaned: ${delNotes.deletedCount} notes, ${delLabs.deletedCount} labs from [${dbName}]`);

    // Insert Notes
    const now = new Date();
    const formattedNotes = notesToInsert.map((n) => ({
      ...n,
      deletedAt: null,
      deletedBy: null,
      createdAt: now,
      updatedAt: now,
      __v: 0,
    }));
    const noteRes = await noteCol.insertMany(formattedNotes);
    console.log(`  Inserted ${noteRes.insertedCount} Notes into [${dbName}].notes`);

    // Insert Labs
    const formattedLabs = labsToInsert.map((l) => ({
      ...l,
      deletedAt: null,
      deletedBy: null,
      createdAt: now,
      updatedAt: now,
      __v: 0,
    }));
    const labRes = await labCol.insertMany(formattedLabs);
    console.log(`  Inserted ${labRes.insertedCount} Lab Programs into [${dbName}].labprograms`);
  }

  // =========================================================================
  // CACHE INVALIDATION
  // =========================================================================
  console.log("\nInvalidating feed cache...");
  if (typeof invalidateFeedCache === "function") {
    invalidateFeedCache();
    console.log("  Feed cache invalidated successfully!");
  }

  await mongoose.disconnect();
  console.log("\n==================================================");
  console.log("CSE 1-1 INGESTION COMPLETE!");
  console.log(`Notes (Theory): ${notesToInsert.length} documents`);
  console.log(`Labs (Practical): ${labsToInsert.length} documents`);
  console.log("==================================================");
}

uploadCse1_1().catch((err) => {
  console.error("Upload CSE 1-1 Failed:", err);
  process.exit(1);
});
