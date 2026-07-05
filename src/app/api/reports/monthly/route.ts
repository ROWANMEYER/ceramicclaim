import { NextResponse } from 'next/server';
import { db } from '@/db';
import { claims, claimLineItems } from '@/db/schema';
import { and, gte, lte, eq, sql } from 'drizzle-orm';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const month = searchParams.get('month');
  if (!month) {
    return NextResponse.json({ error: 'Month is required' }, { status: 400 });
  }

  const [yearStr, monthStr] = month.split('-');
  const year = parseInt(yearStr, 10);
  const monthNum = parseInt(monthStr, 10);
  const startDate = new Date(year, monthNum - 1, 1).toISOString().split('T')[0];
  const endDate = new Date(year, monthNum, 0).toISOString().split('T')[0];

  const claimsForMonth = await db.query.claims.findMany({
    where: and(gte(claims.dateLogged, startDate), lte(claims.dateLogged, endDate)),
    with: { lineItems: true },
  });

  let totalClaims = 0;
  let totalValue = 0;
  let damageCount = 0;
  let shortageCount = 0;
  let driverLiableTotal = 0;
  let companyLiableTotal = 0;
  const statusBreakdown: Record<string, number> = {
    submitted: 0,
    under_review: 0,
    approved: 0,
    rejected: 0,
    paid: 0,
  };
  const outstandingClaims: any[] = [];

  for (const claim of claimsForMonth) {
    totalClaims++;
    const claimTotal = claim.lineItems.reduce((sum, item) => sum + item.inclVat, 0);
    totalValue += claimTotal;

    driverLiableTotal += claim.lineItems.reduce((sum, item) => sum + (item.driverLiableAmount ?? 0), 0);
    companyLiableTotal += claim.lineItems.reduce((sum, item) => sum + (item.inclVat - (item.driverLiableAmount ?? 0)), 0);

    if (claim.claimType === 'damage') {
      damageCount++;
    } else if (claim.claimType === 'shortage') {
      shortageCount++;
    } else if (claim.claimType === 'both') {
      damageCount++;
      shortageCount++;
    }

    if (statusBreakdown[claim.status] !== undefined) {
      statusBreakdown[claim.status]++;
    } else {
      statusBreakdown[claim.status] = 1;
    }

    if (!['approved', 'paid'].includes(claim.status)) {
      const daysOpen = Math.floor(
        (new Date().getTime() - new Date(claim.dateLogged).getTime()) / (1000 * 60 * 60 * 24)
      );
      outstandingClaims.push({
        id: claim.id,
        claimNumber: claim.claimNumber,
        dateLogged: claim.dateLogged,
        status: claim.status,
        daysOpen,
        total: claimTotal,
      });
    }
  }

  outstandingClaims.sort((a, b) => b.daysOpen - a.daysOpen);

  return NextResponse.json({
    totalClaims,
    totalValue,
    damageCount,
    shortageCount,
    driverLiableTotal,
    companyLiableTotal,
    statusBreakdown,
    outstandingClaims,
  });
}
