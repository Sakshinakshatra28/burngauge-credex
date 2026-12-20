import { Resend } from 'resend';
import { AnalysisSummary } from '@optimizer/shared';

export interface EmailSendResult {
  sent: boolean;
  note: string;
}

function formatUsd(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount);
}

export async function sendReportEmail(params: {
  toEmail: string;
  reportUrl: string;
  analysis: AnalysisSummary;
}): Promise<EmailSendResult> {
  const apiKey = process.env.RESEND_API_KEY;
  const fromAddress = process.env.EMAIL_FROM ?? 'BurnGauge <onboarding@resend.dev>';

  if (!apiKey || apiKey.includes('your-resend-key')) {
    return {
      sent: false,
      note: 'Report saved! Email delivery is skipped because RESEND_API_KEY is not configured yet.',
    };
  }

  const resend = new Resend(apiKey);
  const { analysis, reportUrl, toEmail } = params;
  const isEfficient = analysis.recommendationTier === 'already_efficient';

  const subject = isEfficient
    ? `Your BurnGauge LLM Cost Report — Your stack is already cost-efficient`
    : `Your BurnGauge LLM Cost Report — Save ${formatUsd(analysis.monthlySavings)}/mo (${formatUsd(analysis.annualSavings)}/yr)`;

  const meterlineBlock =
    analysis.recommendationTier === 'high_savings_meterline'
      ? `<p style="background:#eef2ff;border-left:4px solid #4f46e5;padding:12px 16px;border-radius:6px;color:#1e1b4b;">
          <strong>Unlock an extra ${formatUsd(analysis.committedCapacityExtraSavings)}/mo with Meterline Committed Capacity:</strong>
          Because your savings exceed $1,000/month, Meterline's flat 20% committed-use discount and routing gateway can bring your spend down to ${formatUsd(analysis.optimizedWithCommittedSpend)}/mo.
        </p>`
      : '';

  const html = `
    <div style="font-family:Inter,system-ui,-apple-system,sans-serif;max-width:560px;margin:0 auto;color:#0f172a;line-height:1.5;">
      <p style="font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#4f46e5;margin-bottom:4px;">BurnGauge by Meterline</p>
      <h1 style="font-size:22px;margin:0 0 16px;">Your LLM Cost Optimization Report</h1>
      <p style="color:#475569;margin-bottom:20px;">
        Here is the permanent link to your deterministic LLM cost analysis across ${analysis.lines.length} workload${analysis.lines.length === 1 ? '' : 's'}.
      </p>
      <table style="width:100%;border-collapse:collapse;margin-bottom:20px;background:#f8fafc;border-radius:8px;">
        <tr>
          <td style="padding:12px 16px;border-bottom:1px solid #e2e8f0;color:#64748b;">Current Monthly Spend</td>
          <td style="padding:12px 16px;border-bottom:1px solid #e2e8f0;text-align:right;font-weight:600;">${formatUsd(analysis.currentMonthlySpend)}/mo</td>
        </tr>
        <tr>
          <td style="padding:12px 16px;border-bottom:1px solid #e2e8f0;color:#64748b;">Optimized Monthly Spend</td>
          <td style="padding:12px 16px;border-bottom:1px solid #e2e8f0;text-align:right;font-weight:600;color:#059669;">${formatUsd(analysis.optimizedMonthlySpend)}/mo</td>
        </tr>
        <tr>
          <td style="padding:12px 16px;color:#0f172a;font-weight:600;">Estimated Annual Savings</td>
          <td style="padding:12px 16px;text-align:right;font-weight:700;color:#4f46e5;">${formatUsd(analysis.annualSavings)}/yr</td>
        </tr>
      </table>
      ${meterlineBlock}
      <p style="margin:24px 0;">
        <a href="${reportUrl}" style="display:inline-block;background:#4f46e5;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:8px;font-weight:600;">
          View & Share Your Report
        </a>
      </p>
      <p style="font-size:12px;color:#64748b;">
        Public share URLs strip your email address and company name automatically.
      </p>
    </div>
  `;

  try {
    const { error } = await resend.emails.send({
      from: fromAddress,
      to: toEmail,
      subject,
      html,
    });

    if (error) {
      return {
        sent: false,
        note: `Report saved, but email delivery failed: ${error.message}`,
      };
    }

    return {
      sent: true,
      note: `Report link emailed to ${toEmail}.`,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown email error';
    return {
      sent: false,
      note: `Report saved, but email delivery failed: ${message}`,
    };
  }
}
