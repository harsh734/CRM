import { z } from "zod";

import { generateStructuredGeminiResponse } from "@/lib/gemini";
import type {
  AiCopilotReply,
  AiDashboardInsight,
  AiLeadInsight,
  DashboardSnapshot,
  LeadWithAssignee,
} from "@/lib/types";
import { formatDate } from "@/lib/utils";

const dashboardActionObjectSchema = z.object({
  leadId: z.string().min(1),
  title: z.string().min(1).max(120),
  reason: z.string().min(1).max(220),
  nextStep: z.string().min(1).max(220),
});

const dashboardActionSchema = z.union([dashboardActionObjectSchema, z.string().min(1).max(420)]);

const dashboardInsightSchema = z
  .object({
    overview: z.string().min(1).max(500),
    immediateActions: z.array(dashboardActionSchema).max(5),
    pipelineRisks: z.array(z.string().min(1).max(220)).max(5),
    adminRecommendations: z.array(z.string().min(1).max(220)).max(5),
  })
  .transform((value): AiDashboardInsight => ({
    ...value,
    immediateActions: value.immediateActions.map((action, index) =>
      typeof action === "string" ? normalizeDashboardAction(action, index + 1) : action,
    ),
  }));

const leadInsightSchema = z
  .object({
    summary: z.string().min(1).max(420),
    nextAction: z.string().min(1).max(220),
    attentionLevel: z.preprocess(
      (value) => (typeof value === "string" && value.trim() ? value : "Medium"),
      z.string().min(1).max(240),
    ),
    conversionSignal: z.preprocess(
      (value) => (typeof value === "string" && value.trim() ? value : "Possible"),
      z.string().min(1).max(240),
    ),
    missingInformation: z.array(z.string().min(1).max(160)).max(6),
    commercialObservation: z.string().min(1).max(260),
  })
  .transform((value): AiLeadInsight => ({
    ...value,
    attentionLevel: normalizeAttentionLevel(value.attentionLevel),
    conversionSignal: normalizeConversionSignal(value.conversionSignal),
  }));

const copilotLeadReferenceObjectSchema = z
  .object({
    leadId: z.preprocess((value) => sanitizeCopilotString(value, "LEAD"), z.string().min(1).max(240)),
    company: z.preprocess(
      (value) => sanitizeCopilotString(value, "Responsive lead"),
      z.string().min(1).max(320),
    ),
    status: z.preprocess((value) => sanitizeCopilotString(value, "Not set"), z.string().min(1).max(160)),
    priority: z.preprocess(
      (value) => sanitizeCopilotString(value, "Not set"),
      z.string().min(1).max(160),
    ),
    assignedPerson: z.preprocess(
      (value) => sanitizeCopilotString(value, "Unassigned"),
      z.string().min(1).max(320),
    ),
    nextFollowUp: z.preprocess(
      (value) => sanitizeCopilotString(value, "Not set"),
      z.string().min(1).max(160),
    ),
    whyItMatters: z.preprocess(
      (value) => sanitizeCopilotString(value, "Important CRM lead to review."),
      z.string().min(1).max(600),
    ),
  })
  .transform((value) => ({
    ...value,
    leadId: compactCopilotString(value.leadId, 80),
    company: compactCopilotString(value.company, 140),
    status: compactCopilotString(value.status, 80),
    priority: compactCopilotString(value.priority, 80),
    assignedPerson: compactCopilotString(value.assignedPerson, 140),
    nextFollowUp: compactCopilotString(value.nextFollowUp, 80),
    whyItMatters: compactCopilotString(value.whyItMatters, 220),
  }));

const copilotLeadReferenceSchema = z.union([
  copilotLeadReferenceObjectSchema,
  z.string().min(1).max(600).transform((value) => normalizeCopilotLeadReference(value)),
]);

const copilotReplySchema = z
  .object({
    answer: z.preprocess(
      (value) => sanitizeCopilotString(value, "No CRM answer was prepared."),
      z.string().min(1).max(4000),
    ),
    highlights: z.preprocess(
      (value) => normalizeStringArray(value),
      z.array(z.preprocess((value) => sanitizeCopilotString(value, "CRM highlight"), z.string().min(1).max(500))).max(5),
    ),
    leadReferences: z.preprocess(
      (value) => normalizeObjectArray(value),
      z.array(copilotLeadReferenceSchema).max(5),
    ),
    suggestedPrompts: z.preprocess(
      (value) => normalizeStringArray(value),
      z.array(
        z.preprocess(
          (value) => sanitizeCopilotString(value, "Show today's follow-up work"),
          z.string().min(1).max(280),
        ),
      ).max(4),
    ),
  })
  .transform((value): AiCopilotReply => ({
    answer: compactCopilotString(value.answer, 900),
    highlights: value.highlights.map((item) => compactCopilotString(item, 220)).slice(0, 5),
    leadReferences: value.leadReferences.slice(0, 5),
    suggestedPrompts: value.suggestedPrompts.map((item) => compactCopilotString(item, 120)).slice(0, 4),
  }));

const DASHBOARD_SYSTEM_INSTRUCTION = `
You are assisting Responsive Industries management inside an internal CRM.
Analyze lead pipeline data and return only strict JSON.
Be practical, concise, and operations-focused.
Never invent facts not supported by the provided lead data.
Prioritize follow-up discipline, quotation movement, stalled negotiations, and likely conversion opportunities.
`;

const LEAD_SYSTEM_INSTRUCTION = `
You are assisting Responsive Industries sales management inside an internal CRM.
Analyze one lead and return only strict JSON.
Be practical, concise, and commercially aware.
Do not invent information.
Focus on what is happening, what should happen next, and what is missing.
`;

const COPILOT_SYSTEM_INSTRUCTION = `
You are CRM Copilot for Responsive Industries.
You help internal sales and management users with day-to-day CRM questions.
Return only strict JSON.
Be practical, precise, and read-only.
Never invent data that is not present in the provided CRM snapshot and lead records.
Prefer short operational answers, highlight concrete follow-ups, and mention lead IDs when relevant.
`;

export async function generateDashboardInsight(snapshot: DashboardSnapshot): Promise<AiDashboardInsight> {
  const prompt = [
    "Create an internal CRM AI brief for Responsive Industries.",
    "Return JSON only.",
    "",
    `Total leads: ${snapshot.totalLeads}`,
    `Today's leads: ${snapshot.todayLeads}`,
    `Pending follow-up: ${snapshot.pendingFollowUps}`,
    `Hot leads: ${snapshot.hotLeads}`,
    `Assigned leads: ${snapshot.assignedLeads}`,
    `Quotation sent leads: ${snapshot.quotationSentLeads}`,
    `Active negotiations: ${snapshot.activeNegotiations}`,
    "",
    "Source mix:",
    ...snapshot.sourceWise.slice(0, 8).map((item) => `- ${item.label}: ${item.value}`),
    "",
    "Status mix:",
    ...snapshot.statusWise.slice(0, 8).map((item) => `- ${item.label}: ${item.value}`),
    "",
    "Application mix:",
    ...snapshot.applicationWise.slice(0, 8).map((item) => `- ${item.label}: ${item.value}`),
    "",
    "Negotiation mix:",
    ...snapshot.negotiationWise.slice(0, 8).map((item) => `- ${item.label}: ${item.value}`),
    "",
    "Recent leads:",
    ...snapshot.recentLeads.slice(0, 8).map((lead) => buildLeadDigest(lead)),
    "",
    "Output rules:",
    '- "overview" should be a short management summary.',
    '- "immediateActions" should mention concrete lead IDs and actions.',
    '- "pipelineRisks" should mention what is slipping or stuck.',
    '- "adminRecommendations" should be process-oriented next steps for the admin team.',
  ].join("\n");

  return generateStructuredGeminiResponse(prompt, dashboardInsightSchema, DASHBOARD_SYSTEM_INSTRUCTION);
}

export async function generateLeadInsight(lead: LeadWithAssignee): Promise<AiLeadInsight> {
  const prompt = [
    "Create an internal CRM AI lead brief for Responsive Industries.",
    "Return JSON only.",
    "",
    buildLeadDigest(lead),
    "",
    "Detailed fields:",
    `Customer: ${lead.customer_name ?? "Not provided"}`,
    `Company: ${lead.company_name ?? "Not provided"}`,
    `Email: ${lead.email ?? "Not provided"}`,
    `Phone: ${lead.phone ?? "Not provided"}`,
    `Product interest: ${lead.product_interest ?? "Not provided"}`,
    `Requirement: ${lead.requirement ?? "Not provided"}`,
    `Assigned person: ${lead.assigned_person_name ?? "Unassigned"}`,
    `Last follow-up: ${formatDate(lead.last_followup_date)}`,
    `Next follow-up: ${formatDate(lead.next_followup_date)}`,
    `Notes: ${lead.notes ?? "Not provided"}`,
    `Application: ${lead.application_segment ?? "Not set"}`,
    `Quotation sent: ${lead.quotation_sent ? "Yes" : "No"}`,
    `Quoted value: ${formatCommercialValue(lead)}`,
    `Pricing basis: ${lead.pricing_basis ?? "Not set"}`,
    `Quoted rate: ${lead.quoted_rate ?? "Not set"}`,
    `Negotiation status: ${lead.negotiation_status ?? "Not set"}`,
    `Quotation number: ${lead.quotation_number ?? "Not set"}`,
    `Quotation date: ${formatDate(lead.quotation_date)}`,
    `Outcome reason: ${lead.outcome_reason ?? "Not set"}`,
    `Commercial notes: ${lead.commercial_notes ?? "Not set"}`,
    "",
    "Output rules:",
    '- "summary" should explain the current lead situation in business language.',
    '- "nextAction" should say the single best next move.',
    '- "attentionLevel" must always be present.',
    '- "conversionSignal" must always be present.',
    '- "missingInformation" should list only genuinely missing or weak data.',
    '- "commercialObservation" should mention quote / negotiation position if relevant.',
  ].join("\n");

  return generateStructuredGeminiResponse(prompt, leadInsightSchema, LEAD_SYSTEM_INSTRUCTION);
}

export async function generateCopilotReply(
  question: string,
  snapshot: DashboardSnapshot,
  leads: LeadWithAssignee[],
  history: Array<{ role: "user" | "assistant"; content: string }> = [],
): Promise<AiCopilotReply> {
  const shortlistedLeads = selectCopilotLeads(leads, question).slice(0, 18);
  const recentConversation = history.slice(-4);

  const prompt = [
    "Answer this CRM user question using only the supplied Responsive Industries CRM data.",
    "Return JSON only.",
    "",
    `Question: ${question}`,
    "",
    `Visible total leads: ${snapshot.totalLeads}`,
    `Today's leads: ${snapshot.todayLeads}`,
    `Pending follow-up: ${snapshot.pendingFollowUps}`,
    `Hot leads: ${snapshot.hotLeads}`,
    `Assigned leads: ${snapshot.assignedLeads}`,
    `Quotation sent leads: ${snapshot.quotationSentLeads}`,
    `Active negotiations: ${snapshot.activeNegotiations}`,
    "",
    "Source mix:",
    ...snapshot.sourceWise.slice(0, 8).map((item) => `- ${item.label}: ${item.value}`),
    "",
    "Status mix:",
    ...snapshot.statusWise.slice(0, 8).map((item) => `- ${item.label}: ${item.value}`),
    "",
    "Recent conversation:",
    ...(recentConversation.length > 0
      ? recentConversation.map((entry) => `- ${entry.role}: ${entry.content}`)
      : ["- No prior conversation."]),
    "",
    "Relevant leads:",
    ...shortlistedLeads.map((lead) => buildCopilotLeadRecord(lead)),
    "",
    "Output rules:",
    '- "answer" should directly answer the question in business language.',
    '- "highlights" should list the most useful short takeaways.',
    '- "leadReferences" should include only leads that matter to the answer.',
    '- "suggestedPrompts" should offer 2 to 4 practical next questions.',
  ].join("\n");

  return generateStructuredGeminiResponse(prompt, copilotReplySchema, COPILOT_SYSTEM_INSTRUCTION);
}

export function generateFallbackCopilotReply(
  question: string,
  snapshot: DashboardSnapshot,
  leads: LeadWithAssignee[],
): AiCopilotReply {
  const shortlistedLeads = selectCopilotLeads(leads, question).slice(0, 3);
  const normalizedQuestion = question.toLowerCase();

  let answer = `You currently have ${snapshot.totalLeads} visible leads, ${snapshot.pendingFollowUps} pending follow-ups, ${snapshot.hotLeads} hot leads, and ${snapshot.quotationSentLeads} leads with quotations sent.`;
  let highlights = [
    `${snapshot.pendingFollowUps} leads need follow-up attention.`,
    `${snapshot.hotLeads} leads are marked hot.`,
    `${snapshot.activeNegotiations} leads are in active commercial negotiation.`,
  ];

  if (normalizedQuestion.includes("follow-up")) {
    answer = `There are ${snapshot.pendingFollowUps} visible leads currently needing follow-up. Start with the leads below because they are the strongest operational priorities right now.`;
    highlights = [
      `${snapshot.pendingFollowUps} leads need follow-up.`,
      `${snapshot.hotLeads} hot leads should be checked first.`,
      `${snapshot.assignedLeads} leads are already assigned.`,
    ];
  } else if (normalizedQuestion.includes("hot")) {
    answer = `There are ${snapshot.hotLeads} hot visible leads in your CRM view. Prioritize the hot leads below, especially any without recent follow-up or quotation progress.`;
    highlights = [
      `${snapshot.hotLeads} leads are marked hot.`,
      `${snapshot.quotationSentLeads} leads already have quotations sent.`,
      `${snapshot.activeNegotiations} leads are still moving commercially.`,
    ];
  } else if (normalizedQuestion.includes("quotation")) {
    answer = `There are ${snapshot.quotationSentLeads} visible leads where quotation flow is already active. Review the referenced leads for quotation progress, negotiation, and next commercial action.`;
    highlights = [
      `${snapshot.quotationSentLeads} quotation-stage leads are visible.`,
      `${snapshot.activeNegotiations} leads are still under negotiation.`,
      `${snapshot.pendingFollowUps} leads still need operational follow-up.`,
    ];
  } else if (normalizedQuestion.includes("assigned")) {
    answer = `There are ${snapshot.assignedLeads} visible leads already assigned. The referenced leads are worth checking first for current ownership, follow-up discipline, and note quality.`;
    highlights = [
      `${snapshot.assignedLeads} leads are assigned.`,
      `${snapshot.pendingFollowUps} assigned or visible leads may still need follow-up.`,
      `${snapshot.todayLeads} new leads were received today.`,
    ];
  }

  return {
    answer,
    highlights,
    leadReferences: shortlistedLeads.map((lead) => ({
      leadId: lead.lead_id,
      company: lead.company_name || lead.customer_name || "Responsive lead",
      status: lead.status,
      priority: lead.priority,
      assignedPerson: lead.assigned_person_name || "Unassigned",
      nextFollowUp: formatDate(lead.next_followup_date),
      whyItMatters: compactCopilotString(
        lead.requirement || lead.notes || "Operationally relevant lead to review next.",
        220,
      ),
    })),
    suggestedPrompts: [
      "Which leads need follow-up today?",
      "Show hot leads with no quotation sent",
      "Which assigned leads have weak notes?",
    ],
  };
}

function buildLeadDigest(lead: LeadWithAssignee) {
  return [
    `Lead ID: ${lead.lead_id}`,
    `Company: ${lead.company_name ?? "Not provided"}`,
    `Customer: ${lead.customer_name ?? "Not provided"}`,
    `Source: ${lead.source}`,
    `Status: ${lead.status}`,
    `Priority: ${lead.priority}`,
    `Assigned: ${lead.assigned_person_name ?? "Unassigned"}`,
    `Next follow-up: ${formatDate(lead.next_followup_date)}`,
    `Requirement: ${lead.requirement ?? "Not provided"}`,
  ].join(" | ");
}

function formatCommercialValue(lead: LeadWithAssignee) {
  if (lead.estimated_value == null) {
    return "Not set";
  }

  const formattedValue = lead.estimated_value.toLocaleString("en-IN");
  return [lead.currency, formattedValue].filter(Boolean).join(" ") || formattedValue;
}

function normalizeDashboardAction(action: string, sequence: number) {
  const compactAction = action.trim().replace(/\s+/g, " ");
  const leadIdMatch = compactAction.match(/\b([A-Z]{2,}[-/ ]?\d{2,}|\d{3,})\b/i);
  const title = compactAction.split(/[.:|-]/)[0]?.trim() || `Action ${sequence}`;
  const reason = compactAction.slice(0, 220);

  return {
    leadId: leadIdMatch?.[1]?.replace(/\s+/g, "") ?? `ACTION-${sequence}`,
    title: title.slice(0, 120),
    reason,
    nextStep: reason,
  };
}

function normalizeAttentionLevel(value: string): AiLeadInsight["attentionLevel"] {
  const normalized = value.trim().toLowerCase();

  if (["high", "urgent", "critical", "immediate"].includes(normalized)) {
    return "High";
  }

  if (["low", "minor", "routine"].includes(normalized)) {
    return "Low";
  }

  return "Medium";
}

function normalizeConversionSignal(value: string): AiLeadInsight["conversionSignal"] {
  const normalized = value.trim().toLowerCase();

  if (
    ["likely", "strong", "high", "high chance", "promising", "positive"].includes(normalized) ||
    normalized.includes("likely")
  ) {
    return "Likely";
  }

  if (
    ["at risk", "risk", "risky", "weak", "slipping", "uncertain"].includes(normalized) ||
    normalized.includes("risk")
  ) {
    return "At Risk";
  }

  if (
    ["dormant", "stalled", "inactive", "cold", "closed"].includes(normalized) ||
    normalized.includes("dormant")
  ) {
    return "Dormant";
  }

  return "Possible";
}

function selectCopilotLeads(leads: LeadWithAssignee[], question: string) {
  const normalizedQuestion = question.trim().toLowerCase();

  const scoredLeads = leads.map((lead, index) => {
    const searchableText = [
      lead.lead_id,
      lead.customer_name,
      lead.company_name,
      lead.source,
      lead.status,
      lead.priority,
      lead.assigned_person_name,
      lead.requirement,
      lead.notes,
      lead.application_segment,
      lead.country,
      lead.negotiation_status,
      lead.commercial_notes,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    let score = 0;

    if (!normalizedQuestion) {
      score += 1;
    }

    normalizedQuestion.split(/\s+/).filter(Boolean).forEach((term) => {
      if (term.length >= 3 && searchableText.includes(term)) {
        score += 4;
      }
    });

    if (lead.priority === "Hot") {
      score += 3;
    }

    if (lead.status === "Follow-up" || lead.status === "Quotation Sent") {
      score += 2;
    }

    if (lead.next_followup_date) {
      score += 1;
    }

    return { lead, score, index };
  });

  return scoredLeads
    .sort((left, right) => {
      if (right.score !== left.score) {
        return right.score - left.score;
      }

      return left.index - right.index;
    })
    .map((entry) => entry.lead);
}

function buildCopilotLeadRecord(lead: LeadWithAssignee) {
  return [
    `Lead ID: ${lead.lead_id}`,
    `Company: ${lead.company_name ?? "Not provided"}`,
    `Customer: ${lead.customer_name ?? "Not provided"}`,
    `Source: ${lead.source}`,
    `Status: ${lead.status}`,
    `Priority: ${lead.priority}`,
    `Assigned: ${lead.assigned_person_name ?? "Unassigned"}`,
    `Next follow-up: ${formatDate(lead.next_followup_date)}`,
    `Quotation sent: ${lead.quotation_sent ? "Yes" : "No"}`,
    `Negotiation status: ${lead.negotiation_status ?? "Not set"}`,
    `Application: ${lead.application_segment ?? "Not set"}`,
    `Requirement: ${lead.requirement ?? "Not provided"}`,
    `Notes: ${lead.notes ?? "Not provided"}`,
  ].join(" | ");
}

function sanitizeCopilotString(value: unknown, fallback: string) {
  if (typeof value !== "string") {
    return fallback;
  }

  const trimmed = value.trim();
  return trimmed || fallback;
}

function compactCopilotString(value: string, maxLength: number) {
  const compact = value.replace(/\s+/g, " ").trim();
  return compact.length <= maxLength ? compact : `${compact.slice(0, maxLength - 3).trimEnd()}...`;
}

function normalizeStringArray(value: unknown) {
  if (Array.isArray(value)) {
    return value;
  }

  if (typeof value === "string" && value.trim()) {
    return [value];
  }

  return [];
}

function normalizeObjectArray(value: unknown) {
  if (Array.isArray(value)) {
    return value;
  }

  if (typeof value === "string" && value.trim()) {
    return [value];
  }

  return [];
}

function normalizeCopilotLeadReference(value: string) {
  const compactValue = compactCopilotString(value, 220);
  const leadIdMatch = compactValue.match(/\b([A-Z]{2,}[-/ ]?\d{2,}|\d{3,})\b/i);

  return {
    leadId: leadIdMatch?.[1]?.replace(/\s+/g, "") ?? "LEAD",
    company: "Responsive lead",
    status: "Not set",
    priority: "Not set",
    assignedPerson: "Unassigned",
    nextFollowUp: "Not set",
    whyItMatters: compactValue,
  };
}
