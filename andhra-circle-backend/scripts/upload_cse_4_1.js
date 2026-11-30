const mongoose = require("mongoose");
const fs = require("fs");
const path = require("path");
const { PDFDocument } = require("pdf-lib");

require("dotenv").config({ path: path.join(__dirname, "../.env") });

const Note = require("../models/note");
const LabProgram = require("../models/LabProgram");
const { invalidateFeedCache } = require("../controllers/feedController");

const SOURCE_BASE = "C:\\Users\\B Keerthi\\Downloads\\cse notes\\4-1";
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

async function uploadCse4_1() {
  console.log("==================================================");
  console.log("STARTING CSE 4-1 CURRICULUM INGESTION");
  console.log("Separate Notes (Theory) & Lab Programs (Labs)");
  console.log(`Source: ${SOURCE_BASE}`);
  console.log("==================================================");

  if (!fs.existsSync(SOURCE_BASE)) {
    throw new Error(`Directory not found: ${SOURCE_BASE}`);
  }

  await mongoose.connect(process.env.MONGO_URI, {
    dbName: process.env.DB_NAME || "test",
  });
  console.log("Connected to MongoDB successfully!\n");

  console.log("Cleaning any previous CSE 4-1 notes and labs to avoid duplicates...");
  const delNotes = await Note.deleteMany({ branch: "CSE", semester: "4-1" });
  const delLabs = await LabProgram.deleteMany({ branch: "CSE", semester: "4-1" });
  console.log(`  [CLEANUP] Deleted ${delNotes.deletedCount} notes and ${delLabs.deletedCount} lab programs.\n`);

  const createdNotes = [];
  const createdLabs = [];

  // =============================================================
  // SECTION 1: THEORY SUBJECTS (Stored in Note collection)
  // =============================================================

  // -------------------------------------------------------------
  // 1. 23A05701 Deep Learning
  // -------------------------------------------------------------
  console.log("1. Processing Theory: 23A05701 Deep Learning");
  const dlDir = path.join(SOURCE_BASE, "23A05701 Deep Learning");
  const dlFiles = [
    { file: "Deep_Learning_Unit_I_Notes.pdf", mod: "Unit 1: Applied Math, Machine Learning Basics & Deep Feedforward Networks", dest: "CSE_4-1_23A05701_Unit1_Deep_Learning.pdf" },
    { file: "Deep_Learning_Unit_II_Notes.pdf", mod: "Unit 2: Regularization for Deep Learning & Optimization for Training Deep Models", dest: "CSE_4-1_23A05701_Unit2_Deep_Learning.pdf" },
    { file: "Deep_Learning_Unit_III_Notes.pdf", mod: "Unit 3: Convolutional Neural Networks (CNN Architecture, Pooling & Variants)", dest: "CSE_4-1_23A05701_Unit3_Deep_Learning.pdf" },
    { file: "Deep_Learning_Unit_IV_Notes.pdf", mod: "Unit 4: Sequence Modeling & Recurrent Neural Networks (RNN, LSTM & GRU)", dest: "CSE_4-1_23A05701_Unit4_Deep_Learning.pdf" },
    { file: "Deep_Learning_Unit_V_Notes.pdf", mod: "Unit 5: Autoencoders, Generative Adversarial Networks (GANs) & Deep Generative Models", dest: "CSE_4-1_23A05701_Unit5_Deep_Learning.pdf" },
  ];
  const dlSources = [];
  const dlUrls = [];
  for (const f of dlFiles) {
    const src = path.join(dlDir, f.file);
    dlSources.push(src);
    dlUrls.push(copyFileSafe(src, f.dest));
    copyFileSafe(src, f.file);
  }
  const dlMergedUrl = await mergePdfs(dlSources, "CSE_4-1_23A05701_Deep_Learning_Complete_Notes.pdf");
  const dlDoc = await Note.create({
    title: "Deep Learning Notes",
    branch: "CSE",
    semester: "4-1",
    regulation: "R23",
    subject: "Deep Learning",
    subjectCode: "23A05701",
    description: "Complete study material for Deep Learning (23A05701) under JNTU R23 Curriculum for CSE 4-1 semester. Covers Deep Feedforward Networks, Optimization Algorithms (SGD, Adam, RMSProp), Regularization Techniques (Dropout, Batch Normalization), Convolutional Neural Networks (CNNs), Recurrent Neural Networks (RNN, LSTM, GRU), Autoencoders, and Generative Adversarial Networks (GANs).",
    credits: "3",
    module1: dlFiles[0].mod,
    module2: dlFiles[1].mod,
    module3: dlFiles[2].mod,
    module4: dlFiles[3].mod,
    module5: dlFiles[4].mod,
    module1Pdf: dlUrls[0],
    module2Pdf: dlUrls[1],
    module3Pdf: dlUrls[2],
    module4Pdf: dlUrls[3],
    module5Pdf: dlUrls[4],
    pdfUrl: dlMergedUrl,
    downloads: 0,
    views: 0,
    likes: 0,
  });
  createdNotes.push(dlDoc);
  console.log(`  [SAVED NOTE] ${dlDoc.title} (_id: ${dlDoc._id})\n`);

  // -------------------------------------------------------------
  // 2. 23A05702a Software Architecture & Design Patterns (PE-IV)
  // -------------------------------------------------------------
  console.log("2. Processing Theory: 23A05702a Software Architecture & Design Patterns");
  const sadpDir = path.join(SOURCE_BASE, "23A05702a Software Architecture & Design Patterns");
  const sadpFiles = [
    { file: "SADP_Unit1_Handwritten_Notes.pdf", mod: "Unit 1: Introduction to Software Architecture, Architectural Styles & Patterns", dest: "CSE_4-1_23A05702a_Unit1_SADP.pdf" },
    { file: "SADP_Unit2_Handwritten_Notes.pdf", mod: "Unit 2: Quality Attributes, Achieving Qualities & Architectural Tactics", dest: "CSE_4-1_23A05702a_Unit2_SADP.pdf" },
    { file: "SADP_Unit3_Handwritten_Notes.pdf", mod: "Unit 3: Creational & Structural Design Patterns (Factory, Singleton, Adapter, Decorator)", dest: "CSE_4-1_23A05702a_Unit3_SADP.pdf" },
    { file: "SADP_Unit4_Handwritten_Notes.pdf", mod: "Unit 4: Behavioral Design Patterns (Observer, Strategy, Command, Iterator)", dest: "CSE_4-1_23A05702a_Unit4_SADP.pdf" },
    { file: "SADP_Unit5_Handwritten_Notes.pdf", mod: "Unit 5: Documenting Software Architectures, Architecture Evaluation (ATAM) & Case Studies", dest: "CSE_4-1_23A05702a_Unit5_SADP.pdf" },
  ];
  const sadpSources = [];
  const sadpUrls = [];
  for (const f of sadpFiles) {
    const src = path.join(sadpDir, f.file);
    sadpSources.push(src);
    sadpUrls.push(copyFileSafe(src, f.dest));
    copyFileSafe(src, f.file);
  }
  const sadpMergedUrl = await mergePdfs(sadpSources, "CSE_4-1_23A05702a_Software_Architecture_and_Design_Patterns_Complete_Notes.pdf");
  const sadpDoc = await Note.create({
    title: "Software Architecture & Design Patterns Notes",
    branch: "CSE",
    semester: "4-1",
    regulation: "R23",
    subject: "Software Architecture & Design Patterns",
    subjectCode: "23A05702a",
    description: "Complete handwritten notes for Software Architecture & Design Patterns (23A05702a) under JNTU R23 Curriculum for CSE 4-1 semester. Covers Software Architecture Concepts, Quality Attributes & Tactics, Creational & Structural GoF Design Patterns, Behavioral Design Patterns, Architecture Tradeoff Analysis Method (ATAM), and Industry Case Studies.",
    credits: "3",
    module1: sadpFiles[0].mod,
    module2: sadpFiles[1].mod,
    module3: sadpFiles[2].mod,
    module4: sadpFiles[3].mod,
    module5: sadpFiles[4].mod,
    module1Pdf: sadpUrls[0],
    module2Pdf: sadpUrls[1],
    module3Pdf: sadpUrls[2],
    module4Pdf: sadpUrls[3],
    module5Pdf: sadpUrls[4],
    pdfUrl: sadpMergedUrl,
    downloads: 0,
    views: 0,
    likes: 0,
  });
  createdNotes.push(sadpDoc);
  console.log(`  [SAVED NOTE] ${sadpDoc.title} (_id: ${sadpDoc._id})\n`);

  // -------------------------------------------------------------
  // 3. 23A05702b Blockchain Technology (PE-IV)
  // -------------------------------------------------------------
  console.log("3. Processing Theory: 23A05702b Blockchain Technology");
  const btDir = path.join(SOURCE_BASE, "23A05702b Blockchain Technology");
  const btFiles = [
    { file: "Unit_I_Blockchain_Notes.pdf", mod: "Unit 1: Introduction to Blockchain, Distributed Ledgers & Cryptographic Hash Functions", dest: "CSE_4-1_23A05702b_Unit1_Blockchain.pdf" },
    { file: "Unit_II_Blockchain_Notes.pdf", mod: "Unit 2: Consensus Mechanisms (Proof of Work, Proof of Stake, BFT) & Bitcoin Architecture", dest: "CSE_4-1_23A05702b_Unit2_Blockchain.pdf" },
    { file: "Unit_III_Blockchain_Notes.pdf", mod: "Unit 3: Ethereum Blockchain, Smart Contracts, Solidity Programming & EVM", dest: "CSE_4-1_23A05702b_Unit3_Blockchain.pdf" },
    { file: "Unit_IV_Blockchain_Notes.pdf", mod: "Unit 4: Permissioned Blockchains, Hyperledger Fabric Architecture & Chaincode", dest: "CSE_4-1_23A05702b_Unit4_Blockchain.pdf" },
    { file: "Unit_V_Blockchain_Notes.pdf", mod: "Unit 5: Blockchain Use Cases (DeFi, Supply Chain, Healthcare) & Scalability/Security Challenges", dest: "CSE_4-1_23A05702b_Unit5_Blockchain.pdf" },
  ];
  const btSources = [];
  const btUrls = [];
  for (const f of btFiles) {
    const src = path.join(btDir, f.file);
    btSources.push(src);
    btUrls.push(copyFileSafe(src, f.dest));
    copyFileSafe(src, f.file);
  }
  const btMergedUrl = await mergePdfs(btSources, "CSE_4-1_23A05702b_Blockchain_Technology_Complete_Notes.pdf");
  const btDoc = await Note.create({
    title: "Blockchain Technology Notes",
    branch: "CSE",
    semester: "4-1",
    regulation: "R23",
    subject: "Blockchain Technology",
    subjectCode: "23A05702b",
    description: "Complete lecture notes for Blockchain Technology (23A05702b) under JNTU R23 Curriculum for CSE 4-1 semester. Covers Distributed Ledger Technology, Consensus Algorithms (PoW, PoS, PBFT), Bitcoin Network & Cryptographic Wallets, Ethereum Virtual Machine (EVM), Smart Contracts Development using Solidity, Hyperledger Fabric, and Enterprise Decentralized Applications.",
    credits: "3",
    module1: btFiles[0].mod,
    module2: btFiles[1].mod,
    module3: btFiles[2].mod,
    module4: btFiles[3].mod,
    module5: btFiles[4].mod,
    module1Pdf: btUrls[0],
    module2Pdf: btUrls[1],
    module3Pdf: btUrls[2],
    module4Pdf: btUrls[3],
    module5Pdf: btUrls[4],
    pdfUrl: btMergedUrl,
    downloads: 0,
    views: 0,
    likes: 0,
  });
  createdNotes.push(btDoc);
  console.log(`  [SAVED NOTE] ${btDoc.title} (_id: ${btDoc._id})\n`);

  // -------------------------------------------------------------
  // 4. 23A05702c Augmented Reality & Virtual Reality (PE-IV)
  // -------------------------------------------------------------
  console.log("4. Processing Theory: 23A05702c Augmented Reality & Virtual Reality");
  const arvrDir = path.join(SOURCE_BASE, "Augmented Reality &  Virtual Reality");
  const arvrFiles = [
    { file: "AR_VR_Unit1_Notes.pdf", mod: "Unit 1: Introduction to Virtual Reality, Geometry of Virtual Worlds & Input/Output Devices", dest: "CSE_4-1_23A05702c_Unit1_AR_VR.pdf" },
    { file: "AR_VR_Unit2_Notes.pdf", mod: "Unit 2: Light and Optics, Visual Perception & Tracking Systems in Virtual Reality", dest: "CSE_4-1_23A05702c_Unit2_AR_VR.pdf" },
    { file: "AR_VR_Unit3_Notes.pdf", mod: "Unit 3: Augmented Reality Fundamentals, Displays, Spatial Computing & Computer Vision in AR", dest: "CSE_4-1_23A05702c_Unit3_AR_VR.pdf" },
    { file: "AR_VR_Unit4_Notes.pdf", mod: "Unit 4: AR Tracking Mechanisms (Marker-Based, Markerless, SLAM) & Calibration", dest: "CSE_4-1_23A05702c_Unit4_AR_VR.pdf" },
    { file: "AR_VR_Unit5_Notes.pdf", mod: "Unit 5: AR/VR Development Engines (Unity, Unreal), 3D Audio & Industrial Applications", dest: "CSE_4-1_23A05702c_Unit5_AR_VR.pdf" },
  ];
  const arvrSources = [];
  const arvrUrls = [];
  for (const f of arvrFiles) {
    const src = path.join(arvrDir, f.file);
    arvrSources.push(src);
    arvrUrls.push(copyFileSafe(src, f.dest));
    copyFileSafe(src, f.file);
  }
  const arvrMergedUrl = await mergePdfs(arvrSources, "CSE_4-1_23A05702c_Augmented_Reality_and_Virtual_Reality_Complete_Notes.pdf");
  const arvrDoc = await Note.create({
    title: "Augmented Reality & Virtual Reality Notes",
    branch: "CSE",
    semester: "4-1",
    regulation: "R23",
    subject: "Augmented Reality & Virtual Reality",
    subjectCode: "23A05702c",
    description: "Complete study material for Augmented Reality & Virtual Reality (23A05702c) under JNTU R23 Curriculum for CSE 4-1 semester. Covers Virtual Reality Systems, Head-Mounted Displays (HMDs), 6-DoF Tracking & Calibration, Marker-Based & Markerless AR, Simultaneous Localization and Mapping (SLAM), Unity/Unreal XR Toolkits, and Interactive Spatial Audio.",
    credits: "3",
    module1: arvrFiles[0].mod,
    module2: arvrFiles[1].mod,
    module3: arvrFiles[2].mod,
    module4: arvrFiles[3].mod,
    module5: arvrFiles[4].mod,
    module1Pdf: arvrUrls[0],
    module2Pdf: arvrUrls[1],
    module3Pdf: arvrUrls[2],
    module4Pdf: arvrUrls[3],
    module5Pdf: arvrUrls[4],
    pdfUrl: arvrMergedUrl,
    downloads: 0,
    views: 0,
    likes: 0,
  });
  createdNotes.push(arvrDoc);
  console.log(`  [SAVED NOTE] ${arvrDoc.title} (_id: ${arvrDoc._id})\n`);

  // -------------------------------------------------------------
  // 5. 23A05702d Internet of Things (PE-IV)
  // -------------------------------------------------------------
  console.log("5. Processing Theory: 23A05702d Internet of Things");
  const iotDir = path.join(SOURCE_BASE, "23A05702d Internet of Things");
  const iotFiles = [
    { file: "IoT_Unit1_Introduction_to_IoT.pdf", mod: "Unit 1: Introduction to Internet of Things, Architectural Overview & Physical Design", dest: "CSE_4-1_23A05702d_Unit1_IoT.pdf" },
    { file: "IoT_Unit2_Prototyping_IoT_Objects.pdf", mod: "Unit 2: Prototyping IoT Objects, Embedded Platforms (Arduino, Raspberry Pi) & Sensors", dest: "CSE_4-1_23A05702d_Unit2_IoT.pdf" },
    { file: "IoT_Unit3_Architecture_and_Protocols.pdf", mod: "Unit 3: IoT Communication Protocols (MQTT, CoAP, Zigbee, BLE, LoRaWAN) & Networking", dest: "CSE_4-1_23A05702d_Unit3_IoT.pdf" },
    { file: "IoT_Unit4_Device_Discovery_and_Cloud_Services.pdf", mod: "Unit 4: Device Discovery, Cloud Services for IoT, Data Analytics & Security", dest: "CSE_4-1_23A05702d_Unit4_IoT.pdf" },
    { file: "IoT_Unit5_UAV_IoT.pdf", mod: "Unit 5: UAV-Enabled IoT, Smart Cities, Industrial IoT (IIoT) & Case Studies", dest: "CSE_4-1_23A05702d_Unit5_IoT.pdf" },
  ];
  const iotSources = [];
  const iotUrls = [];
  for (const f of iotFiles) {
    const src = path.join(iotDir, f.file);
    iotSources.push(src);
    iotUrls.push(copyFileSafe(src, f.dest));
    copyFileSafe(src, f.file);
  }
  const iotMergedUrl = await mergePdfs(iotSources, "CSE_4-1_23A05702d_Internet_of_Things_Complete_Notes.pdf");
  const iotDoc = await Note.create({
    title: "Internet of Things Notes",
    branch: "CSE",
    semester: "4-1",
    regulation: "R23",
    subject: "Internet of Things",
    subjectCode: "23A05702d",
    description: "Complete lecture notes for Internet of Things (23A05702d) under JNTU R23 Curriculum for CSE 4-1 semester. Covers IoT Conceptual Frameworks, Hardware Interfaces (Raspberry Pi/NodeMCU), Networking Protocols (MQTT, CoAP, IPv6/6LoWPAN, LoRaWAN), Cloud Integration & Analytics (AWS IoT, ThingSpeak), Drone-IoT Integration, and Smart City Implementations.",
    credits: "3",
    module1: iotFiles[0].mod,
    module2: iotFiles[1].mod,
    module3: iotFiles[2].mod,
    module4: iotFiles[3].mod,
    module5: iotFiles[4].mod,
    module1Pdf: iotUrls[0],
    module2Pdf: iotUrls[1],
    module3Pdf: iotUrls[2],
    module4Pdf: iotUrls[3],
    module5Pdf: iotUrls[4],
    pdfUrl: iotMergedUrl,
    downloads: 0,
    views: 0,
    likes: 0,
  });
  createdNotes.push(iotDoc);
  console.log(`  [SAVED NOTE] ${iotDoc.title} (_id: ${iotDoc._id})\n`);

  // -------------------------------------------------------------
  // 6. 23A05703a Agile Methodologies (PE-V)
  // -------------------------------------------------------------
  console.log("6. Processing Theory: 23A05703a Agile Methodologies");
  const agileDir = path.join(SOURCE_BASE, "23A05703a Agile methodologies");
  const agileFiles = [
    { file: "Agile_Unit1_Agile_Methodology.pdf", mod: "Unit 1: Agile Methodology Fundamentals, Agile Manifesto, Principles & Values", dest: "CSE_4-1_23A05703a_Unit1_Agile.pdf" },
    { file: "Agile_Unit2_Agile_Processes.pdf", mod: "Unit 2: Agile Processes (Scrum, Extreme Programming (XP), Kanban & Lean Software)", dest: "CSE_4-1_23A05703a_Unit2_Agile.pdf" },
    { file: "Agile_Unit3_Agility_and_Knowledge_Management.pdf", mod: "Unit 3: Agility and Knowledge Management, Collaboration & Agile Team Dynamics", dest: "CSE_4-1_23A05703a_Unit3_Agile.pdf" },
    { file: "Agile_Unit4_Agility_and_Requirements_Engineering.pdf", mod: "Unit 4: Agility and Requirements Engineering (User Stories, Backlog Management & Sprints)", dest: "CSE_4-1_23A05703a_Unit4_Agile.pdf" },
    { file: "Agile_Unit5_Agility_and_Quality_Assurance.pdf", mod: "Unit 5: Agility and Quality Assurance (TDD, Continuous Testing & Scaled Agile Frameworks)", dest: "CSE_4-1_23A05703a_Unit5_Agile.pdf" },
  ];
  const agileSources = [];
  const agileUrls = [];
  for (const f of agileFiles) {
    const src = path.join(agileDir, f.file);
    agileSources.push(src);
    agileUrls.push(copyFileSafe(src, f.dest));
    copyFileSafe(src, f.file);
  }
  const agileMergedUrl = await mergePdfs(agileSources, "CSE_4-1_23A05703a_Agile_Methodologies_Complete_Notes.pdf");
  const agileDoc = await Note.create({
    title: "Agile Methodologies Notes",
    branch: "CSE",
    semester: "4-1",
    regulation: "R23",
    subject: "Agile Methodologies",
    subjectCode: "23A05703a",
    description: "Complete study material for Agile Methodologies (23A05703a) under JNTU R23 Curriculum for CSE 4-1 semester. Covers Agile Principles and Values, Scrum Framework (Roles, Artifacts, Events), Extreme Programming (XP Practices, Pair Programming), User Story Estimation & Backlog Refinement, Test-Driven Development (TDD), and Scaling Agile (SAFe).",
    credits: "3",
    module1: agileFiles[0].mod,
    module2: agileFiles[1].mod,
    module3: agileFiles[2].mod,
    module4: agileFiles[3].mod,
    module5: agileFiles[4].mod,
    module1Pdf: agileUrls[0],
    module2Pdf: agileUrls[1],
    module3Pdf: agileUrls[2],
    module4Pdf: agileUrls[3],
    module5Pdf: agileUrls[4],
    pdfUrl: agileMergedUrl,
    downloads: 0,
    views: 0,
    likes: 0,
  });
  createdNotes.push(agileDoc);
  console.log(`  [SAVED NOTE] ${agileDoc.title} (_id: ${agileDoc._id})\n`);

  // -------------------------------------------------------------
  // 7. 23A05703b Metaverse (PE-V)
  // -------------------------------------------------------------
  console.log("7. Processing Theory: 23A05703b Metaverse");
  const mvDir = path.join(SOURCE_BASE, "23A05703b Metaverse");
  const mvFiles = [
    { file: "MV_Unit1_Metaverse_Fundamentals.pdf", mod: "Unit 1: Metaverse Fundamentals, Evolution, Architecture & Virtual Worlds", dest: "CSE_4-1_23A05703b_Unit1_Metaverse.pdf" },
    { file: "MV_Unit2_Seven_Layers_and_XR_Technologies.pdf", mod: "Unit 2: The Seven Layers of Metaverse & Extended Reality (XR) Hardware Systems", dest: "CSE_4-1_23A05703b_Unit2_Metaverse.pdf" },
    { file: "MV_Unit3_Enabling_Tech_and_Design_Theories.pdf", mod: "Unit 3: Enabling Technologies (Web3, Digital Twins, AI, 3D Engines & Spatial Computing)", dest: "CSE_4-1_23A05703b_Unit3_Metaverse.pdf" },
    { file: "MV_Unit4_UX_UI_and_Platforms.pdf", mod: "Unit 4: UX/UI Design for Immersive Spaces, Avatars & Major Metaverse Platforms", dest: "CSE_4-1_23A05703b_Unit4_Metaverse.pdf" },
    { file: "MV_Unit5_Applications_Security_and_Challenges.pdf", mod: "Unit 5: Metaverse Applications (Education, Gaming, Commerce), Security, Privacy & Ethics", dest: "CSE_4-1_23A05703b_Unit5_Metaverse.pdf" },
  ];
  const mvSources = [];
  const mvUrls = [];
  for (const f of mvFiles) {
    const src = path.join(mvDir, f.file);
    mvSources.push(src);
    mvUrls.push(copyFileSafe(src, f.dest));
    copyFileSafe(src, f.file);
  }
  const mvMergedUrl = await mergePdfs(mvSources, "CSE_4-1_23A05703b_Metaverse_Complete_Notes.pdf");
  const mvDoc = await Note.create({
    title: "Metaverse Notes",
    branch: "CSE",
    semester: "4-1",
    regulation: "R23",
    subject: "Metaverse",
    subjectCode: "23A05703b",
    description: "Complete lecture notes for Metaverse (23A05703b) under JNTU R23 Curriculum for CSE 4-1 semester. Covers Metaverse Conceptual Architecture, The 7 Layers of Metaverse, XR & Spatial Interfaces, Digital Twins, Web3 & Blockchain Asset Economy (NFTs), Avatars & Spatial UI, and Ethical/Security Considerations in Virtual Societies.",
    credits: "3",
    module1: mvFiles[0].mod,
    module2: mvFiles[1].mod,
    module3: mvFiles[2].mod,
    module4: mvFiles[3].mod,
    module5: mvFiles[4].mod,
    module1Pdf: mvUrls[0],
    module2Pdf: mvUrls[1],
    module3Pdf: mvUrls[2],
    module4Pdf: mvUrls[3],
    module5Pdf: mvUrls[4],
    pdfUrl: mvMergedUrl,
    downloads: 0,
    views: 0,
    likes: 0,
  });
  createdNotes.push(mvDoc);
  console.log(`  [SAVED NOTE] ${mvDoc.title} (_id: ${mvDoc._id})\n`);

  // -------------------------------------------------------------
  // 8. 23A05703c Computer Vision (PE-V)
  // -------------------------------------------------------------
  console.log("8. Processing Theory: 23A05703c Computer Vision");
  const cvDir = path.join(SOURCE_BASE, "23A05703c Computer Vision");
  const cvFiles = [
    { file: "CV_Unit1_Linear_Filters.pdf", mod: "Unit 1: Image Formation, Linear Filters, Convolution & Spatial Domain Processing", dest: "CSE_4-1_23A05703c_Unit1_Computer_Vision.pdf" },
    { file: "CV_Unit2_Edge_Detection.pdf", mod: "Unit 2: Edge Detection (Sobel, Prewitt, Canny) & Boundary Extraction Techniques", dest: "CSE_4-1_23A05703c_Unit2_Computer_Vision.pdf" },
    { file: "CV_Unit3_Texture.pdf", mod: "Unit 3: Texture Representation, Texture Analysis & Feature Extraction (SIFT, SURF, ORB)", dest: "CSE_4-1_23A05703c_Unit3_Computer_Vision.pdf" },
    { file: "CV_Unit4_Segmentation_by_Clustering.pdf", mod: "Unit 4: Image Segmentation by Clustering (k-Means, Mean Shift, Graph Cuts) & Fitting", dest: "CSE_4-1_23A05703c_Unit4_Computer_Vision.pdf" },
    { file: "CV_Unit5_Recognition_by_Relations_between_Templates.pdf", mod: "Unit 5: Object Recognition, Template Matching & Deep Learning in Computer Vision", dest: "CSE_4-1_23A05703c_Unit5_Computer_Vision.pdf" },
  ];
  const cvSources = [];
  const cvUrls = [];
  for (const f of cvFiles) {
    const src = path.join(cvDir, f.file);
    cvSources.push(src);
    cvUrls.push(copyFileSafe(src, f.dest));
    copyFileSafe(src, f.file);
  }
  const cvMergedUrl = await mergePdfs(cvSources, "CSE_4-1_23A05703c_Computer_Vision_Complete_Notes.pdf");
  const cvDoc = await Note.create({
    title: "Computer Vision Notes",
    branch: "CSE",
    semester: "4-1",
    regulation: "R23",
    subject: "Computer Vision",
    subjectCode: "23A05703c",
    description: "Complete study material for Computer Vision (23A05703c) under JNTU R23 Curriculum for CSE 4-1 semester. Covers Geometric Camera Models, Linear Filtering & Image Derivatives, Edge and Corner Detection (Canny, Harris), Local Invariant Features (SIFT, HOG), Image Segmentation Algorithms, and Object Detection/Classification.",
    credits: "3",
    module1: cvFiles[0].mod,
    module2: cvFiles[1].mod,
    module3: cvFiles[2].mod,
    module4: cvFiles[3].mod,
    module5: cvFiles[4].mod,
    module1Pdf: cvUrls[0],
    module2Pdf: cvUrls[1],
    module3Pdf: cvUrls[2],
    module4Pdf: cvUrls[3],
    module5Pdf: cvUrls[4],
    pdfUrl: cvMergedUrl,
    downloads: 0,
    views: 0,
    likes: 0,
  });
  createdNotes.push(cvDoc);
  console.log(`  [SAVED NOTE] ${cvDoc.title} (_id: ${cvDoc._id})\n`);

  // -------------------------------------------------------------
  // 9. 23A05703d Cyber Physical Systems (PE-V)
  // -------------------------------------------------------------
  console.log("9. Processing Theory: 23A05703d Cyber Physical Systems");
  const cpsDir = path.join(SOURCE_BASE, "23A05703d Cyber Physical Systems");
  const cpsFiles = [
    { file: "Cyber_Physical_Systems_Unit1_Handwritten_Notes.pdf", mod: "Unit 1: Introduction to Cyber-Physical Systems (CPS), Architecture & Modeling Continuous Dynamics", dest: "CSE_4-1_23A05703d_Unit1_CPS.pdf" },
    { file: "Cyber_Physical_Systems_Unit2_Handwritten_Notes.pdf", mod: "Unit 2: Discrete Dynamics, State Machines & Hybrid Systems Modeling", dest: "CSE_4-1_23A05703d_Unit2_CPS.pdf" },
    { file: "Cyber_Physical_Systems_Unit3_Handwritten_Notes.pdf", mod: "Unit 3: Composition of State Machines, Concurrent Systems & Communication Fabrics", dest: "CSE_4-1_23A05703d_Unit3_CPS.pdf" },
    { file: "Cyber_Physical_Systems_Unit4_Handwritten_Notes.pdf", mod: "Unit 4: Embedded Processors, Sensors, Actuators & Interfacing in CPS", dest: "CSE_4-1_23A05703d_Unit4_CPS.pdf" },
    { file: "Cyber_Physical_Systems_Unit5_Handwritten_Notes.pdf", mod: "Unit 5: Real-Time Scheduling, Verification, CPS Security & Industrial Applications", dest: "CSE_4-1_23A05703d_Unit5_CPS.pdf" },
  ];
  const cpsSources = [];
  const cpsUrls = [];
  for (const f of cpsFiles) {
    const src = path.join(cpsDir, f.file);
    cpsSources.push(src);
    cpsUrls.push(copyFileSafe(src, f.dest));
    copyFileSafe(src, f.file);
  }
  const cpsMergedUrl = await mergePdfs(cpsSources, "CSE_4-1_23A05703d_Cyber_Physical_Systems_Complete_Notes.pdf");
  const cpsDoc = await Note.create({
    title: "Cyber Physical Systems Notes",
    branch: "CSE",
    semester: "4-1",
    regulation: "R23",
    subject: "Cyber Physical Systems",
    subjectCode: "23A05703d",
    description: "Complete handwritten lecture notes for Cyber Physical Systems (23A05703d) under JNTU R23 Curriculum for CSE 4-1 semester. Covers Cyber-Physical Integration, Modeling Continuous & Discrete Systems, Hybrid Automata, Concurrent State Machine Composition, Sensor-Actuator Interfacing, Real-Time Operating Systems for CPS, and Security & Safety Verification.",
    credits: "3",
    module1: cpsFiles[0].mod,
    module2: cpsFiles[1].mod,
    module3: cpsFiles[2].mod,
    module4: cpsFiles[3].mod,
    module5: cpsFiles[4].mod,
    module1Pdf: cpsUrls[0],
    module2Pdf: cpsUrls[1],
    module3Pdf: cpsUrls[2],
    module4Pdf: cpsUrls[3],
    module5Pdf: cpsUrls[4],
    pdfUrl: cpsMergedUrl,
    downloads: 0,
    views: 0,
    likes: 0,
  });
  createdNotes.push(cpsDoc);
  console.log(`  [SAVED NOTE] ${cpsDoc.title} (_id: ${cpsDoc._id})\n`);

  // -------------------------------------------------------------
  // 10. 23A52701a Business Ethics and Corporate Governance (Humanities Elective)
  // -------------------------------------------------------------
  console.log("10. Processing Theory: 23A52701a Business Ethics and Corporate Governance");
  const begDir = path.join(SOURCE_BASE, "23A52701a Business Ethics and Corporate Governance");
  const begFiles = [
    { file: "BEG_Unit_1_Handwritten_Notes.pdf", mod: "Unit 1: Fundamentals of Business Ethics & Moral Standards", dest: "CSE_4-1_23A52701a_Unit1_Business_Ethics.pdf" },
    { file: "BEG_Unit_2_Handwritten_Notes.pdf", mod: "Unit 2: Ethical Decision Making, Values & Corporate Culture", dest: "CSE_4-1_23A52701a_Unit2_Business_Ethics.pdf" },
    { file: "BEG_Unit_3_Handwritten_Notes.pdf", mod: "Unit 3: Corporate Governance Framework, Global Codes & Indian Regulations", dest: "CSE_4-1_23A52701a_Unit3_Business_Ethics.pdf" },
    { file: "BEG_Unit_4_Handwritten_Notes.pdf", mod: "Unit 4: Board of Directors, Independent Directors & Audit Committees", dest: "CSE_4-1_23A52701a_Unit4_Business_Ethics.pdf" },
    { file: "BEG_Unit_5_Handwritten_Notes.pdf", mod: "Unit 5: Corporate Social Responsibility (CSR), Whistleblowing & Business Sustainability", dest: "CSE_4-1_23A52701a_Unit5_Business_Ethics.pdf" },
  ];
  const begSources = [];
  const begUrls = [];
  for (const f of begFiles) {
    const src = path.join(begDir, f.file);
    begSources.push(src);
    begUrls.push(copyFileSafe(src, f.dest));
    copyFileSafe(src, f.file);
  }
  const begMergedUrl = await mergePdfs(begSources, "CSE_4-1_23A52701a_Business_Ethics_and_Corporate_Governance_Complete_Notes.pdf");
  const begDoc = await Note.create({
    title: "Business Ethics and Corporate Governance Notes",
    branch: "CSE",
    semester: "4-1",
    regulation: "R23",
    subject: "Business Ethics and Corporate Governance",
    subjectCode: "23A52701a",
    description: "Complete handwritten notes for Business Ethics and Corporate Governance (23A52701a) under JNTU R23 Curriculum for CSE 4-1 semester. Covers Moral Philosophies in Commerce, Ethical Decision Models, Corporate Governance Regulatory Structure, Board Oversight & Audit Committees, Whistleblower Protections, and Corporate Social Responsibility (CSR).",
    credits: "3",
    module1: begFiles[0].mod,
    module2: begFiles[1].mod,
    module3: begFiles[2].mod,
    module4: begFiles[3].mod,
    module5: begFiles[4].mod,
    module1Pdf: begUrls[0],
    module2Pdf: begUrls[1],
    module3Pdf: begUrls[2],
    module4Pdf: begUrls[3],
    module5Pdf: begUrls[4],
    pdfUrl: begMergedUrl,
    downloads: 0,
    views: 0,
    likes: 0,
  });
  createdNotes.push(begDoc);
  console.log(`  [SAVED NOTE] ${begDoc.title} (_id: ${begDoc._id})\n`);

  // -------------------------------------------------------------
  // 11. 23A52701b E-Business (Humanities Elective)
  // -------------------------------------------------------------
  console.log("11. Processing Theory: 23A52701b E-Business");
  const ebDir = path.join(SOURCE_BASE, "23A52701b E-Business");
  const ebFiles = [
    { file: "EBusiness_Unit1_Electronic_Business.pdf", mod: "Unit 1: Introduction to Electronic Business & E-Commerce Infrastructure", dest: "CSE_4-1_23A52701b_Unit1_EBusiness.pdf" },
    { file: "EBusiness_Unit2_Electronic_Markets_and_Business_Models.pdf", mod: "Unit 2: Electronic Markets & Business Models (B2B, B2C, C2C & Portals)", dest: "CSE_4-1_23A52701b_Unit2_EBusiness.pdf" },
    { file: "EBusiness_Unit3_Electronic_Payment_Systems.pdf", mod: "Unit 3: Electronic Payment Systems (Payment Gateways, Net Banking, UPI & Smart Cards)", dest: "CSE_4-1_23A52701b_Unit3_EBusiness.pdf" },
    { file: "EBusiness_Unit4_E-Security.pdf", mod: "Unit 4: E-Security, Encryption Technologies, SSL & Digital Signatures", dest: "CSE_4-1_23A52701b_Unit4_EBusiness.pdf" },
    { file: "EBusiness_Unit5_E-Marketing.pdf", mod: "Unit 5: E-Marketing, SEO, Social Media Marketing & Customer Relationship Management (e-CRM)", dest: "CSE_4-1_23A52701b_Unit5_EBusiness.pdf" },
  ];
  const ebSources = [];
  const ebUrls = [];
  for (const f of ebFiles) {
    const src = path.join(ebDir, f.file);
    ebSources.push(src);
    ebUrls.push(copyFileSafe(src, f.dest));
    copyFileSafe(src, f.file);
  }
  const ebMergedUrl = await mergePdfs(ebSources, "CSE_4-1_23A52701b_E-Business_Complete_Notes.pdf");
  const ebDoc = await Note.create({
    title: "E-Business Notes",
    branch: "CSE",
    semester: "4-1",
    regulation: "R23",
    subject: "E-Business",
    subjectCode: "23A52701b",
    description: "Complete study material for E-Business (23A52701b) under JNTU R23 Curriculum for CSE 4-1 semester. Covers E-Business Frameworks, Internet Business Models (B2B, B2C, Marketplace), Electronic Payment Architectures & Security, Digital Cryptography & Protocols (SSL/TLS), and E-Supply Chain Management & Digital Marketing.",
    credits: "3",
    module1: ebFiles[0].mod,
    module2: ebFiles[1].mod,
    module3: ebFiles[2].mod,
    module4: ebFiles[3].mod,
    module5: ebFiles[4].mod,
    module1Pdf: ebUrls[0],
    module2Pdf: ebUrls[1],
    module3Pdf: ebUrls[2],
    module4Pdf: ebUrls[3],
    module5Pdf: ebUrls[4],
    pdfUrl: ebMergedUrl,
    downloads: 0,
    views: 0,
    likes: 0,
  });
  createdNotes.push(ebDoc);
  console.log(`  [SAVED NOTE] ${ebDoc.title} (_id: ${ebDoc._id})\n`);

  // -------------------------------------------------------------
  // 12. 23A52701c Management Science (Humanities Elective)
  // -------------------------------------------------------------
  console.log("12. Processing Theory: 23A52701c Management Science");
  const msDir = path.join(SOURCE_BASE, "23A52701c Management Science");
  const msFiles = [
    { file: "Unit-1_Introduction_to_Management.pdf", mod: "Unit 1: Introduction to Management, Principles & Organizational Structures", dest: "CSE_4-1_23A52701c_Unit1_Management_Science.pdf" },
    { file: "Unit-2_Operations_Management.pdf", mod: "Unit 2: Operations Management (Plant Location, Layout, Inventory Control & Statistical Quality Control)", dest: "CSE_4-1_23A52701c_Unit2_Management_Science.pdf" },
    { file: "Unit-3_Human_Resources_Management.pdf", mod: "Unit 3: Human Resources Management (Job Analysis, Recruitment, Selection, Training & Performance Appraisal)", dest: "CSE_4-1_23A52701c_Unit3_Management_Science.pdf" },
    { file: "Unit-4_Strategic_and_Project_Management.pdf", mod: "Unit 4: Strategic Management & Project Network Techniques (PERT/CPM)", dest: "CSE_4-1_23A52701c_Unit4_Management_Science.pdf" },
    { file: "Unit-5_Contemporary_Issues_in_Management.pdf", mod: "Unit 5: Contemporary Management Practices (TQM, Six Sigma, Just-In-Time & ERP Systems)", dest: "CSE_4-1_23A52701c_Unit5_Management_Science.pdf" },
  ];
  const msSources = [];
  const msUrls = [];
  for (const f of msFiles) {
    const src = path.join(msDir, f.file);
    msSources.push(src);
    msUrls.push(copyFileSafe(src, f.dest));
    copyFileSafe(src, f.file);
  }
  const msMergedUrl = await mergePdfs(msSources, "CSE_4-1_23A52701c_Management_Science_Complete_Notes.pdf");
  const msDoc = await Note.create({
    title: "Management Science Notes",
    branch: "CSE",
    semester: "4-1",
    regulation: "R23",
    subject: "Management Science",
    subjectCode: "23A52701c",
    description: "Complete lecture notes for Management Science (23A52701c) under JNTU R23 Curriculum for CSE 4-1 semester. Covers Management Concepts & Organizational Theories, Production Planning and Inventory Management (EOQ, ABC), Human Resource Management, Project Network Scheduling (PERT/CPM), and Modern Management Methodologies (TQM, Six Sigma).",
    credits: "3",
    module1: msFiles[0].mod,
    module2: msFiles[1].mod,
    module3: msFiles[2].mod,
    module4: msFiles[3].mod,
    module5: msFiles[4].mod,
    module1Pdf: msUrls[0],
    module2Pdf: msUrls[1],
    module3Pdf: msUrls[2],
    module4Pdf: msUrls[3],
    module5Pdf: msUrls[4],
    pdfUrl: msMergedUrl,
    downloads: 0,
    views: 0,
    likes: 0,
  });
  createdNotes.push(msDoc);
  console.log(`  [SAVED NOTE] ${msDoc.title} (_id: ${msDoc._id})\n`);

  // =============================================================
  // SECTION 2: CACHE INVALIDATION & FINAL VERIFICATION
  // =============================================================
  console.log("Invalidating Feed Cache...");
  if (typeof invalidateFeedCache === "function") {
    invalidateFeedCache();
    console.log("  [CACHE] In-memory feed cache invalidated.");
  }

  console.log("\n==================================================");
  console.log("SUMMARY OF CSE 4-1 INGESTION");
  console.log(`Theory Notes Saved in Note collection: ${createdNotes.length}`);
  createdNotes.forEach((n) => console.log(`  - [${n.subjectCode}] ${n.subject} (PDF: ${n.pdfUrl})`));

  console.log(`\nLab Programs Saved in LabProgram collection: ${createdLabs.length}`);
  console.log("==================================================");

  await mongoose.disconnect();
  console.log("Database disconnected. Done!");
}

uploadCse4_1().catch((err) => {
  console.error("Upload failed:", err);
  process.exit(1);
});
