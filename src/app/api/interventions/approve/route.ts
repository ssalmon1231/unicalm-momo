// POST /api/interventions/approve — Người 2. Idempotent: bấm 2 lần chỉ 1 bản DEPLOYED (lần 2 alreadyDeployed: true).
import type { ApproveInterventionResponse, InterventionPackage } from '@/types';
import { approveRequestSchema } from '@/lib/schemas';
import { stateAfterIntervention } from '@/lib/stateMachine';
import { handle, nowFor } from '../../_lib/http';
import { approveIntervention, getIntervention, getStudentBundle } from '../../_lib/store';

export const runtime = 'nodejs';
export const maxDuration = 15;

export async function POST(req: Request) {
  return handle(req, approveRequestSchema, async (body) => {
    const iv = await getIntervention(body.sessionId, body.interventionId);
    const { profile } = await getStudentBundle(body.sessionId, iv.studentId);
    const now = nowFor(profile);
    const pkg: InterventionPackage = { ...iv.package, ...(iv.status === 'DRAFT' ? body.packageOverride : {}) } as InterventionPackage;
    const t = stateAfterIntervention(profile.accountState, pkg);
    const res = await approveIntervention({
      sessionId: body.sessionId, interventionId: body.interventionId, idempotencyKey: body.idempotencyKey,
      analystName: body.analystName, nextState: t.next, reason: t.reason, now, pkg,
      profilePatch: {
        saleBudgetCap: pkg.airlock?.newSaleBudgetCap,
        creditLimit: pkg.limitStep?.toLimit,
        lockedCategories: pkg.categorySoftLock?.categories,
        cooldownUntil: pkg.cooldownHours > 0 ? new Date(Date.parse(now) + pkg.cooldownHours * 3600_000).toISOString() : undefined,
      },
    });
    const data: ApproveInterventionResponse = res;
    return { data };
  });
}
