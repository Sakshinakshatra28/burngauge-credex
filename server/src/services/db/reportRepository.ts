import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import {
  AnalysisSummary,
  LeadCaptureRequest,
  PublicReportData,
} from '@optimizer/shared';

interface StoredLocalRecord {
  slug: string;
  createdAt: string;
  email: string;
  companyName: string | null;
  role: string | null;
  monthlySpendBand: string | null;
  workloads: LeadCaptureRequest['workloads'];
  analysis: AnalysisSummary;
}

const LOCAL_STORE_PATH = process.env.VERCEL
  ? path.join(os.tmpdir(), 'burngauge-local-reports.json')
  : path.resolve(process.cwd(), '.local-reports.json');

let cachedSupabase: SupabaseClient | null | undefined;

function getSupabaseClient(): SupabaseClient | null {
  if (cachedSupabase !== undefined) {
    return cachedSupabase;
  }
  const url = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (url && serviceKey && !url.includes('your-project-id')) {
    cachedSupabase = createClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  } else {
    cachedSupabase = null;
  }
  return cachedSupabase;
}

function generateSlug(): string {
  return crypto.randomBytes(6).toString('base64url');
}

async function readLocalStore(): Promise<Record<string, StoredLocalRecord>> {
  try {
    const raw = await fs.readFile(LOCAL_STORE_PATH, 'utf8');
    return JSON.parse(raw) as Record<string, StoredLocalRecord>;
  } catch {
    return {};
  }
}

async function writeLocalStore(records: Record<string, StoredLocalRecord>): Promise<void> {
  await fs.writeFile(LOCAL_STORE_PATH, JSON.stringify(records, null, 2), 'utf8');
}

export async function saveLeadAndReport(
  payload: LeadCaptureRequest,
  analysis: AnalysisSummary,
): Promise<PublicReportData> {
  const slug = generateSlug();
  const createdAt = new Date().toISOString();
  const supabase = getSupabaseClient();

  if (supabase) {
    const { data: leadRow, error: leadError } = await supabase
      .from('leads')
      .insert({
        email: payload.email,
        company_name: payload.companyName || null,
        role: payload.role || null,
        monthly_spend_band: payload.monthlySpendBand || null,
      })
      .select('id')
      .single();

    if (leadError) {
      throw new Error(`Supabase lead insert failed: ${leadError.message}`);
    }

    const { error: reportError } = await supabase.from('reports').insert({
      slug,
      lead_id: leadRow.id,
      workloads: payload.workloads,
      analysis,
      created_at: createdAt,
    });

    if (reportError) {
      throw new Error(`Supabase report insert failed: ${reportError.message}`);
    }

    return { slug, createdAt, analysis };
  }

  // Local fallback store when Supabase credentials are not configured
  const records = await readLocalStore();
  records[slug] = {
    slug,
    createdAt,
    email: payload.email,
    companyName: payload.companyName || null,
    role: payload.role || null,
    monthlySpendBand: payload.monthlySpendBand || null,
    workloads: payload.workloads,
    analysis,
  };
  await writeLocalStore(records);

  return { slug, createdAt, analysis };
}

export async function getPublicReportBySlug(slug: string): Promise<PublicReportData | null> {
  if (!/^[A-Za-z0-9_-]{4,32}$/.test(slug)) {
    return null;
  }

  const supabase = getSupabaseClient();
  if (supabase) {
    // Only select non-PII columns; email & company_name remain isolated in `leads`.
    const { data, error } = await supabase
      .from('reports')
      .select('slug, created_at, analysis')
      .eq('slug', slug)
      .maybeSingle();

    if (error || !data) {
      return null;
    }

    return {
      slug: data.slug as string,
      createdAt: data.created_at as string,
      analysis: data.analysis as AnalysisSummary,
    };
  }

  const records = await readLocalStore();
  const record = records[slug];
  if (!record) {
    return null;
  }

  // Explicitly strip email, companyName, role, and spendBand from public report
  return {
    slug: record.slug,
    createdAt: record.createdAt,
    analysis: record.analysis,
  };
}

export async function clearLocalReportsForTest(): Promise<void> {
  try {
    await fs.unlink(LOCAL_STORE_PATH);
  } catch {
    // ignore when absent
  }
}
