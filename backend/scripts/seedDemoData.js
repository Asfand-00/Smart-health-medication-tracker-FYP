/**
 * DEMO SEED SCRIPT — seedDemoData.js
 * ====================================
 * Idempotently creates 4 verified demo accounts (Patient, Caregiver, Doctor, Admin)
 * and links realistic sample data across all 12 Sprint modules so every screen
 * looks rich and works immediately on first login.
 *
 * Existing users in the database are left completely untouched.
 *
 * Usage: node scripts/seedDemoData.js
 */

const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });
if (!process.env.MONGO_URI) {
  require("dotenv").config({ path: path.resolve(__dirname, "../env") });
}

const dns = require("dns");
dns.setServers(["8.8.8.8", "8.8.4.4"]);

const mongoose = require("mongoose");
const User = require("../src/features/user/user.model");
const Patient = require("../src/features/patient/patient.model");
const Medication = require("../src/features/medication/medication.model");
const Vitals = require("../src/features/vitals/vitals.model");
const AdherenceLog = require("../src/features/adherence/adherenceLog.model");
const EmergencyContact = require("../src/features/patient/emergencyContact.model");
const MoodTracking = require("../src/features/patient/moodTracking.model");
const CognitiveAssessment = require("../src/features/patient/cognitiveAssessment.model");
const CaregiverNote = require("../src/features/caregiver/caregiverNote.model");
const DoctorNote = require("../src/features/caregiver/doctorNote.model");
const ConnectionRequest = require("../src/features/caregiver/connectionRequest.model");
const DoctorPatientLink = require("../src/features/doctor/doctorPatientLink.model");
const Prescription = require("../src/features/prescription/prescription.model");
const MedicationPlanRequest = require("../src/features/medication-plan/medicationPlanRequest.model");
const Notification = require("../src/features/notification/notification.model");
const SystemConfig = require("../src/features/admin/systemConfig.model");
const { seedTemplates } = require("../src/features/medication-plan/medicationPlan.controller");
const adherenceService = require("../src/features/adherence/adherence.service");

const DEMO_USERS = [
  {
    firstName: "Ayesha",
    lastName: "Khan",
    email: "patient@medtracker.com",
    password: "Health123",
    role: "patient",
    phone: "+92 300 1112233",
    gender: "female",
    dateOfBirth: new Date("1958-04-12"),
  },
  {
    firstName: "Sara",
    lastName: "Ahmed",
    email: "caregiver@medtracker.com",
    password: "Health123",
    role: "caregiver",
    phone: "+92 321 4445566",
    gender: "female",
  },
  {
    firstName: "Hamza",
    lastName: "Tariq",
    email: "doctor@medtracker.com",
    password: "Health123",
    role: "doctor",
    phone: "+92 333 7778899",
    gender: "male",
    speciality: "Neurologist & Geriatric Care",
    licenseNumber: "PMDC-48291-N",
  },
  {
    firstName: "System",
    lastName: "Admin",
    email: "admin@medtracker.com",
    password: "Admin123",
    role: "admin",
    phone: "+92 300 0000001",
    gender: "prefer_not_to_say",
  },
];

async function upsertUser(spec) {
  let user = await User.findOne({ email: spec.email }).select("+password");
  if (!user) {
    user = new User({
      ...spec,
      isActive: true,
      isEmailVerified: true,
      privacyConsentAt: new Date(),
    });
    await user.save();
    console.log(`✅ Created ${spec.role}: ${spec.email}`);
  } else {
    Object.assign(user, {
      firstName: spec.firstName,
      lastName: spec.lastName,
      role: spec.role,
      password: spec.password,
      isActive: true,
      isEmailVerified: true,
      failedLoginAttempts: 0,
      lockUntil: null,
      speciality: spec.speciality || user.speciality || "",
      licenseNumber: spec.licenseNumber || user.licenseNumber || "",
    });
    await user.save();
    console.log(`🔄 Updated ${spec.role}: ${spec.email}`);
  }
  return user;
}

async function seed() {
  await mongoose.connect(process.env.MONGO_URI, {
    serverSelectionTimeoutMS: 10000,
    family: 4,
  });
  console.log("✅ Connected to MongoDB.");

  await SystemConfig.getConfig(true);
  await seedTemplates();

  const [patientUser, caregiverUser, doctorUser] = await Promise.all([
    upsertUser(DEMO_USERS[0]),
    upsertUser(DEMO_USERS[1]),
    upsertUser(DEMO_USERS[2]),
  ]);
  await upsertUser(DEMO_USERS[3]);

  // Link doctor directly on user
  if (!patientUser.assignedDoctor || patientUser.assignedDoctor.toString() !== doctorUser._id.toString()) {
    patientUser.assignedDoctor = doctorUser._id;
    await patientUser.save();
  }

  // Patient medical profile
  let patientProfile = await Patient.findOne({ userId: patientUser._id });
  if (!patientProfile) {
    patientProfile = await Patient.create({
      userId: patientUser._id,
      dateOfBirth: new Date("1958-04-12"),
      gender: "female",
      bloodGroup: "B+",
      height: 162,
      weight: 64,
      medicalHistory: {
        chronicDiseases: ["Early-Stage Alzheimer's", "Hypertension"],
        allergies: ["Penicillin"],
        pastSurgeries: ["Cataract Surgery (2021)"],
        familyHistory: ["Diabetes"],
      },
      conditions: [
        {
          name: "Mild Alzheimer's Disease",
          status: "managed",
          severity: "moderate",
          diagnosedOn: new Date("2024-06-15"),
          notes: "Memory recall exercises and evening Donepezil routine.",
        },
        {
          name: "Hypertension",
          status: "managed",
          severity: "mild",
          diagnosedOn: new Date("2021-02-10"),
          notes: "Well controlled on daily Amlodipine.",
        },
      ],
      emergencyContact: {
        name: "Sara Ahmed",
        relation: "Daughter (Caregiver)",
        phone: "+92 321 4445566",
      },
      assignedCaregivers: [caregiverUser._id],
    });
    console.log("✅ Created patient medical profile.");
  } else if (!patientProfile.assignedCaregivers.some((id) => id.toString() === caregiverUser._id.toString())) {
    patientProfile.assignedCaregivers.push(caregiverUser._id);
    await patientProfile.save();
  }

  // Connection Request (patient <-> caregiver)
  const existingConn = await ConnectionRequest.findOne({
    patientId: patientUser._id,
    caregiverId: caregiverUser._id,
  });
  if (!existingConn) {
    await ConnectionRequest.create({
      patientId: patientUser._id,
      caregiverId: caregiverUser._id,
      status: "accepted",
    });
  } else if (existingConn.status !== "accepted") {
    existingConn.status = "accepted";
    await existingConn.save();
  }

  // Doctor <-> Patient link
  const existingDocLink = await DoctorPatientLink.findOne({
    doctorId: doctorUser._id,
    patientUserId: patientUser._id,
  });
  if (!existingDocLink) {
    await DoctorPatientLink.create({
      doctorId: doctorUser._id,
      patientUserId: patientUser._id,
      status: "accepted",
      requestedBy: "patient",
      message: "Please supervise my memory and blood pressure medications.",
      respondedAt: new Date(),
    });
  } else if (existingDocLink.status !== "accepted") {
    existingDocLink.status = "accepted";
    existingDocLink.respondedAt = new Date();
    await existingDocLink.save();
  }

  // Medications
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - 30);
  startDate.setHours(0, 0, 0, 0);

  const medSpecs = [
    {
      medicineName: "Donepezil",
      dosage: "5mg",
      frequency: "daily",
      timeOfDay: ["Night"],
      startDate,
      description: "Cognitive memory support for Alzheimer's",
      notes: "Take before bedtime with water.",
      addedBy: doctorUser._id,
      addedByRole: "doctor",
    },
    {
      medicineName: "Amlodipine",
      dosage: "5mg",
      frequency: "daily",
      timeOfDay: ["Morning"],
      startDate,
      description: "Blood pressure control",
      notes: "Take after breakfast.",
      addedBy: doctorUser._id,
      addedByRole: "doctor",
    },
    {
      medicineName: "Vitamin B12",
      dosage: "500mcg",
      frequency: "daily",
      timeOfDay: ["Morning", "Evening"],
      startDate,
      description: "Nerve and energy supplement",
      notes: "Take with meals.",
      addedBy: caregiverUser._id,
      addedByRole: "caregiver",
    },
  ];

  const meds = [];
  for (const spec of medSpecs) {
    let med = await Medication.findOne({ userId: patientUser._id, medicineName: spec.medicineName });
    if (!med) {
      med = await Medication.create({ ...spec, userId: patientUser._id, patientId: patientProfile._id });
    }
    meds.push(med);
  }
  console.log(`✅ Ensured ${meds.length} medications.`);

  // Vitals (last 7 days)
  const vitalsCount = await Vitals.countDocuments({ patientId: patientUser._id });
  if (vitalsCount === 0) {
    const vitalsDocs = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      vitalsDocs.push({
        patientId: patientUser._id,
        bloodPressure: { systolic: 122 + (i % 5) * 2, diastolic: 78 + (i % 3) * 2 },
        heartRate: 70 + (i % 6),
        bloodSugar: 96 + (i % 8) * 2,
        weight: 64,
        temperature: 36.6,
        oxygenLevel: 97 + (i % 3),
        note: i === 0 ? "Feeling calm and rested today." : "Routine morning check.",
        recordedAt: d,
      });
    }
    await Vitals.insertMany(vitalsDocs);
    console.log("✅ Seeded 7 days of vitals.");
  }

  // Adherence logs (last 14 days with realistic misses/delays for AI insights)
  const existingLogs = await AdherenceLog.countDocuments({ userId: patientUser._id });
  if (existingLogs < 10) {
    for (let i = 13; i >= 1; i--) {
      const day = new Date();
      day.setDate(day.getDate() - i);
      day.setHours(0, 0, 0, 0);
      for (const med of meds) {
        for (const slot of med.timeOfDay) {
          let status = "taken";
          if (slot === "Evening" && (i === 1 || i === 2 || i === 5 || i === 6)) status = "missed";
          else if (slot === "Night" && (i === 3 || i === 8)) status = "delayed";
          else if (slot === "Morning" && i === 10) status = "skipped";

          const scheduled = new Date(day);
          scheduled.setHours(slot === "Morning" ? 8 : slot === "Afternoon" ? 13 : slot === "Evening" ? 18 : 21, 0, 0, 0);

          await AdherenceLog.findOneAndUpdate(
            { userId: patientUser._id, medicationId: med._id, date: day, timeOfDay: slot },
            {
              $setOnInsert: {
                patientId: patientProfile._id,
                status,
                scheduledTime: scheduled,
                confirmedAt: status === "taken" || status === "delayed" ? new Date(scheduled.getTime() + (status === "delayed" ? 40 : 5) * 60000) : null,
                delayMinutes: status === "delayed" ? 40 : 0,
                loggedBy: status === "missed" ? "system" : "self",
                loggedByUserId: status === "missed" ? null : patientUser._id,
              },
            },
            { upsert: true, new: true }
          );
        }
      }
    }
    console.log("✅ Seeded 14 days of adherence logs.");
  }

  // Emergency contacts
  const contactCount = await EmergencyContact.countDocuments({ patientUserId: patientUser._id });
  if (contactCount === 0) {
    await EmergencyContact.insertMany([
      {
        patientUserId: patientUser._id,
        name: "Sara Ahmed",
        relation: "Daughter (Caregiver)",
        phone: "+92 321 4445566",
        email: "caregiver@medtracker.com",
        isPrimary: true,
        canReceiveAlerts: true,
      },
      {
        patientUserId: patientUser._id,
        name: "Dr. Hamza Tariq",
        relation: "Neurologist",
        phone: "+92 333 7778899",
        email: "doctor@medtracker.com",
        isPrimary: false,
        canReceiveAlerts: true,
      },
    ]);
    console.log("✅ Seeded emergency contacts.");
  }

  // Mood tracking
  const moodCount = await MoodTracking.countDocuments({ patientUserId: patientUser._id });
  if (moodCount === 0) {
    const entries = [
      { mood: "happy", energyLevel: 4, notes: "Enjoyed morning walk and tea.", daysAgo: 4 },
      { mood: "calm", energyLevel: 4, notes: "Slept well last night.", daysAgo: 3 },
      { mood: "confused", energyLevel: 2, notes: "Briefly unsure about evening tablets.", daysAgo: 2 },
      { mood: "anxious", energyLevel: 3, notes: "Felt nervous before clinic call.", daysAgo: 1 },
      { mood: "calm", energyLevel: 4, notes: "Better after talking to Sara.", daysAgo: 0 },
    ];
    await MoodTracking.insertMany(
      entries.map((e) => {
        const d = new Date();
        d.setDate(d.getDate() - e.daysAgo);
        return {
          patientUserId: patientUser._id,
          mood: e.mood,
          energyLevel: e.energyLevel,
          notes: e.notes,
          loggedBy: "self",
          loggedByUserId: patientUser._id,
          date: d,
        };
      })
    );
    console.log("✅ Seeded mood entries.");
  }

  // Cognitive assessments
  const cogCount = await CognitiveAssessment.countDocuments({ patientUserId: patientUser._id });
  if (cogCount === 0) {
    const olderDate = new Date();
    olderDate.setDate(olderDate.getDate() - 14);
    await CognitiveAssessment.insertMany([
      {
        patientUserId: patientUser._id,
        assessedBy: doctorUser._id,
        assessedByRole: "doctor",
        assessmentType: "mini_mental",
        memoryScore: 7,
        orientationScore: 8,
        languageScore: 8,
        attentionScore: 7,
        score: 30,
        maxScore: 40,
        observations: "Cooperative and oriented to person and place.",
        recommendations: "Continue Donepezil 5mg at night and structured pillbox.",
        assessmentDate: olderDate,
      },
      {
        patientUserId: patientUser._id,
        assessedBy: caregiverUser._id,
        assessedByRole: "caregiver",
        assessmentType: "daily_check",
        memoryScore: 6,
        orientationScore: 8,
        languageScore: 8,
        attentionScore: 7,
        score: 29,
        maxScore: 40,
        observations: "Mild forgetfulness in the evening; morning routine strong.",
        recommendations: "Enable voice prompt reminders for evening dose.",
        assessmentDate: new Date(),
        declineFromPrevious: 3.3,
      },
    ]);
    console.log("✅ Seeded cognitive assessments.");
  }

  // Caregiver & Doctor notes
  if ((await CaregiverNote.countDocuments({ patientUserId: patientUser._id })) === 0) {
    await CaregiverNote.create({
      caregiverId: caregiverUser._id,
      patientUserId: patientUser._id,
      noteType: "medication",
      title: "Evening Vitamin B12 Missed Twice",
      content: "Ayesha felt tired around 6 PM and forgot the evening Vitamin B12. Consider moving it to lunch time.",
      severity: "medium",
      tags: ["evening", "adherence"],
    });
  }

  if ((await DoctorNote.countDocuments({ patientUserId: patientUser._id })) === 0) {
    await DoctorNote.create({
      doctorId: doctorUser._id,
      patientUserId: patientUser._id,
      noteType: "follow_up",
      title: "Monthly Neurology Review",
      content: "Blood pressure stable and memory scores steady. Continue current regimen; review evening reminders in 4 weeks.",
      diagnosis: "Mild Alzheimer's Disease",
      followUpDate: new Date(Date.now() + 28 * 86400000),
    });
  }

  // Prescriptions (1 verified + 1 pending)
  if ((await Prescription.countDocuments({ patientUserId: patientUser._id })) === 0) {
    await Prescription.insertMany([
      {
        patientUserId: patientUser._id,
        uploadedBy: doctorUser._id,
        uploadedByRole: "doctor",
        doctorId: doctorUser._id,
        doctorName: "Dr. Hamza Tariq",
        title: "Neurology Maintenance Rx",
        diagnosis: "Mild Alzheimer's Disease & Hypertension",
        notes: "Maintain consistent sleep and meal schedule.",
        rawText: "Tab. Donepezil 5mg OD at night for 30 days\nTab. Amlodipine 5mg OD morning for 30 days",
        medications: [
          {
            medicineName: "Donepezil",
            dosage: "5mg",
            frequency: "daily",
            timeOfDay: ["Night"],
            durationDays: 30,
            instructions: "Take at bedtime",
            confidence: 0.98,
          },
          {
            medicineName: "Amlodipine",
            dosage: "5mg",
            frequency: "daily",
            timeOfDay: ["Morning"],
            durationDays: 30,
            instructions: "After breakfast",
            confidence: 0.96,
          },
        ],
        status: "verified",
        verifiedBy: doctorUser._id,
        verifiedAt: new Date(),
        verificationNote: "Approved by treating neurologist.",
        appliedAt: startDate,
        history: [
          { action: "created", byUserId: doctorUser._id, byRole: "doctor", note: "Issued by Dr. Hamza Tariq" },
          { action: "verified", byUserId: doctorUser._id, byRole: "doctor", note: "Approved on issue" },
        ],
      },
      {
        patientUserId: patientUser._id,
        uploadedBy: patientUser._id,
        uploadedByRole: "patient",
        doctorName: "Clinic Visit Follow-up",
        title: "Vitamin D3 Supplement Note",
        diagnosis: "Bone & Immunity Support",
        notes: "Uploaded by patient for doctor verification.",
        rawText: "Cap. Vitamin D3 1000 IU once daily morning after breakfast for 60 days",
        medications: [
          {
            medicineName: "Vitamin D3",
            dosage: "1000 IU",
            frequency: "daily",
            timeOfDay: ["Morning"],
            durationDays: 60,
            instructions: "after breakfast",
            confidence: 0.95,
          },
        ],
        status: "pending",
        history: [{ action: "created", byUserId: patientUser._id, byRole: "patient", note: "Uploaded for review" }],
      },
    ]);
    console.log("✅ Seeded prescriptions.");
  }

  // Pending Medication Plan Change Request
  if ((await MedicationPlanRequest.countDocuments({ patientUserId: patientUser._id })) === 0 && meds[2]) {
    await MedicationPlanRequest.create({
      patientUserId: patientUser._id,
      requestedBy: patientUser._id,
      requestedByRole: "patient",
      reviewerId: doctorUser._id,
      reviewerRole: "doctor",
      type: "update",
      medicationId: meds[2]._id,
      medicationSnapshot: {
        medicineName: meds[2].medicineName,
        dosage: meds[2].dosage,
        frequency: meds[2].frequency,
        timeOfDay: meds[2].timeOfDay,
      },
      proposed: {
        medicineName: "Vitamin B12",
        dosage: "500mcg",
        frequency: "daily",
        timeOfDay: ["Morning", "Afternoon"],
      },
      reason: "Evening dose is often missed due to early bedtime; requesting move to afternoon.",
      status: "pending",
    });
    console.log("✅ Seeded medication plan request.");
  }

  // Sample Notifications
  if ((await Notification.countDocuments({ userId: patientUser._id })) === 0) {
    await Notification.insertMany([
      {
        userId: patientUser._id,
        type: "reminder",
        title: "⏰ Morning Medicine Reminder",
        message: "Time to take Amlodipine 5mg and Vitamin B12 500mcg after breakfast.",
        channel: "in_app",
        priority: "normal",
        isRead: false,
      },
      {
        userId: patientUser._id,
        type: "doctor_note",
        title: "🩺 Dr. Hamza Tariq added a follow-up note",
        message: "Monthly Neurology Review completed. Next follow-up in 4 weeks.",
        channel: "in_app",
        priority: "normal",
        fromUserId: doctorUser._id,
        isRead: false,
      },
    ]);
  }
  if ((await Notification.countDocuments({ userId: doctorUser._id })) === 0) {
    await Notification.create({
      userId: doctorUser._id,
      type: "prescription",
      title: "📄 Pending Prescription Verification",
      message: "Ayesha Khan uploaded Vitamin D3 Supplement Note for your review.",
      channel: "in_app",
      priority: "high",
      fromUserId: patientUser._id,
      isRead: false,
    });
  }
  if ((await Notification.countDocuments({ userId: caregiverUser._id })) === 0) {
    await Notification.create({
      userId: caregiverUser._id,
      type: "missed_dose",
      title: "⚠️ Evening Vitamin B12 Missed",
      message: "Ayesha Khan missed her evening Vitamin B12 dose yesterday. Check-in recommended.",
      channel: "in_app",
      priority: "high",
      fromUserId: patientUser._id,
      isRead: false,
    });
  }

  // Recalculate patient risk score
  await adherenceService.calculateRiskScore(patientUser._id);
  console.log("✅ Calculated risk score.");
  console.log("\n🎉 Demo seed complete!");
  console.log("   Patient   : patient@medtracker.com   / Health123");
  console.log("   Caregiver : caregiver@medtracker.com / Health123");
  console.log("   Doctor    : doctor@medtracker.com    / Health123");
  console.log("   Admin     : admin@medtracker.com     / Admin123");
  process.exit(0);
}

seed().catch((err) => {
  console.error("❌ Seed error:", err);
  process.exit(1);
});
