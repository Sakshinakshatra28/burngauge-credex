import { z } from 'zod';

export const PROVIDER_IDS = [
  'openai',
  'anthropic',
  'google',
  'mistral',
  'deepseek',
  'together',
] as const;

export const ProviderIdSchema = z.enum(PROVIDER_IDS);
export type ProviderId = z.infer<typeof ProviderIdSchema>;

export const PROVIDER_LABELS: Record<ProviderId, string> = {
  openai: 'OpenAI',
  anthropic: 'Anthropic',
  google: 'Google Gemini',
  mistral: 'Mistral AI',
  deepseek: 'DeepSeek',
  together: 'Together AI (Llama)',
};

export const MODEL_TIERS = ['flagship', 'mid', 'small'] as const;
export const ModelTierSchema = z.enum(MODEL_TIERS);
export type ModelTier = z.infer<typeof ModelTierSchema>;

export const TASK_TYPES = [
  'chat',
  'classification',
  'summarisation',
  'code_generation',
  'rag_qa',
  'agentic',
] as const;
export const TaskTypeSchema = z.enum(TASK_TYPES);
export type TaskType = z.infer<typeof TaskTypeSchema>;

export const TASK_TYPE_LABELS: Record<TaskType, string> = {
  chat: 'Chat & Customer Support',
  classification: 'Classification & Extraction',
  summarisation: 'Summarisation',
  code_generation: 'Code Generation',
  rag_qa: 'RAG & Q&A',
  agentic: 'Agentic / Multi-step',
};

export const QUALITY_REQUIREMENTS = [
  'must_stay_frontier',
  'good_enough',
  'cheapest_that_works',
] as const;
export const QualityRequirementSchema = z.enum(QUALITY_REQUIREMENTS);
export type QualityRequirement = z.infer<typeof QualityRequirementSchema>;

export const QUALITY_REQUIREMENT_LABELS: Record<QualityRequirement, string> = {
  must_stay_frontier: 'Must stay frontier',
  good_enough: 'Good enough is fine',
  cheapest_that_works: 'Cheapest that works',
};

export const TaskCapabilityLevelSchema = z.enum([
  'frontier',
  'good_enough',
  'basic',
  'unsuitable',
]);
export type TaskCapabilityLevel = z.infer<typeof TaskCapabilityLevelSchema>;

export const WorkloadLineInputSchema = z.object({
  id: z.string().min(1).max(64),
  name: z.string().trim().min(1, 'Workload name is required').max(120),
  provider: ProviderIdSchema,
  modelId: z.string().trim().min(1, 'Model is required').max(120),
  monthlyRequests: z
    .number()
    .int('Monthly requests must be a whole number')
    .min(1, 'Must be at least 1 request/month')
    .max(1_000_000_000, 'Maximum 1B requests/month'),
  avgInputTokens: z
    .number()
    .int('Average input tokens must be a whole number')
    .min(1, 'Must be at least 1 token')
    .max(2_000_000, 'Maximum 2M input tokens per request'),
  avgOutputTokens: z
    .number()
    .int('Average output tokens must be a whole number')
    .min(1, 'Must be at least 1 token')
    .max(200_000, 'Maximum 200k output tokens per request'),
  taskType: TaskTypeSchema,
  qualityRequirement: QualityRequirementSchema,
  repeatedPrefixPct: z.number().min(0).max(100),
  batchEligiblePct: z.number().min(0).max(100),
  inferredFields: z.array(z.string()).optional(),
});

export type WorkloadLineInput = z.infer<typeof WorkloadLineInputSchema>;

export const AnalyzeRequestSchema = z.object({
  workloads: z
    .array(WorkloadLineInputSchema)
    .min(1, 'Add at least one workload')
    .max(20, 'Maximum 20 workloads per analysis'),
});
export type AnalyzeRequest = z.infer<typeof AnalyzeRequestSchema>;

export const PlainEnglishIntakeRequestSchema = z.object({
  description: z
    .string()
    .trim()
    .min(10, 'Please enter at least 10 characters describing your workload')
    .max(1500, 'Maximum 1,500 characters per description'),
});
export type PlainEnglishIntakeRequest = z.infer<typeof PlainEnglishIntakeRequestSchema>;

export const PlainEnglishIntakeResponseSchema = z.object({
  workloads: z.array(WorkloadLineInputSchema).min(1).max(10),
  notes: z.array(z.string()).default([]),
  fallbackUsed: z.boolean().optional(),
  fallbackReason: z.string().optional(),
});
export type PlainEnglishIntakeResponse = z.infer<typeof PlainEnglishIntakeResponseSchema>;

export const SPEND_BANDS = [
  'under_500',
  '500_to_2k',
  '2k_to_10k',
  '10k_to_50k',
  'over_50k',
] as const;
export const SpendBandSchema = z.enum(SPEND_BANDS);
export type SpendBand = z.infer<typeof SpendBandSchema>;

export const SPEND_BAND_LABELS: Record<SpendBand, string> = {
  under_500: 'Under $500 / month',
  '500_to_2k': '$500 – $2,000 / month',
  '2k_to_10k': '$2,000 – $10,000 / month',
  '10k_to_50k': '$10,000 – $50,000 / month',
  over_50k: '$50,000+ / month',
};

export const LeadCaptureRequestSchema = z.object({
  email: z.string().trim().email('Enter a valid work or personal email').max(254),
  companyName: z.string().trim().max(120).optional().or(z.literal('')),
  role: z.string().trim().max(100).optional().or(z.literal('')),
  monthlySpendBand: SpendBandSchema.optional(),
  workloads: z.array(WorkloadLineInputSchema).min(1).max(20),
});
export type LeadCaptureRequest = z.infer<typeof LeadCaptureRequestSchema>;

export interface ModelAlternativeOption {
  modelId: string;
  provider: ProviderId;
  providerLabel: string;
  displayName: string;
  sizeTier: ModelTier;
  capabilityForTask: TaskCapabilityLevel;
  estimatedMonthlyCost: number;
  monthlySavingsVsCurrent: number;
  inputPer1M: number;
  outputPer1M: number;
  tradeOff: string;
}

export interface LeverBreakdown {
  downgradeSavings: number;
  cachingSavings: number;
  batchSavings: number;
  routingSavings: number;
  committedCapacitySavings: number;
}

export interface LineOptimizationResult {
  workloadId: string;
  workloadName: string;
  taskType: TaskType;
  qualityRequirement: QualityRequirement;
  monthlyRequests: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  currentProvider: ProviderId;
  currentModelId: string;
  currentModelName: string;
  currentMonthlyCost: number;
  recommendedProvider: ProviderId;
  recommendedModelId: string;
  recommendedModelName: string;
  optimizedMonthlyCost: number;
  optimizedWithCommittedCost: number;
  monthlySavings: number;
  annualSavings: number;
  levers: LeverBreakdown;
  routingSplitNote: string | null;
  reason: string;
  topAlternatives: ModelAlternativeOption[];
}

export interface AnalysisSummary {
  currentMonthlySpend: number;
  optimizedMonthlySpend: number;
  optimizedWithCommittedSpend: number;
  monthlySavings: number;
  annualSavings: number;
  committedCapacityExtraSavings: number;
  totalWithCommittedMonthlySavings: number;
  totalWithCommittedAnnualSavings: number;
  leverTotals: LeverBreakdown;
  recommendationTier: 'high_savings_meterline' | 'standard_optimization' | 'already_efficient';
  leverOrderExplanation: string[];
  lines: LineOptimizationResult[];
}

export interface PublicReportData {
  slug: string;
  createdAt: string;
  analysis: AnalysisSummary;
}
