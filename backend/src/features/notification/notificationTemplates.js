/**
 * NOTIFICATION TEMPLATES — notificationTemplates.js
 * ===================================================
 * Smartwatch- & phone-optimized notification templates designed so alerts stay
 * crystal-clear and untruncated on round/compact screens (e.g. Mibro Lite via
 * Mibro Fit OS mirroring) as well as Android/iOS lock screens.
 */

const TEMPLATES = [
  {
    id: "watch_compact",
    name: "Mibro Lite Compact",
    badge: "Best for Watch",
    description: "Ultra-short title and front-loaded dose info so nothing gets cut off on a 1.3\" round smartwatch screen.",
    recommendedFor: "Mibro Lite & smartwatches",
    maxTitle: 28,
    maxBody: 88,
  },
  {
    id: "standard",
    name: "MedTracker Classic",
    badge: "Balanced",
    description: "Clean, informative layout tailored for both phone notification shade and smartwatch glance view.",
    recommendedFor: "Daily phone + watch use",
    maxTitle: 40,
    maxBody: 140,
  },
  {
    id: "caregiver_urgent",
    name: "Urgent Caregiver Alert",
    badge: "High Attention",
    description: "Action-first alerts with bold cues and stronger vibration pattern for missed doses & escalations.",
    recommendedFor: "Caregivers & emergencies",
    maxTitle: 36,
    maxBody: 120,
  },
  {
    id: "elderly_friendly",
    name: "Gentle Elderly Guide",
    badge: "Easy to Read",
    description: "Warm, calm, reassuring wording written in plain language for Alzheimer's patients.",
    recommendedFor: "Patients & seniors",
    maxTitle: 36,
    maxBody: 130,
  },
  {
    id: "clinical",
    name: "Doctor / Clinical Brief",
    badge: "Structured",
    description: "Compact structured clinical format showing event type, patient/med, dosage, and adherence action.",
    recommendedFor: "Doctors & professionals",
    maxTitle: 42,
    maxBody: 150,
  },
];

const VIBRATION_PATTERNS = {
  low: [120],
  normal: [180, 100, 180],
  high: [280, 120, 280, 120, 280],
  critical: [400, 100, 400, 100, 400, 100, 400],
};

const TYPE_META = {
  reminder: { emoji: "💊", watchLabel: "Dose Due", actionUrl: "/smart-reminders" },
  missed_dose: { emoji: "⚠️", watchLabel: "Missed Dose", actionUrl: "/smart-reminders" },
  escalation: { emoji: "🚨", watchLabel: "URGENT ALERT", actionUrl: "/notifications" },
  ai_alert: { emoji: "🔮", watchLabel: "AI Risk Alert", actionUrl: "/ai-insights" },
  prescription: { emoji: "📄", watchLabel: "Prescription", actionUrl: "/prescriptions" },
  plan_request: { emoji: "📝", watchLabel: "Plan Request", actionUrl: "/medication-plans" },
  doctor_note: { emoji: "🩺", watchLabel: "Doctor Note", actionUrl: "/notifications" },
  cognitive_alert: { emoji: "🧠", watchLabel: "Cognitive Alert", actionUrl: "/dashboard/caregiver/cognitive" },
  behavioral_alert: { emoji: "👁️", watchLabel: "Behavior Alert", actionUrl: "/dashboard/caregiver/monitoring" },
  mood_update: { emoji: "💖", watchLabel: "Mood Update", actionUrl: "/mood" },
  system: { emoji: "🔔", watchLabel: "MedTracker", actionUrl: "/push-alerts" },
};

const truncate = (str, max) => {
  const s = String(str || "").replace(/\s+/g, " ").trim();
  if (s.length <= max) return s;
  return s.slice(0, Math.max(0, max - 1)).trimEnd() + "…";
};

const stripLeadingEmoji = (s) =>
  String(s || "")
    .replace(/^[\p{Emoji_Presentation}\p{Extended_Pictographic}\s•·:|\-]+/u, "")
    .trim();

const formatForPush = ({
  templateId = "watch_compact",
  type = "system",
  title = "",
  message = "",
  priority = "normal",
  watchMode = true,
  vibrationEnabled = true,
  metadata = {},
} = {}) => {
  const meta = TYPE_META[type] || TYPE_META.system;
  const tpl = TEMPLATES.find((t) => t.id === templateId) || TEMPLATES[0];
  const cleanTitle = stripLeadingEmoji(title) || meta.watchLabel;
  const cleanMsg = String(message || "").replace(/\s+/g, " ").trim();
  const med = metadata.medicineName || metadata.medicationName || "";
  const dose = metadata.dosage || "";
  const slot = metadata.timeOfDay || "";

  let outTitle = `${meta.emoji} ${cleanTitle}`;
  let outBody = cleanMsg || "Open MedTracker for details.";

  if (templateId === "watch_compact") {
    outTitle = `${meta.emoji} ${meta.watchLabel}${slot ? ` • ${slot}` : ""}`;
    if (med) {
      outBody = `${med}${dose ? ` ${dose}` : ""} — ${type === "missed_dose" ? "Missed! Check now." : type === "escalation" ? "URGENT check-in!" : "Take now & confirm."}`;
    } else {
      outBody = cleanMsg || "Check MedTracker now.";
    }
  } else if (templateId === "caregiver_urgent") {
    outTitle = `${priority === "critical" ? "🚨" : meta.emoji} ACTION: ${meta.watchLabel.toUpperCase()}`;
    outBody = med
      ? `${med}${dose ? ` (${dose})` : ""}${slot ? ` [${slot}]` : ""}. ${cleanMsg || "Verify patient immediately."}`
      : `Check now: ${cleanMsg || cleanTitle}`;
  } else if (templateId === "elderly_friendly") {
    outTitle = `${meta.emoji} Gentle Reminder`;
    outBody = med
      ? `Hello! It's time for your ${med}${dose ? ` (${dose})` : ""}. Have it with water and tap Taken.`
      : `Hello! ${cleanMsg || cleanTitle}`;
  } else if (templateId === "clinical") {
    outTitle = `${meta.emoji} [${priority.toUpperCase()}] ${meta.watchLabel}`;
    outBody = med
      ? `Rx: ${med} ${dose} | Slot: ${slot || "Now"} | ${cleanMsg || "Review adherence."}`
      : `${cleanTitle} — ${cleanMsg}`;
  }

  // Enforce compact bounds when Watch Mode is enabled
  const finalTitle = truncate(outTitle, watchMode ? tpl.maxTitle : 60);
  const finalBody = truncate(outBody, watchMode ? tpl.maxBody : 220);

  const actions =
    type === "reminder" || type === "missed_dose"
      ? [
          { action: "taken", title: "✅ Taken" },
          { action: "later", title: "⏰ Snooze 15m" },
        ]
      : [{ action: "open", title: "Open MedTracker" }];

  return {
    templateId: tpl.id,
    title: finalTitle,
    body: finalBody,
    tag: `medtracker-${type}-${metadata.medicationId || "general"}`,
    renotify: priority === "high" || priority === "critical" || type === "reminder",
    requireInteraction: priority === "critical" || priority === "high" || type === "missed_dose",
    vibrate: vibrationEnabled ? VIBRATION_PATTERNS[priority] || VIBRATION_PATTERNS.normal : [],
    icon: "/icon-192.svg",
    badge: "/icon-192.svg",
    url: meta.actionUrl,
    actions,
    timestamp: Date.now(),
  };
};

const SAMPLE_EVENTS = {
  reminder: {
    type: "reminder",
    priority: "normal",
    title: "Morning Medication Reminder",
    message: "Take Donepezil 5mg after breakfast with a glass of water.",
    metadata: { medicineName: "Donepezil", dosage: "5mg", timeOfDay: "Morning" },
  },
  missed_dose: {
    type: "missed_dose",
    priority: "high",
    title: "Missed Dose Alert",
    message: "Ayesha Khan missed Vitamin B12 500mcg (Evening). Please check in.",
    metadata: { medicineName: "Vitamin B12", dosage: "500mcg", timeOfDay: "Evening" },
  },
  escalation: {
    type: "escalation",
    priority: "critical",
    title: "Escalation — Unconfirmed Dose",
    message: "30 mins passed with no confirmation for Amlodipine 5mg.",
    metadata: { medicineName: "Amlodipine", dosage: "5mg", timeOfDay: "Morning" },
  },
  ai_alert: {
    type: "ai_alert",
    priority: "high",
    title: "AI Missed-Dose Prediction",
    message: "72% chance of missing Evening Vitamin B12 today based on recent trend.",
    metadata: { medicineName: "Vitamin B12", dosage: "500mcg", timeOfDay: "Evening" },
  },
  prescription: {
    type: "prescription",
    priority: "normal",
    title: "Prescription Verified",
    message: "Dr. Hamza Tariq verified Neurology Maintenance Rx. Ready to apply.",
    metadata: {},
  },
};

const getTemplatesWithPreviews = (sampleType = "reminder") => {
  const sample = SAMPLE_EVENTS[sampleType] || SAMPLE_EVENTS.reminder;
  return TEMPLATES.map((tpl) => ({
    ...tpl,
    preview: formatForPush({ templateId: tpl.id, watchMode: true, vibrationEnabled: true, ...sample }),
  }));
};

module.exports = {
  TEMPLATES,
  VIBRATION_PATTERNS,
  SAMPLE_EVENTS,
  formatForPush,
  getTemplatesWithPreviews,
};
