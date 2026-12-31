export const DEFAULT_PRICING_RULES = {
  firstHourRate: 30,
  additionalHourRate: 20,
  gracePeriodMinutes: 10,
  extraBlockMinutes: 30,
  extraBlockRate: 10,
  currency: 'INR',
};

export function calculateEstimatedCharges(params) {
  const pricing = params.pricing || DEFAULT_PRICING_RULES;
  const diffMs = Math.max(0, params.expectedExitTime.getTime() - params.startTime.getTime());
  const durationMinutes = Math.max(1, Math.ceil(diffMs / 60000));
  const totalHours = Math.max(1, Math.ceil(durationMinutes / 60));
  const firstHour = params.slotHourlyRate ?? pricing.firstHourRate;
  const additionalHours = Math.max(0, totalHours - 1);
  const estimatedAmount = firstHour + additionalHours * pricing.additionalHourRate;
  return { durationMinutes, estimatedAmount };
}

export function calculateFinalCharges(params) {
  const pricing = params.pricing || DEFAULT_PRICING_RULES;
  const exitAt = params.actualExitTime || new Date();
  const actualMs = Math.max(0, exitAt.getTime() - params.entryTime.getTime());
  const durationMinutes = Math.max(1, Math.ceil(actualMs / 60000));

  const scheduledMs = Math.max(
    0,
    params.expectedExitTime.getTime() - params.entryTime.getTime()
  );
  const effectiveBaseMs = Math.min(actualMs, Math.max(scheduledMs, 60 * 60000));
  const scheduledHours = Math.max(1, Math.ceil(scheduledMs / (60 * 60000)));
  const actualHoursCapped = Math.max(1, Math.ceil(effectiveBaseMs / (60 * 60000)));
  const baseHours = Math.max(scheduledHours, actualHoursCapped);

  const firstHour = params.slotHourlyRate ?? pricing.firstHourRate;
  const baseAmount =
    firstHour + Math.max(0, baseHours - 1) * pricing.additionalHourRate;

  const overdueMs = exitAt.getTime() - params.expectedExitTime.getTime();
  const overdueMinutes = overdueMs > 0 ? Math.ceil(overdueMs / 60000) : 0;
  const isOverdue = overdueMinutes > 0;

  let extraAmount = 0;
  if (overdueMinutes > pricing.gracePeriodMinutes) {
    const billableOverdueMinutes = overdueMinutes - pricing.gracePeriodMinutes;
    const blockMinutes = Math.max(1, pricing.extraBlockMinutes);
    const blocks = Math.ceil(billableOverdueMinutes / blockMinutes);
    extraAmount = blocks * pricing.extraBlockRate;
  }

  return {
    durationMinutes,
    baseAmount,
    extraAmount,
    totalAmount: baseAmount + extraAmount,
    isOverdue,
    overdueMinutes,
  };
}
