import {
  AnalysisSummary,
  LeadCaptureRequest,
  PlainEnglishIntakeResponse,
  PublicReportData,
  WorkloadLineInput,
} from '@optimizer/shared';

export interface SaveReportResponse {
  slug: string;
  reportUrl: string;
  publicReport: PublicReportData;
  emailSent: boolean;
  emailNote: string;
}

async function handleJson<T>(res: Response): Promise<T> {
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    const message =
      typeof data.error === 'string' ? data.error : `Request failed (${res.status})`;
    throw new Error(message);
  }
  return data as T;
}

export async function extractWorkloadFromDescription(
  description: string,
): Promise<PlainEnglishIntakeResponse> {
  const res = await fetch('/api/intake', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ description }),
  });
  if (res.status === 429) {
    const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    return {
      workloads: [],
      notes: [],
      fallbackUsed: true,
      fallbackReason:
        typeof data.fallbackReason === 'string'
          ? data.fallbackReason
          : 'Rate limit reached for AI extraction. Switched to manual entry.',
    };
  }
  return handleJson<PlainEnglishIntakeResponse>(res);
}

export async function runCostAnalysis(
  workloads: WorkloadLineInput[],
): Promise<AnalysisSummary> {
  const res = await fetch('/api/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ workloads }),
  });
  return handleJson<AnalysisSummary>(res);
}

export async function saveLeadReport(
  payload: LeadCaptureRequest,
): Promise<SaveReportResponse> {
  const res = await fetch('/api/reports', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return handleJson<SaveReportResponse>(res);
}

export async function fetchPublicReport(slug: string): Promise<PublicReportData> {
  const res = await fetch(`/api/reports/${encodeURIComponent(slug)}`);
  return handleJson<PublicReportData>(res);
}
