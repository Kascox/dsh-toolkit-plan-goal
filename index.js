import z from '@deepseek-ai/schemastery';

/** Maximum goal rounds created by the plan-review shortcut; synced to the Client. */
export const Config = z.object({
  maxGoalRounds: z.natural().min(1).default(50).volatile(),
});

/** Host half of the plan-goal bundle; the Client module adds the review action. */
export function apply() {}
