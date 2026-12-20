const DEFAULT_CAP_USD = 5.0;

// gpt-4o-mini list pricing per 1M tokens (used to conservatively meter our own intake key)
const INTAKE_INPUT_USD_PER_1M = 0.15;
const INTAKE_OUTPUT_USD_PER_1M = 0.6;
// Worst-case single extraction reservation (~2k input + ~1k output tokens = ~$0.0009; pad to $0.002)
const ESTIMATED_RESERVATION_USD = 0.002;

interface SpendLedger {
  utcDate: string;
  spentUsd: number;
  reservedUsd: number;
  requestCount: number;
}

function currentUtcDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export class DailySpendGuard {
  private ledger: SpendLedger;
  private capUsd: number;

  constructor(capUsd = Number(process.env.DAILY_LLM_SPEND_CAP_USD ?? DEFAULT_CAP_USD)) {
    this.capUsd = Number.isFinite(capUsd) && capUsd > 0 ? capUsd : DEFAULT_CAP_USD;
    this.ledger = {
      utcDate: currentUtcDate(),
      spentUsd: 0,
      reservedUsd: 0,
      requestCount: 0,
    };
  }

  private rollDayIfNeeded(): void {
    const today = currentUtcDate();
    if (this.ledger.utcDate !== today) {
      this.ledger = {
        utcDate: today,
        spentUsd: 0,
        reservedUsd: 0,
        requestCount: 0,
      };
    }
  }

  public tryReserve(estimatedUsd = ESTIMATED_RESERVATION_USD): boolean {
    this.rollDayIfNeeded();
    if (this.ledger.spentUsd + this.ledger.reservedUsd + estimatedUsd > this.capUsd) {
      return false;
    }
    this.ledger.reservedUsd += estimatedUsd;
    this.ledger.requestCount += 1;
    return true;
  }

  public settle(
    inputTokens: number,
    outputTokens: number,
    reservedUsd = ESTIMATED_RESERVATION_USD,
  ): number {
    this.rollDayIfNeeded();
    this.ledger.reservedUsd = Math.max(0, this.ledger.reservedUsd - reservedUsd);
    const actualUsd =
      (Math.max(0, inputTokens) / 1_000_000) * INTAKE_INPUT_USD_PER_1M +
      (Math.max(0, outputTokens) / 1_000_000) * INTAKE_OUTPUT_USD_PER_1M;
    this.ledger.spentUsd += actualUsd;
    return actualUsd;
  }

  public release(reservedUsd = ESTIMATED_RESERVATION_USD): void {
    this.rollDayIfNeeded();
    this.ledger.reservedUsd = Math.max(0, this.ledger.reservedUsd - reservedUsd);
  }

  public getStatus(): SpendLedger & { capUsd: number; remainingUsd: number } {
    this.rollDayIfNeeded();
    const committed = this.ledger.spentUsd + this.ledger.reservedUsd;
    return {
      ...this.ledger,
      capUsd: this.capUsd,
      remainingUsd: Math.max(0, Math.round((this.capUsd - committed) * 1_000_000) / 1_000_000),
    };
  }

  public resetForTest(capUsd?: number): void {
    if (capUsd !== undefined) {
      this.capUsd = capUsd;
    }
    this.ledger = {
      utcDate: currentUtcDate(),
      spentUsd: 0,
      reservedUsd: 0,
      requestCount: 0,
    };
  }
}

export const dailySpendGuard = new DailySpendGuard();
