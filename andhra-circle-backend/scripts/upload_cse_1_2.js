const mongoose = require("mongoose");
const fs = require("fs");
const path = require("path");
const { PDFDocument } = require("pdf-lib");

require("dotenv").config({ path: path.join(__dirname, "../.env") });

const { invalidateFeedCache } = require("../controllers/feedController");

const SOURCE_BASE = "C:\\Users\\B Keerthi\\Downloads\\cse notes\\1-2";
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

async function uploadCse1_2() {
  console.log("==================================================");
  console.log("STARTING CSE 1-2 CURRICULUM INGESTION");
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
  // 1. 23A20302 Engineering Graphics (Theory)
  // =========================================================================
  console.log("1. Processing Theory: 23A20302 Engineering Graphics");
  const egDir = path.join(SOURCE_BASE, "23A20302 Engineering Graphics");
  const egFiles = [
    { file: "Unit_1_Drawing_Basics_Curves_Scales.pdf", title: "Unit 1: Drawing Basics, Curves & Scales", dest: "CSE_1-2_23A20302_Unit1_Drawing_Basics_Curves_Scales.pdf" },
    { file: "Unit_2_Orthographic_Projections_Points_Lines_Planes.pdf", title: "Unit 2: Orthographic Projections of Points, Lines & Planes", dest: "CSE_1-2_23A20302_Unit2_Orthographic_Projections.pdf" },
    { file: "Unit_3_Projections_of_Solids.pdf", title: "Unit 3: Projections of Solids", dest: "CSE_1-2_23A20302_Unit3_Projections_of_Solids.pdf" },
    { file: "Unit_4_Sections_and_Development_of_Surfaces.pdf", title: "Unit 4: Sections and Development of Surfaces", dest: "CSE_1-2_23A20302_Unit4_Sections_and_Development.pdf" },
    { file: "Unit_5_Conversion_of_Views.pdf", title: "Unit 5: Conversion of Views", dest: "CSE_1-2_23A20302_Unit5_Conversion_of_Views.pdf" },
  ];

  const egSources = [];
  const egUrls = [];
  for (const f of egFiles) {
    const src = path.join(egDir, f.file);
    egSources.push(src);
    egUrls.push(copyFileSafe(src, f.dest));
    copyFileSafe(src, f.file);
  }
  const egMergedUrl = await mergePdfs(egSources, "CSE_1-2_23A20302_Engineering_Graphics_Complete_Notes.pdf");

  notesToInsert.push({
    title: "Engineering Graphics",
    branch: "CSE",
    semester: "1-2",
    regulation: "R23",
    subject: "Engineering Graphics",
    subjectCode: "23A20302",
    description: "Complete lecture notes covering Drawing Basics, Curves & Scales, Orthographic Projections, Projections of Solids, Sections & Development of Surfaces, and Conversion of Views for CSE 1-2.",
    credits: "3",
    module1: egFiles[0].title,
    module2: egFiles[1].title,
    module3: egFiles[2].title,
    module4: egFiles[3].title,
    module5: egFiles[4].title,
    module1Pdf: egUrls[0],
    module2Pdf: egUrls[1],
    module3Pdf: egUrls[2],
    module4Pdf: egUrls[3],
    module5Pdf: egUrls[4],
    pdfUrl: egMergedUrl,
    imageUrl: "",
    likes: 0,
    views: 0,
    downloads: 0,
  });
  console.log("  [PREPARED] 23A20302 Engineering Graphics Note\n");

  // =========================================================================
  // 2. 23A20501 Data Structures (Theory)
  // =========================================================================
  console.log("2. Processing Theory: 23A20501 Data Structures");
  const dsDir = path.join(SOURCE_BASE, "23A20501 Data Structures");
  const dsFiles = [
    { file: "Unit_1_Linear_Data_Structures_Searching_Sorting.pdf", title: "Unit 1: Linear Data Structures, Searching & Sorting", dest: "CSE_1-2_23A20501_Unit1_Linear_Data_Structures.pdf" },
    { file: "Unit_2_Linked_Lists.pdf", title: "Unit 2: Linked Lists", dest: "CSE_1-2_23A20501_Unit2_Linked_Lists.pdf" },
    { file: "Unit_3_Stacks.pdf", title: "Unit 3: Stacks", dest: "CSE_1-2_23A20501_Unit3_Stacks.pdf" },
    { file: "Unit_4_Queues_and_Deques.pdf", title: "Unit 4: Queues and Deques", dest: "CSE_1-2_23A20501_Unit4_Queues_and_Deques.pdf" },
    { file: "Unit_5_Trees_and_Hashing.pdf", title: "Unit 5: Trees and Hashing", dest: "CSE_1-2_23A20501_Unit5_Trees_and_Hashing.pdf" },
  ];

  const dsSources = [];
  const dsUrls = [];
  for (const f of dsFiles) {
    const src = path.join(dsDir, f.file);
    dsSources.push(src);
    dsUrls.push(copyFileSafe(src, f.dest));
    copyFileSafe(src, f.file);
  }
  const dsMergedUrl = await mergePdfs(dsSources, "CSE_1-2_23A20501_Data_Structures_Complete_Notes.pdf");

  notesToInsert.push({
    title: "Data Structures",
    branch: "CSE",
    semester: "1-2",
    regulation: "R23",
    subject: "Data Structures",
    subjectCode: "23A20501",
    description: "Complete lecture notes covering Linear Data Structures, Searching & Sorting, Linked Lists, Stacks, Queues & Deques, and Trees & Hashing for CSE 1-2.",
    credits: "3",
    module1: dsFiles[0].title,
    module2: dsFiles[1].title,
    module3: dsFiles[2].title,
    module4: dsFiles[3].title,
    module5: dsFiles[4].title,
    module1Pdf: dsUrls[0],
    module2Pdf: dsUrls[1],
    module3Pdf: dsUrls[2],
    module4Pdf: dsUrls[3],
    module5Pdf: dsUrls[4],
    pdfUrl: dsMergedUrl,
    imageUrl: "",
    likes: 0,
    views: 0,
    downloads: 0,
  });
  console.log("  [PREPARED] 23A20501 Data Structures Note\n");

  // =========================================================================
  // 3. 23A20503 Data Structures - Lab (Lab Program)
  // =========================================================================
  console.log("3. Processing Lab: 23A20503 Data Structures Lab");
  const dsLabDir = path.join(SOURCE_BASE, "23A20503  Data Structures -Lab");
  const dsLabSrc = path.join(dsLabDir, "Data_Structures_Lab_Programs.pdf");
  const dsLabUrl = copyFileSafe(dsLabSrc, "CSE_1-2_23A20503_Data_Structures_Lab_Manual.pdf");
  copyFileSafe(dsLabSrc, "Data_Structures_Lab_Programs.pdf");

  labsToInsert.push({
    title: "Data Structures Lab Programs",
    branch: "CSE",
    semester: "1-2",
    regulation: "R23",
    subject: "Data Structures Lab",
    subjectCode: "23A20503",
    description: "Complete laboratory manual and C programs covering Searching, Sorting, Linked Lists, Stacks, Queues, Trees, and Hashing for Data Structures Lab (23A20503) under JNTU R23 Curriculum for CSE 1-2 semester.",
    pdfUrl: dsLabUrl,
    likes: 0,
    views: 0,
    downloads: 0,
  });
  console.log("  [PREPARED] 23A20503 Data Structures Lab\n");

  // =========================================================================
  // 4. 23A22401 Basic Electrical and Electronics Engineering Part-A (Theory)
  // =========================================================================
  console.log("4. Processing Theory: 23A22401 BEEE (Part-A: Electrical Engineering)");
  const beeeADir = path.join(SOURCE_BASE, "23A22401 Basic Electrical and Electronics Engineering part-A");
  const beeeAFiles = [
    { file: "BEEE_Unit1_DC_and_AC_Circuits.pdf", title: "Unit 1: DC and AC Circuits", dest: "CSE_1-2_23A22401_PartA_Unit1_DC_and_AC_Circuits.pdf" },
    { file: "BEEE_Unit2_Machines_and_Measuring_Instruments.pdf", title: "Unit 2: Machines and Measuring Instruments", dest: "CSE_1-2_23A22401_PartA_Unit2_Machines_and_Measuring_Instruments.pdf" },
    { file: "BEEE_Unit3_Energy_Resources_Bill_and_Safety.pdf", title: "Unit 3: Energy Resources, Electricity Bill & Safety Measures", dest: "CSE_1-2_23A22401_PartA_Unit3_Energy_Resources_Bill_and_Safety.pdf" },
  ];

  const beeeASources = [];
  const beeeAUrls = [];
  for (const f of beeeAFiles) {
    const src = path.join(beeeADir, f.file);
    beeeASources.push(src);
    beeeAUrls.push(copyFileSafe(src, f.dest));
    copyFileSafe(src, f.file);
  }
  const beeeAMergedUrl = await mergePdfs(beeeASources, "CSE_1-2_23A22401_BEEE_PartA_Complete_Notes.pdf");

  notesToInsert.push({
    title: "Basic Electrical and Electronics Engineering (Part-A: Electrical)",
    branch: "CSE",
    semester: "1-2",
    regulation: "R23",
    subject: "Basic Electrical and Electronics Engineering (Part-A)",
    subjectCode: "23A22401",
    description: "Complete lecture notes for BEEE Part-A (Basic Electrical Engineering) covering DC & AC Circuits, Electrical Machines & Measuring Instruments, and Energy Resources, Electricity Bill & Safety Measures for CSE 1-2.",
    credits: "1.5",
    module1: beeeAFiles[0].title,
    module2: beeeAFiles[1].title,
    module3: beeeAFiles[2].title,
    module4: "",
    module5: "",
    module1Pdf: beeeAUrls[0],
    module2Pdf: beeeAUrls[1],
    module3Pdf: beeeAUrls[2],
    module4Pdf: "",
    module5Pdf: "",
    pdfUrl: beeeAMergedUrl,
    imageUrl: "",
    likes: 0,
    views: 0,
    downloads: 0,
  });
  console.log("  [PREPARED] 23A22401 BEEE Part-A Note\n");

  // =========================================================================
  // 5. 23A22401 Basic Electrical and Electronics Engineering Part-B (Theory)
  // =========================================================================
  console.log("5. Processing Theory: 23A22401 BEEE (Part-B: Electronics Engineering)");
  const beeeBDir = path.join(SOURCE_BASE, "23A22401 Basic Electrical and Electronics Engineering part-B");
  const beeeBFiles = [
    { file: "Unit_I_Semiconductor_Devices.pdf", title: "Unit 1: Semiconductor Devices", dest: "CSE_1-2_23A22401_PartB_Unit1_Semiconductor_Devices.pdf" },
    { file: "Unit_II_Basic_Electronic_Circuits_and_Instrumentation.pdf", title: "Unit 2: Basic Electronic Circuits and Instrumentation", dest: "CSE_1-2_23A22401_PartB_Unit2_Basic_Electronic_Circuits.pdf" },
    { file: "Unit_III_Digital_Electronics.pdf", title: "Unit 3: Digital Electronics", dest: "CSE_1-2_23A22401_PartB_Unit3_Digital_Electronics.pdf" },
  ];

  const beeeBSources = [];
  const beeeBUrls = [];
  for (const f of beeeBFiles) {
    const src = path.join(beeeBDir, f.file);
    beeeBSources.push(src);
    beeeBUrls.push(copyFileSafe(src, f.dest));
    copyFileSafe(src, f.file);
  }
  const beeeBMergedUrl = await mergePdfs(beeeBSources, "CSE_1-2_23A22401_BEEE_PartB_Complete_Notes.pdf");

  notesToInsert.push({
    title: "Basic Electrical and Electronics Engineering (Part-B: Electronics)",
    branch: "CSE",
    semester: "1-2",
    regulation: "R23",
    subject: "Basic Electrical and Electronics Engineering (Part-B)",
    subjectCode: "23A22401",
    description: "Complete lecture notes for BEEE Part-B (Basic Electronics Engineering) covering Semiconductor Devices, Basic Electronic Circuits & Instrumentation, and Digital Electronics for CSE 1-2.",
    credits: "1.5",
    module1: beeeBFiles[0].title,
    module2: beeeBFiles[1].title,
    module3: beeeBFiles[2].title,
    module4: "",
    module5: "",
    module1Pdf: beeeBUrls[0],
    module2Pdf: beeeBUrls[1],
    module3Pdf: beeeBUrls[2],
    module4Pdf: "",
    module5Pdf: "",
    pdfUrl: beeeBMergedUrl,
    imageUrl: "",
    likes: 0,
    views: 0,
    downloads: 0,
  });
  console.log("  [PREPARED] 23A22401 BEEE Part-B Note\n");

  // =========================================================================
  // 6. 23A22402 Electrical and Electronics Engineering Workshop (Lab Program)
  // =========================================================================
  console.log("6. Processing Lab: 23A22402 Electrical and Electronics Engineering Workshop");
  const eeeLabDir = path.join(SOURCE_BASE, "23A22402 Electrical and Electronics Engineering Workshop");
  const eeeLabSrc = path.join(eeeLabDir, "EEE_and_Electronics_Lab_Record.pdf");
  const eeeLabUrl = copyFileSafe(eeeLabSrc, "CSE_1-2_23A22402_EEE_Workshop_Lab_Record.pdf");
  copyFileSafe(eeeLabSrc, "EEE_and_Electronics_Lab_Record.pdf");

  labsToInsert.push({
    title: "Electrical and Electronics Engineering Workshop Lab Record",
    branch: "CSE",
    semester: "1-2",
    regulation: "R23",
    subject: "Electrical and Electronics Engineering Workshop",
    subjectCode: "23A22402",
    description: "Complete laboratory record and practical experiments for Electrical and Electronics Engineering Workshop (23A22402) under JNTU R23 Curriculum for CSE 1-2 semester.",
    pdfUrl: eeeLabUrl,
    likes: 0,
    views: 0,
    downloads: 0,
  });
  console.log("  [PREPARED] 23A22402 EEE Workshop Lab\n");

  // =========================================================================
  // 7. 23A25101 Differential Equations and Vector Calculus (Theory)
  // =========================================================================
  console.log("7. Processing Theory: 23A25101 Differential Equations and Vector Calculus");
  const devcDir = path.join(SOURCE_BASE, "23A25101 Differential Equations and Vector Calculus");
  const devcFiles = [
    { file: "DEVC_Unit1_FirstOrder_ODE (6).pdf", title: "Unit 1: Differential Equations of First Order and First Degree", dest: "CSE_1-2_23A25101_Unit1_FirstOrder_ODE.pdf" },
    { file: "DEVC_Unit2_Higher_Order_ODE (3).pdf", title: "Unit 2: Linear Differential Equations of Higher Order", dest: "CSE_1-2_23A25101_Unit2_Higher_Order_ODE.pdf" },
    { file: "DEVC_Unit3_PDE (3).pdf", title: "Unit 3: Partial Differential Equations", dest: "CSE_1-2_23A25101_Unit3_PDE.pdf" },
    { file: "DEVC_Unit4_Vector_Differentiation (3).pdf", title: "Unit 4: Vector Differentiation", dest: "CSE_1-2_23A25101_Unit4_Vector_Differentiation.pdf" },
    { file: "DEVC_Unit5_Vector_Integration (3).pdf", title: "Unit 5: Vector Integration", dest: "CSE_1-2_23A25101_Unit5_Vector_Integration.pdf" },
  ];

  const devcSources = [];
  const devcUrls = [];
  for (const f of devcFiles) {
    const src = path.join(devcDir, f.file);
    devcSources.push(src);
    devcUrls.push(copyFileSafe(src, f.dest));
  }
  const devcMergedUrl = await mergePdfs(devcSources, "CSE_1-2_23A25101_Differential_Equations_and_Vector_Calculus_Complete_Notes.pdf");

  notesToInsert.push({
    title: "Differential Equations and Vector Calculus",
    branch: "CSE",
    semester: "1-2",
    regulation: "R23",
    subject: "Differential Equations and Vector Calculus",
    subjectCode: "23A25101",
    description: "Complete lecture notes covering First-Order ODEs, Higher-Order Linear ODEs, Partial Differential Equations, Vector Differentiation, and Vector Integration for CSE 1-2.",
    credits: "3",
    module1: devcFiles[0].title,
    module2: devcFiles[1].title,
    module3: devcFiles[2].title,
    module4: devcFiles[3].title,
    module5: devcFiles[4].title,
    module1Pdf: devcUrls[0],
    module2Pdf: devcUrls[1],
    module3Pdf: devcUrls[2],
    module4Pdf: devcUrls[3],
    module5Pdf: devcUrls[4],
    pdfUrl: devcMergedUrl,
    imageUrl: "",
    likes: 0,
    views: 0,
    downloads: 0,
  });
  console.log("  [PREPARED] 23A25101 Differential Equations and Vector Calculus Note\n");

  // =========================================================================
  // 8. 23A25201 Engineering Physics (Theory)
  // =========================================================================
  console.log("8. Processing Theory: 23A25201 Engineering Physics");
  const phyDir = path.join(SOURCE_BASE, "23A25201 Engineering Physics");
  const phyFiles = [
    { file: "Unit_I_Wave_Optics.pdf", title: "Unit 1: Wave Optics", dest: "CSE_1-2_23A25201_Unit1_Wave_Optics.pdf" },
    { file: "Unit_II_Crystallography_XRD.pdf", title: "Unit 2: Crystallography & X-Ray Diffraction", dest: "CSE_1-2_23A25201_Unit2_Crystallography_XRD.pdf" },
    { file: "Unit_III_Quantum_Mechanics_Free_Electron_Theory.pdf", title: "Unit 3: Quantum Mechanics & Free Electron Theory", dest: "CSE_1-2_23A25201_Unit3_Quantum_Mechanics.pdf" },
    { file: "Unit_IV_Semiconductors.pdf", title: "Unit 4: Semiconductors", dest: "CSE_1-2_23A25201_Unit4_Semiconductors.pdf" },
    { file: "Unit_v_Dielectric_Magnetic_Materials.pdf", title: "Unit 5: Dielectric and Magnetic Materials", dest: "CSE_1-2_23A25201_Unit5_Dielectric_Magnetic_Materials.pdf" },
  ];

  const phySources = [];
  const phyUrls = [];
  for (const f of phyFiles) {
    const src = path.join(phyDir, f.file);
    phySources.push(src);
    phyUrls.push(copyFileSafe(src, f.dest));
    copyFileSafe(src, f.file);
  }
  const phyMergedUrl = await mergePdfs(phySources, "CSE_1-2_23A25201_Engineering_Physics_Complete_Notes.pdf");

  notesToInsert.push({
    title: "Engineering Physics",
    branch: "CSE",
    semester: "1-2",
    regulation: "R23",
    subject: "Engineering Physics",
    subjectCode: "23A25201",
    description: "Complete lecture notes covering Wave Optics, Crystallography & XRD, Quantum Mechanics & Free Electron Theory, Semiconductors, and Dielectric & Magnetic Materials for CSE 1-2.",
    credits: "3",
    module1: phyFiles[0].title,
    module2: phyFiles[1].title,
    module3: phyFiles[2].title,
    module4: phyFiles[3].title,
    module5: phyFiles[4].title,
    module1Pdf: phyUrls[0],
    module2Pdf: phyUrls[1],
    module3Pdf: phyUrls[2],
    module4Pdf: phyUrls[3],
    module5Pdf: phyUrls[4],
    pdfUrl: phyMergedUrl,
    imageUrl: "",
    likes: 0,
    views: 0,
    downloads: 0,
  });
  console.log("  [PREPARED] 23A25201 Engineering Physics Note\n");

  // =========================================================================
  // 9. 23A25202 Engineering Physics Lab (Lab Program)
  // =========================================================================
  console.log("9. Processing Lab: 23A25202 Engineering Physics Lab");
  const phyLabDir = path.join(SOURCE_BASE, "23A25202 Engineering Physics Lab");
  const phyLabSrc = path.join(phyLabDir, "Engineering_Physics_Lab_Notes.pdf");
  const phyLabUrl = copyFileSafe(phyLabSrc, "CSE_1-2_23A25202_Engineering_Physics_Lab_Manual.pdf");
  copyFileSafe(phyLabSrc, "Engineering_Physics_Lab_Notes.pdf");

  labsToInsert.push({
    title: "Engineering Physics Lab Manual & Notes",
    branch: "CSE",
    semester: "1-2",
    regulation: "R23",
    subject: "Engineering Physics Lab",
    subjectCode: "23A25202",
    description: "Complete laboratory manual, experimental procedures, apparatus details, formulas, and viva notes for Engineering Physics Laboratory (23A25202) under JNTU R23 Curriculum for CSE 1-2 semester.",
    pdfUrl: phyLabUrl,
    likes: 0,
    views: 0,
    downloads: 0,
  });
  console.log("  [PREPARED] 23A25202 Engineering Physics Lab\n");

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

    const delNotes = await noteCol.deleteMany({ branch: "CSE", semester: "1-2" });
    const delLabs = await labCol.deleteMany({ branch: "CSE", semester: "1-2" });
    console.log(`  Cleaned: ${delNotes.deletedCount} notes, ${delLabs.deletedCount} labs from [${dbName}]`);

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
  console.log("CSE 1-2 INGESTION COMPLETE!");
  console.log(`Notes (Theory): ${notesToInsert.length} documents`);
  console.log(`Labs (Practical): ${labsToInsert.length} documents`);
  console.log("==================================================");
}

uploadCse1_2().catch((err) => {
  console.error("Upload CSE 1-2 Failed:", err);
  process.exit(1);
});
