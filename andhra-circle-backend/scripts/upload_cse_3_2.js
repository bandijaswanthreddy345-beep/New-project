const mongoose = require("mongoose");
const fs = require("fs");
const path = require("path");
const { PDFDocument } = require("pdf-lib");

require("dotenv").config({ path: path.join(__dirname, "../.env") });

const Note = require("../models/note");
const LabProgram = require("../models/LabProgram");
const { invalidateFeedCache } = require("../controllers/feedController");

const SOURCE_BASE = "C:\\Users\\B Keerthi\\Downloads\\cse notes\\3-2";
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

async function uploadCse3_2() {
  console.log("==================================================");
  console.log("STARTING CSE 3-2 CURRICULUM INGESTION");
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

  console.log("Cleaning any previous CSE 3-2 notes and labs to avoid duplicates...");
  const delNotes = await Note.deleteMany({ branch: "CSE", semester: "3-2" });
  const delLabs = await LabProgram.deleteMany({ branch: "CSE", semester: "3-2" });
  console.log(`  [CLEANUP] Deleted ${delNotes.deletedCount} notes and ${delLabs.deletedCount} lab programs.\n`);

  const createdNotes = [];
  const createdLabs = [];

  // =============================================================
  // SECTION 1: THEORY SUBJECTS (Stored in Note collection)
  // =============================================================

  // -------------------------------------------------------------
  // 1. 23A05601T Cryptography & Network Security
  // -------------------------------------------------------------
  console.log("1. Processing Theory: 23A05601T Cryptography & Network Security");
  const cnsDir = path.join(SOURCE_BASE, "cryptography & Network Security(3)");
  const cnsFiles = [
    { file: "CNS_Unit-1_Security_Concepts_Classical_Ciphers_DES_AES.pdf", mod: "Unit 1: Security Concepts, Classical Encryption Techniques, Block Ciphers, DES & AES", dest: "CSE_3-2_23A05601T_Unit1_CNS.pdf" },
    { file: "CNS_Unit-2_Number_Theory_Public_Key_Cryptography.pdf", mod: "Unit 2: Number Theory Fundamentals, Modular Arithmetic, Public Key Cryptography & RSA", dest: "CSE_3-2_23A05601T_Unit2_CNS.pdf" },
    { file: "CNS_Unit-3_Hash_Functions_MAC_Digital_Signatures.pdf", mod: "Unit 3: Cryptographic Hash Functions, Message Authentication Codes (MAC) & Digital Signatures", dest: "CSE_3-2_23A05601T_Unit3_CNS.pdf" },
    { file: "CNS_Unit-4_Authentication_Email_IP_Security.pdf", mod: "Unit 4: User Authentication Protocols, Kerberos, Email Security (PGP/S/MIME) & IP Security", dest: "CSE_3-2_23A05601T_Unit4_CNS.pdf" },
    { file: "CNS_Unit-5_Transport_Security_Firewalls.pdf", mod: "Unit 5: Transport-Level Security (SSL/TLS), Malicious Software, Intruders & Firewalls", dest: "CSE_3-2_23A05601T_Unit5_CNS.pdf" },
  ];
  const cnsSources = [];
  const cnsUrls = [];
  for (const f of cnsFiles) {
    const src = path.join(cnsDir, f.file);
    cnsSources.push(src);
    cnsUrls.push(copyFileSafe(src, f.dest));
    copyFileSafe(src, f.file);
  }
  const cnsMergedUrl = await mergePdfs(cnsSources, "CSE_3-2_23A05601T_Cryptography_and_Network_Security_Complete_Notes.pdf");
  const cnsDoc = await Note.create({
    title: "Cryptography & Network Security Notes",
    branch: "CSE",
    semester: "3-2",
    regulation: "R23",
    subject: "Cryptography & Network Security",
    subjectCode: "23A05601T",
    description: "Complete study material for Cryptography & Network Security (23A05601T) under JNTU R23 Curriculum for CSE 3-2 semester. Covers Classical Encryption Techniques, Modern Symmetric Ciphers (DES & AES), Public Key Cryptosystems (RSA, Diffie-Hellman, ECC), Hash Functions & Digital Signatures, Key Management, Network Security Protocols (IPSec, SSL/TLS, PGP), and Firewalls.",
    credits: "3",
    module1: cnsFiles[0].mod,
    module2: cnsFiles[1].mod,
    module3: cnsFiles[2].mod,
    module4: cnsFiles[3].mod,
    module5: cnsFiles[4].mod,
    module1Pdf: cnsUrls[0],
    module2Pdf: cnsUrls[1],
    module3Pdf: cnsUrls[2],
    module4Pdf: cnsUrls[3],
    module5Pdf: cnsUrls[4],
    pdfUrl: cnsMergedUrl,
    downloads: 0,
    views: 0,
    likes: 0,
  });
  createdNotes.push(cnsDoc);
  console.log(`  [SAVED NOTE] ${cnsDoc.title} (_id: ${cnsDoc._id})\n`);

  // -------------------------------------------------------------
  // 2. 23A05602T Machine Learning
  // -------------------------------------------------------------
  console.log("2. Processing Theory: 23A05602T Machine Learning");
  const mlDir = path.join(SOURCE_BASE, "Machine learning(3)");
  const mlFiles = [
    { file: "ML_Unit_1_Handwritten_Notes.pdf", mod: "Unit 1: Introduction to Machine Learning, Concept Learning & Decision Tree Learning", dest: "CSE_3-2_23A05602T_Unit1_ML.pdf" },
    { file: "ML_Unit_2_Handwritten_Notes.pdf", mod: "Unit 2: Artificial Neural Networks, Perceptrons & Multilayer Networks (Backpropagation)", dest: "CSE_3-2_23A05602T_Unit2_ML.pdf" },
    { file: "ML_Unit_3_Handwritten_Notes.pdf", mod: "Unit 3: Bayesian Learning, Naïve Bayes Classifier & Expectation-Maximization (EM)", dest: "CSE_3-2_23A05602T_Unit3_ML.pdf" },
    { file: "ML_Unit_4_Handwritten_Notes.pdf", mod: "Unit 4: Instance-Based Learning (k-NN, Radial Basis Functions) & Genetic Algorithms", dest: "CSE_3-2_23A05602T_Unit4_ML.pdf" },
    { file: "ML_Unit_5_Handwritten_Notes.pdf", mod: "Unit 5: Reinforcement Learning (Q-Learning) & Evaluating Hypotheses", dest: "CSE_3-2_23A05602T_Unit5_ML.pdf" },
  ];
  const mlSources = [];
  const mlUrls = [];
  for (const f of mlFiles) {
    const src = path.join(mlDir, f.file);
    mlSources.push(src);
    mlUrls.push(copyFileSafe(src, f.dest));
    copyFileSafe(src, f.file);
  }
  const mlMergedUrl = await mergePdfs(mlSources, "CSE_3-2_23A05602T_Machine_Learning_Complete_Notes.pdf");
  const mlDoc = await Note.create({
    title: "Machine Learning Notes",
    branch: "CSE",
    semester: "3-2",
    regulation: "R23",
    subject: "Machine Learning",
    subjectCode: "23A05602T",
    description: "Complete handwritten notes for Machine Learning (23A05602T) under JNTU R23 Curriculum for CSE 3-2 semester. Covers Well-Posed Learning Problems, Decision Trees, Multilayer Neural Networks with Backpropagation, Bayesian Learning and MAP/ML Estimators, Instance-Based Learning (k-Nearest Neighbors, CBR), and Reinforcement Learning with Q-Learning.",
    credits: "3",
    module1: mlFiles[0].mod,
    module2: mlFiles[1].mod,
    module3: mlFiles[2].mod,
    module4: mlFiles[3].mod,
    module5: mlFiles[4].mod,
    module1Pdf: mlUrls[0],
    module2Pdf: mlUrls[1],
    module3Pdf: mlUrls[2],
    module4Pdf: mlUrls[3],
    module5Pdf: mlUrls[4],
    pdfUrl: mlMergedUrl,
    downloads: 0,
    views: 0,
    likes: 0,
  });
  createdNotes.push(mlDoc);
  console.log(`  [SAVED NOTE] ${mlDoc.title} (_id: ${mlDoc._id})\n`);

  // -------------------------------------------------------------
  // 3. 23A05605a Cloud Computing
  // -------------------------------------------------------------
  console.log("3. Processing Theory: 23A05605a Cloud Computing");
  const ccDir = path.join(SOURCE_BASE, "cloud computing(3)");
  const ccFiles = [
    { file: "CC-Notes-Unit-I.pdf", mod: "Unit 1: Introduction to Cloud Computing, Vision, Principles & Deployment Models", dest: "CSE_3-2_23A05605a_Unit1_Cloud_Computing.pdf" },
    { file: "CC-Notes-Unit-II.pdf", mod: "Unit 2: Cloud Computing Architecture, Infrastructure (IaaS, PaaS, SaaS) & Virtualization", dest: "CSE_3-2_23A05605a_Unit2_Cloud_Computing.pdf" },
    { file: "CC-Notes-Unit-III.pdf", mod: "Unit 3: Cloud Resource Management, Scheduling, Cloud Storage & Data Centers", dest: "CSE_3-2_23A05605a_Unit3_Cloud_Computing.pdf" },
    { file: "CC-Notes-Unit-IV.pdf", mod: "Unit 4: Cloud Security, Privacy, Identity Management & Multi-Tenancy Issues", dest: "CSE_3-2_23A05605a_Unit4_Cloud_Computing.pdf" },
    { file: "CC-Notes-Unit-V.pdf", mod: "Unit 5: Cloud Service Platforms (AWS, Azure, GCP), Serverless Computing & Future Trends", dest: "CSE_3-2_23A05605a_Unit5_Cloud_Computing.pdf" },
  ];
  const ccSources = [];
  const ccUrls = [];
  for (const f of ccFiles) {
    const src = path.join(ccDir, f.file);
    ccSources.push(src);
    ccUrls.push(copyFileSafe(src, f.dest));
    copyFileSafe(src, f.file);
  }
  const ccMergedUrl = await mergePdfs(ccSources, "CSE_3-2_23A05605a_Cloud_Computing_Complete_Notes.pdf");
  const ccDoc = await Note.create({
    title: "Cloud Computing Notes",
    branch: "CSE",
    semester: "3-2",
    regulation: "R23",
    subject: "Cloud Computing",
    subjectCode: "23A05605a",
    description: "Complete study material for Cloud Computing under JNTU R23 Curriculum for CSE 3-2 semester. Covers Cloud Concepts & Delivery Models (IaaS, PaaS, SaaS), Server Virtualization & Hypervisors, Cloud Resource Provisioning & Scheduling, Security & Multi-Tenant Management, and Commercial Cloud Architectures including AWS, Microsoft Azure, and Google Cloud.",
    credits: "3",
    module1: ccFiles[0].mod,
    module2: ccFiles[1].mod,
    module3: ccFiles[2].mod,
    module4: ccFiles[3].mod,
    module5: ccFiles[4].mod,
    module1Pdf: ccUrls[0],
    module2Pdf: ccUrls[1],
    module3Pdf: ccUrls[2],
    module4Pdf: ccUrls[3],
    module5Pdf: ccUrls[4],
    pdfUrl: ccMergedUrl,
    downloads: 0,
    views: 0,
    likes: 0,
  });
  createdNotes.push(ccDoc);
  console.log(`  [SAVED NOTE] ${ccDoc.title} (_id: ${ccDoc._id})\n`);

  // -------------------------------------------------------------
  // 4. 23A05603a Software Testing Methodologies (PE-II)
  // -------------------------------------------------------------
  console.log("4. Processing Theory: 23A05603a Software Testing Methodologies");
  const stmDir = path.join(SOURCE_BASE, "software testing methodologies(23A05603a)3");
  const stmFiles = [
    { file: "STM_Unit_I_Notes.pdf", mod: "Unit 1: Introduction to Software Testing, Purpose of Testing & Model for Testing", dest: "CSE_3-2_23A05603a_Unit1_STM.pdf" },
    { file: "STM_Unit_II_Notes.pdf", mod: "Unit 2: Path Testing & Transaction Flow Testing (Flow Graphs & Path Instrumentation)", dest: "CSE_3-2_23A05603a_Unit2_STM.pdf" },
    { file: "STM_Unit_III_Notes.pdf", mod: "Unit 3: Data Flow Testing, Domain Testing & Nice Domain Boundaries", dest: "CSE_3-2_23A05603a_Unit3_STM.pdf" },
    { file: "STM_Unit_IV_Notes.pdf", mod: "Unit 4: Paths, Path Products and Regular Expressions & Logic-Based Testing", dest: "CSE_3-2_23A05603a_Unit4_STM.pdf" },
    { file: "STM_Unit_V_Notes.pdf", mod: "Unit 5: State, State Graphs, Transition Testing & Graph Matrices", dest: "CSE_3-2_23A05603a_Unit5_STM.pdf" },
  ];
  const stmSources = [];
  const stmUrls = [];
  for (const f of stmFiles) {
    const src = path.join(stmDir, f.file);
    stmSources.push(src);
    stmUrls.push(copyFileSafe(src, f.dest));
    copyFileSafe(src, f.file);
  }
  const stmMergedUrl = await mergePdfs(stmSources, "CSE_3-2_23A05603a_Software_Testing_Methodologies_Complete_Notes.pdf");
  const stmDoc = await Note.create({
    title: "Software Testing Methodologies Notes",
    branch: "CSE",
    semester: "3-2",
    regulation: "R23",
    subject: "Software Testing Methodologies",
    subjectCode: "23A05603a",
    description: "Complete lecture notes for Software Testing Methodologies (23A05603a) under JNTU R23 Curriculum for CSE 3-2 semester. Covers Fundamental Testing Concepts, Control Flow & Path Testing, Transaction Flow Testing, Data Flow Testing Anomalies, Domain Testing, Path Reduction Algebra, Logic-Based Testing, State Transition Testing, and Graph Matrices Applications.",
    credits: "3",
    module1: stmFiles[0].mod,
    module2: stmFiles[1].mod,
    module3: stmFiles[2].mod,
    module4: stmFiles[3].mod,
    module5: stmFiles[4].mod,
    module1Pdf: stmUrls[0],
    module2Pdf: stmUrls[1],
    module3Pdf: stmUrls[2],
    module4Pdf: stmUrls[3],
    module5Pdf: stmUrls[4],
    pdfUrl: stmMergedUrl,
    downloads: 0,
    views: 0,
    likes: 0,
  });
  createdNotes.push(stmDoc);
  console.log(`  [SAVED NOTE] ${stmDoc.title} (_id: ${stmDoc._id})\n`);

  // -------------------------------------------------------------
  // 5. 23A05603b Cyber Security (PE-II)
  // -------------------------------------------------------------
  console.log("5. Processing Theory: 23A05603b Cyber Security");
  const csDir = path.join(SOURCE_BASE, "cyber security(23A05603b)3");
  const csFiles = [
    { file: "Cyber_Security_Unit1_Introduction_to_Cybercrime.pdf", mod: "Unit 1: Introduction to Cybercrime, Classification & Cyber Offenses", dest: "CSE_3-2_23A05603b_Unit1_Cyber_Security.pdf" },
    { file: "Cyber_Security_Unit2_Cyber_Offenses_How_Criminals_Plan_Them.pdf", mod: "Unit 2: Cyber Offenses, How Criminals Plan Attacks, Social Engineering & Botnets", dest: "CSE_3-2_23A05603b_Unit2_Cyber_Security.pdf" },
    { file: "Cyber_Security_Unit3_Mobile_and_Wireless_Devices.pdf", mod: "Unit 3: Cybercrime on Mobile & Wireless Devices, Proliferation of Mobile Devices & Attack Vectors", dest: "CSE_3-2_23A05603b_Unit3_Cyber_Security.pdf" },
    { file: "Cyber_Security_Unit4_Tools_and_Methods_Used_in_Cybercrime.pdf", mod: "Unit 4: Tools & Methods Used in Cybercrime (Phishing, Password Cracking, Keyloggers, Spyware)", dest: "CSE_3-2_23A05603b_Unit4_Cyber_Security.pdf" },
    { file: "Cyber_Security_Unit5_Organizational_Implications.pdf", mod: "Unit 5: Cyber Security Organizational Implications, Cyber Laws, IT Act 2000 & Incident Response", dest: "CSE_3-2_23A05603b_Unit5_Cyber_Security.pdf" },
  ];
  const csSources = [];
  const csUrls = [];
  for (const f of csFiles) {
    const src = path.join(csDir, f.file);
    csSources.push(src);
    csUrls.push(copyFileSafe(src, f.dest));
    copyFileSafe(src, f.file);
  }
  const csMergedUrl = await mergePdfs(csSources, "CSE_3-2_23A05603b_Cyber_Security_Complete_Notes.pdf");
  const csDoc = await Note.create({
    title: "Cyber Security Notes",
    branch: "CSE",
    semester: "3-2",
    regulation: "R23",
    subject: "Cyber Security",
    subjectCode: "23A05603b",
    description: "Complete study material for Cyber Security (23A05603b) under JNTU R23 Curriculum for CSE 3-2 semester. Covers Cybercrime Taxonomies, Social Engineering Techniques, Mobile & Wireless Attack Surfaces, Cyber Exploitation Tools (Keyloggers, Trojans, Phishing), Intellectual Property Protection, Indian IT Act 2000, and Organizational Cybersecurity Policy Design.",
    credits: "3",
    module1: csFiles[0].mod,
    module2: csFiles[1].mod,
    module3: csFiles[2].mod,
    module4: csFiles[3].mod,
    module5: csFiles[4].mod,
    module1Pdf: csUrls[0],
    module2Pdf: csUrls[1],
    module3Pdf: csUrls[2],
    module4Pdf: csUrls[3],
    module5Pdf: csUrls[4],
    pdfUrl: csMergedUrl,
    downloads: 0,
    views: 0,
    likes: 0,
  });
  createdNotes.push(csDoc);
  console.log(`  [SAVED NOTE] ${csDoc.title} (_id: ${csDoc._id})\n`);

  // -------------------------------------------------------------
  // 6. 23A05603c DevOps (PE-II)
  // -------------------------------------------------------------
  console.log("6. Processing Theory: 23A05603c DevOps");
  const devopsDir = path.join(SOURCE_BASE, "Devops(23A05603c)3");
  const devopsFiles = [
    { file: "DevOps_Unit1_Notes.pdf", mod: "Unit 1: Introduction to DevOps, Culture, Principles & DevOps Life Cycle", dest: "CSE_3-2_23A05603c_Unit1_DevOps.pdf" },
    { file: "DevOps_Unit2_Notes.pdf", mod: "Unit 2: Version Control Systems, Git Branching Strategies & Repository Management", dest: "CSE_3-2_23A05603c_Unit2_DevOps.pdf" },
    { file: "DevOps_Unit3_Notes.pdf", mod: "Unit 3: Continuous Integration & Continuous Delivery (CI/CD) Pipelines with Jenkins", dest: "CSE_3-2_23A05603c_Unit3_DevOps.pdf" },
    { file: "DevOps_Unit4_Notes.pdf", mod: "Unit 4: Configuration Management & Infrastructure as Code (Ansible, Puppet, Chef)", dest: "CSE_3-2_23A05603c_Unit4_DevOps.pdf" },
    { file: "DevOps_Unit5_Notes.pdf", mod: "Unit 5: Containerization & Orchestration (Docker, Kubernetes) & Continuous Monitoring", dest: "CSE_3-2_23A05603c_Unit5_DevOps.pdf" },
  ];
  const devopsSources = [];
  const devopsUrls = [];
  for (const f of devopsFiles) {
    const src = path.join(devopsDir, f.file);
    devopsSources.push(src);
    devopsUrls.push(copyFileSafe(src, f.dest));
    copyFileSafe(src, f.file);
  }
  const devopsMergedUrl = await mergePdfs(devopsSources, "CSE_3-2_23A05603c_DevOps_Complete_Notes.pdf");
  const devopsDoc = await Note.create({
    title: "DevOps Notes",
    branch: "CSE",
    semester: "3-2",
    regulation: "R23",
    subject: "DevOps",
    subjectCode: "23A05603c",
    description: "Complete lecture notes for DevOps (23A05603c) under JNTU R23 Curriculum for CSE 3-2 semester. Covers DevOps Philosophy and Culture, Source Code Management with Git/GitHub, Continuous Integration & Automated Testing with Jenkins, Infrastructure as Code (IaC) with Ansible, Docker Containerization, Kubernetes Pod Orchestration, and Continuous Monitoring with Prometheus/Grafana.",
    credits: "3",
    module1: devopsFiles[0].mod,
    module2: devopsFiles[1].mod,
    module3: devopsFiles[2].mod,
    module4: devopsFiles[3].mod,
    module5: devopsFiles[4].mod,
    module1Pdf: devopsUrls[0],
    module2Pdf: devopsUrls[1],
    module3Pdf: devopsUrls[2],
    module4Pdf: devopsUrls[3],
    module5Pdf: devopsUrls[4],
    pdfUrl: devopsMergedUrl,
    downloads: 0,
    views: 0,
    likes: 0,
  });
  createdNotes.push(devopsDoc);
  console.log(`  [SAVED NOTE] ${devopsDoc.title} (_id: ${devopsDoc._id})\n`);

  // -------------------------------------------------------------
  // 7. 23A05603d Embedded Systems Design (PE-II)
  // -------------------------------------------------------------
  console.log("7. Processing Theory: 23A05603d Embedded Systems Design");
  const esdDir = path.join(SOURCE_BASE, "Embedded Systems Design(23A05603d)");
  const esdFiles = [
    { file: "ESD_Unit1_Introduction_to_Embedded_Systems.pdf", mod: "Unit 1: Introduction to Embedded Systems, Characteristics & Applications", dest: "CSE_3-2_23A05603d_Unit1_ESD.pdf" },
    { file: "ESD_Unit2_Typical_Embedded_System.pdf", mod: "Unit 2: The Typical Embedded System Core, Memory & Sensors/Actuators", dest: "CSE_3-2_23A05603d_Unit2_ESD.pdf" },
    { file: "ESD_Unit3_Communication_Interface.pdf", mod: "Unit 3: Communication Interfaces (I2C, SPI, UART, CAN, USB & Wireless)", dest: "CSE_3-2_23A05603d_Unit3_ESD.pdf" },
    { file: "ESD_Unit4_Embedded_Firmware_Design.pdf", mod: "Unit 4: Embedded Firmware Design Approaches & Development Technologies", dest: "CSE_3-2_23A05603d_Unit4_ESD.pdf" },
    { file: "ESD_Unit5_RTOS_based_Embedded_System_Design.pdf", mod: "Unit 5: RTOS-Based Embedded System Design, Tasks, Processes & Inter-Process Communication", dest: "CSE_3-2_23A05603d_Unit5_ESD.pdf" },
  ];
  const esdSources = [];
  const esdUrls = [];
  for (const f of esdFiles) {
    const src = path.join(esdDir, f.file);
    esdSources.push(src);
    esdUrls.push(copyFileSafe(src, f.dest));
    copyFileSafe(src, f.file);
  }
  const esdMergedUrl = await mergePdfs(esdSources, "CSE_3-2_23A05603d_Embedded_Systems_Design_Complete_Notes.pdf");
  const esdDoc = await Note.create({
    title: "Embedded Systems Design Notes",
    branch: "CSE",
    semester: "3-2",
    regulation: "R23",
    subject: "Embedded Systems Design",
    subjectCode: "23A05603d",
    description: "Complete study material for Embedded Systems Design (23A05603d) under JNTU R23 Curriculum for CSE 3-2 semester. Covers Embedded System Hardware Architectures, Core Processors (RISC/CISC, ARM), On-board and External Communication Protocols (I2C, SPI, UART, CAN), Firmware Design Methodologies in C/Assembly, and Real-Time Operating Systems (RTOS) scheduling and IPC.",
    credits: "3",
    module1: esdFiles[0].mod,
    module2: esdFiles[1].mod,
    module3: esdFiles[2].mod,
    module4: esdFiles[3].mod,
    module5: esdFiles[4].mod,
    module1Pdf: esdUrls[0],
    module2Pdf: esdUrls[1],
    module3Pdf: esdUrls[2],
    module4Pdf: esdUrls[3],
    module5Pdf: esdUrls[4],
    pdfUrl: esdMergedUrl,
    downloads: 0,
    views: 0,
    likes: 0,
  });
  createdNotes.push(esdDoc);
  console.log(`  [SAVED NOTE] ${esdDoc.title} (_id: ${esdDoc._id})\n`);

  // -------------------------------------------------------------
  // 8. 23A05604a Software Project Management (PE-III)
  // -------------------------------------------------------------
  console.log("8. Processing Theory: 23A05604a Software Project Management");
  const spmDir = path.join(SOURCE_BASE, "software project management(23A05604a)3");
  const spmFiles = [
    { file: "SPM_Unit_1_Handwritten_Notes.pdf", mod: "Unit 1: Introduction to Software Project Management & Project Evaluation", dest: "CSE_3-2_23A05604a_Unit1_SPM.pdf" },
    { file: "SPM_Unit_2_Handwritten_Notes.pdf", mod: "Unit 2: Project Planning, Step Wise Planning & Project Life Cycle Selection", dest: "CSE_3-2_23A05604a_Unit2_SPM.pdf" },
    { file: "SPM_Unit_3_Handwritten_Notes.pdf", mod: "Unit 3: Software Effort Estimation (COCOMO, Function Points) & Activity Planning", dest: "CSE_3-2_23A05604a_Unit3_SPM.pdf" },
    { file: "SPM_Unit_4_Handwritten_Notes.pdf", mod: "Unit 4: Risk Management, Resource Allocation & Monitoring and Control", dest: "CSE_3-2_23A05604a_Unit4_SPM.pdf" },
    { file: "SPM_Unit_5_Handwritten_Notes.pdf", mod: "Unit 5: Managing People, Team Organization & Software Quality Control", dest: "CSE_3-2_23A05604a_Unit5_SPM.pdf" },
  ];
  const spmSources = [];
  const spmUrls = [];
  for (const f of spmFiles) {
    const src = path.join(spmDir, f.file);
    spmSources.push(src);
    spmUrls.push(copyFileSafe(src, f.dest));
    copyFileSafe(src, f.file);
  }
  const spmMergedUrl = await mergePdfs(spmSources, "CSE_3-2_23A05604a_Software_Project_Management_Complete_Notes.pdf");
  const spmDoc = await Note.create({
    title: "Software Project Management Notes",
    branch: "CSE",
    semester: "3-2",
    regulation: "R23",
    subject: "Software Project Management",
    subjectCode: "23A05604a",
    description: "Complete handwritten notes for Software Project Management (23A05604a) under JNTU R23 Curriculum for CSE 3-2 semester. Covers Project Initiation and Stepwise Planning, Cost-Benefit Analysis, Effort Estimation Techniques (COCOMO II, FP Analysis), Critical Path Method (CPM/PERT), Risk Identification & Mitigation, Resource Scheduling, and Agile Team Leadership.",
    credits: "3",
    module1: spmFiles[0].mod,
    module2: spmFiles[1].mod,
    module3: spmFiles[2].mod,
    module4: spmFiles[3].mod,
    module5: spmFiles[4].mod,
    module1Pdf: spmUrls[0],
    module2Pdf: spmUrls[1],
    module3Pdf: spmUrls[2],
    module4Pdf: spmUrls[3],
    module5Pdf: spmUrls[4],
    pdfUrl: spmMergedUrl,
    downloads: 0,
    views: 0,
    likes: 0,
  });
  createdNotes.push(spmDoc);
  console.log(`  [SAVED NOTE] ${spmDoc.title} (_id: ${spmDoc._id})\n`);

  // -------------------------------------------------------------
  // 9. 23A05604b Mobile Adhoc Networks (PE-III)
  // -------------------------------------------------------------
  console.log("9. Processing Theory: 23A05604b Mobile Adhoc Networks");
  const manetDir = path.join(SOURCE_BASE, "Mobile Adhoc Networks(23A05604b)3");
  const manetFiles = [
    { file: "Unit-I_Intro_to_Adhoc_Networks_and_Routing.pdf", mod: "Unit 1: Introduction to Mobile Ad-Hoc Networks (MANETs) & Routing Protocols (DSDV, AODV, DSR)", dest: "CSE_3-2_23A05604b_Unit1_MANET.pdf" },
    { file: "Unit-II_Data_Transmission_and_TCP_over_Adhoc.pdf", mod: "Unit 2: MAC Protocols for MANETs & TCP Performance over Ad-Hoc Networks", dest: "CSE_3-2_23A05604b_Unit2_MANET.pdf" },
    { file: "Unit-III_Wireless_Sensor_Networks_Basics.pdf", mod: "Unit 3: Wireless Sensor Networks (WSN) Fundamentals, Architectures & Constraints", dest: "CSE_3-2_23A05604b_Unit3_MANET.pdf" },
    { file: "Unit-IV_Data_Retrieval_and_Security.pdf", mod: "Unit 4: Data Retrieval, Dissemination, Routing in WSN & Ad-Hoc Network Security", dest: "CSE_3-2_23A05604b_Unit4_MANET.pdf" },
    { file: "Unit-V_Sensor_Platforms_and_Tools.pdf", mod: "Unit 5: Sensor Network Platforms, Hardware Components & Simulation Tools (NS2/NS3)", dest: "CSE_3-2_23A05604b_Unit5_MANET.pdf" },
  ];
  const manetSources = [];
  const manetUrls = [];
  for (const f of manetFiles) {
    const src = path.join(manetDir, f.file);
    manetSources.push(src);
    manetUrls.push(copyFileSafe(src, f.dest));
    copyFileSafe(src, f.file);
  }
  const manetMergedUrl = await mergePdfs(manetSources, "CSE_3-2_23A05604b_Mobile_Adhoc_Networks_Complete_Notes.pdf");
  const manetDoc = await Note.create({
    title: "Mobile Adhoc Networks Notes",
    branch: "CSE",
    semester: "3-2",
    regulation: "R23",
    subject: "Mobile Adhoc Networks",
    subjectCode: "23A05604b",
    description: "Complete study notes for Mobile Adhoc Networks (23A05604b) under JNTU R23 Curriculum for CSE 3-2 semester. Covers Characteristics of MANETs, Proactive and Reactive Routing Protocols (DSDV, AODV, DSR, ZRP), MAC Layer Protocols (MACA, MACAW), TCP over Wireless Ad-Hoc Networks, Wireless Sensor Network (WSN) Topologies, and Security Vulnerabilities & Defense Mechanisms.",
    credits: "3",
    module1: manetFiles[0].mod,
    module2: manetFiles[1].mod,
    module3: manetFiles[2].mod,
    module4: manetFiles[3].mod,
    module5: manetFiles[4].mod,
    module1Pdf: manetUrls[0],
    module2Pdf: manetUrls[1],
    module3Pdf: manetUrls[2],
    module4Pdf: manetUrls[3],
    module5Pdf: manetUrls[4],
    pdfUrl: manetMergedUrl,
    downloads: 0,
    views: 0,
    likes: 0,
  });
  createdNotes.push(manetDoc);
  console.log(`  [SAVED NOTE] ${manetDoc.title} (_id: ${manetDoc._id})\n`);

  // -------------------------------------------------------------
  // 10. 23A05604c Natural Language Processing (PE-III)
  // -------------------------------------------------------------
  console.log("10. Processing Theory: 23A05604c Natural Language Processing");
  const nlpDir = path.join(SOURCE_BASE, "Natural language processing(23A05604c)3");
  const nlpFiles = [
    { file: "NLP-Unit-I_Introduction_to_Natural_Language.pdf", mod: "Unit 1: Introduction to Natural Language Processing, Language & Grammar Fundamentals", dest: "CSE_3-2_23A05604c_Unit1_NLP.pdf" },
    { file: "NLP-Unit-II_Grammars_and_Parsing.pdf", mod: "Unit 2: Grammars & Parsing (Top-Down, Bottom-Up, Transition Network Grammars & CYK)", dest: "CSE_3-2_23A05604c_Unit2_NLP.pdf" },
    { file: "NLP-Unit-III_Grammars_for_Natural_Language - Copy.pdf", mod: "Unit 3: Features & Augmented Grammars, Unification & Morphological Analysis", dest: "CSE_3-2_23A05604c_Unit3_NLP.pdf" },
    { file: "NLP-Unit-IV_Semantic_Interpretation_and_Language_Modelling.pdf", mod: "Unit 4: Semantic Interpretation, Lexical Semantics, N-gram Language Modeling", dest: "CSE_3-2_23A05604c_Unit4_NLP.pdf" },
    { file: "NLP-Unit-V_MT_Multilingual_IR_and_Summarization.pdf", mod: "Unit 5: Machine Translation, Information Retrieval, Text Summarization & Question Answering", dest: "CSE_3-2_23A05604c_Unit5_NLP.pdf" },
  ];
  const nlpSources = [];
  const nlpUrls = [];
  for (const f of nlpFiles) {
    const src = path.join(nlpDir, f.file);
    nlpSources.push(src);
    nlpUrls.push(copyFileSafe(src, f.dest));
    copyFileSafe(src, f.file);
  }
  const nlpMergedUrl = await mergePdfs(nlpSources, "CSE_3-2_23A05604c_Natural_Language_Processing_Complete_Notes.pdf");
  const nlpDoc = await Note.create({
    title: "Natural Language Processing Notes",
    branch: "CSE",
    semester: "3-2",
    regulation: "R23",
    subject: "Natural Language Processing",
    subjectCode: "23A05604c",
    description: "Complete study material for Natural Language Processing (23A05604c) under JNTU R23 Curriculum for CSE 3-2 semester. Covers Natural Language Syntax and Semantics, Morphological Parsing, Context-Free & Augmented Grammars, Chart Parsing, N-Gram Statistical Language Models, Word Sense Disambiguation, Machine Translation (MT), Information Extraction, and Text Summarization.",
    credits: "3",
    module1: nlpFiles[0].mod,
    module2: nlpFiles[1].mod,
    module3: nlpFiles[2].mod,
    module4: nlpFiles[3].mod,
    module5: nlpFiles[4].mod,
    module1Pdf: nlpUrls[0],
    module2Pdf: nlpUrls[1],
    module3Pdf: nlpUrls[2],
    module4Pdf: nlpUrls[3],
    module5Pdf: nlpUrls[4],
    pdfUrl: nlpMergedUrl,
    downloads: 0,
    views: 0,
    likes: 0,
  });
  createdNotes.push(nlpDoc);
  console.log(`  [SAVED NOTE] ${nlpDoc.title} (_id: ${nlpDoc._id})\n`);

  // -------------------------------------------------------------
  // 11. 23A05604d Distributed Operating Systems (PE-III)
  // -------------------------------------------------------------
  console.log("11. Processing Theory: 23A05604d Distributed Operating Systems");
  const dosDir = path.join(SOURCE_BASE, "Distributed operating system(23A05604d)");
  const dosFiles = [
    { file: "DOS_Unit1_Notes.pdf", mod: "Unit 1: Fundamentals of Distributed Systems, Architecture Models & Communication (RPC, RMI)", dest: "CSE_3-2_23A05604d_Unit1_DOS.pdf" },
    { file: "DOS_Unit2_Notes.pdf", mod: "Unit 2: Clock Synchronization, Logical Clocks (Lamport, Vector) & Mutual Exclusion Algorithms", dest: "CSE_3-2_23A05604d_Unit2_DOS.pdf" },
    { file: "Unit3_Distributed_Deadlock_Detection_Notes.pdf", mod: "Unit 3: Distributed Deadlock Detection, Prevention & Agreement Protocols", dest: "CSE_3-2_23A05604d_Unit3_DOS.pdf" },
    { file: "Unit-IV_Multiprocessor_and_DFS_Notes.pdf", mod: "Unit 4: Multiprocessor Operating Systems & Distributed File Systems (NFS, AFS)", dest: "CSE_3-2_23A05604d_Unit4_DOS.pdf" },
    { file: "Unit-V_Distributed_Scheduling_and_DSM_Notes.pdf", mod: "Unit 5: Distributed Process Scheduling, Load Balancing & Distributed Shared Memory (DSM)", dest: "CSE_3-2_23A05604d_Unit5_DOS.pdf" },
  ];
  const dosSources = [];
  const dosUrls = [];
  for (const f of dosFiles) {
    const src = path.join(dosDir, f.file);
    dosSources.push(src);
    dosUrls.push(copyFileSafe(src, f.dest));
    copyFileSafe(src, f.file);
  }
  const dosMergedUrl = await mergePdfs(dosSources, "CSE_3-2_23A05604d_Distributed_Operating_Systems_Complete_Notes.pdf");
  const dosDoc = await Note.create({
    title: "Distributed Operating Systems Notes",
    branch: "CSE",
    semester: "3-2",
    regulation: "R23",
    subject: "Distributed Operating Systems",
    subjectCode: "23A05604d",
    description: "Complete lecture notes for Distributed Operating Systems (23A05604d) under JNTU R23 Curriculum for CSE 3-2 semester. Covers Architectural Models, Remote Procedure Calls (RPC), Logical & Physical Clocks, Distributed Mutual Exclusion, Distributed Deadlock Resolution, Distributed File Systems (DFS), Load Balancing, and Distributed Shared Memory (DSM).",
    credits: "3",
    module1: dosFiles[0].mod,
    module2: dosFiles[1].mod,
    module3: dosFiles[2].mod,
    module4: dosFiles[3].mod,
    module5: dosFiles[4].mod,
    module1Pdf: dosUrls[0],
    module2Pdf: dosUrls[1],
    module3Pdf: dosUrls[2],
    module4Pdf: dosUrls[3],
    module5Pdf: dosUrls[4],
    pdfUrl: dosMergedUrl,
    downloads: 0,
    views: 0,
    likes: 0,
  });
  createdNotes.push(dosDoc);
  console.log(`  [SAVED NOTE] ${dosDoc.title} (_id: ${dosDoc._id})\n`);

  // =============================================================
  // SECTION 2: LAB PROGRAMS (Stored in LabProgram collection)
  // =============================================================

  // -------------------------------------------------------------
  // 12. 23A05603P Cryptography & Network Security Lab
  // -------------------------------------------------------------
  console.log("12. Processing Lab: 23A05603P Cryptography & Network Security Lab");
  const cnsLabDir = path.join(SOURCE_BASE, "Cryptography & Network Security Lab(23A05603P)");
  const cnsLabFile = "CNS_Lab_Handwritten_Answers.pdf";
  const cnsLabSrc = path.join(cnsLabDir, cnsLabFile);
  const cnsLabUrl = copyFileSafe(cnsLabSrc, "CSE_3-2_23A05603P_Cryptography_and_Network_Security_Lab_Manual.pdf");
  copyFileSafe(cnsLabSrc, cnsLabFile);

  const cnsLabDoc = await LabProgram.create({
    title: "Cryptography & Network Security Lab Manual & Answers",
    branch: "CSE",
    semester: "3-2",
    regulation: "R23",
    subject: "Cryptography & Network Security Lab",
    subjectCode: "23A05603P",
    description: "Complete laboratory manual, handwritten observation answers, C/Java/Python implementations of classical and modern cryptographic ciphers (Substitution, Transposition, DES, AES, RSA, Diffie-Hellman), MD5/SHA hash generation, digital signatures, and Wireshark security analysis for Cryptography & Network Security Lab (23A05603P) under JNTU R23 Curriculum for CSE 3-2 semester.",
    pdfUrl: cnsLabUrl,
    downloads: 0,
    views: 0,
    likes: 0,
  });
  createdLabs.push(cnsLabDoc);
  console.log(`  [SAVED LAB] ${cnsLabDoc.title} (_id: ${cnsLabDoc._id})\n`);

  // -------------------------------------------------------------
  // 13. 23A05602P Machine Learning Lab
  // -------------------------------------------------------------
  console.log("13. Processing Lab: Machine Learning Lab");
  const mlLabDir = path.join(SOURCE_BASE, "Machine Learning Lab");
  const mlLabFile = "ML_Lab_Programs_Code_and_Output.pdf";
  const mlLabSrc = path.join(mlLabDir, mlLabFile);
  const mlLabUrl = copyFileSafe(mlLabSrc, "CSE_3-2_23A05602P_Machine_Learning_Lab_Manual.pdf");
  copyFileSafe(mlLabSrc, mlLabFile);

  const mlLabDoc = await LabProgram.create({
    title: "Machine Learning Lab Programs Code & Output",
    branch: "CSE",
    semester: "3-2",
    regulation: "R23",
    subject: "Machine Learning Lab",
    subjectCode: "23A05602P",
    description: "Complete laboratory manual, Python source code, datasets, execution instructions, and output graphs for Machine Learning Lab experiments (Find-S Algorithm, Candidate Elimination, ID3 Decision Trees, Artificial Neural Network Backpropagation, Naïve Bayes Classifier, Bayesian Network, EM Algorithm, k-Means Clustering, k-NN, and Locally Weighted Regression) under JNTU R23 Curriculum for CSE 3-2 semester.",
    pdfUrl: mlLabUrl,
    downloads: 0,
    views: 0,
    likes: 0,
  });
  createdLabs.push(mlLabDoc);
  console.log(`  [SAVED LAB] ${mlLabDoc.title} (_id: ${mlLabDoc._id})\n`);

  // =============================================================
  // SECTION 3: CACHE INVALIDATION & FINAL VERIFICATION
  // =============================================================
  console.log("Invalidating Feed Cache...");
  if (typeof invalidateFeedCache === "function") {
    invalidateFeedCache();
    console.log("  [CACHE] In-memory feed cache invalidated.");
  }

  console.log("\n==================================================");
  console.log("SUMMARY OF CSE 3-2 INGESTION");
  console.log(`Theory Notes Saved in Note collection: ${createdNotes.length}`);
  createdNotes.forEach((n) => console.log(`  - [${n.subjectCode}] ${n.subject} (PDF: ${n.pdfUrl})`));

  console.log(`\nLab Programs Saved in LabProgram collection: ${createdLabs.length}`);
  createdLabs.forEach((l) => console.log(`  - [${l.subjectCode}] ${l.subject} (PDF: ${l.pdfUrl})`));
  console.log("==================================================");

  await mongoose.disconnect();
  console.log("Database disconnected. Done!");
}

uploadCse3_2().catch((err) => {
  console.error("Upload failed:", err);
  process.exit(1);
});
