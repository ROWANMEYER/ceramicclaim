import { NextResponse } from 'next/server';
import { db } from '@/db';
import { claims, claimLineItems, claimImages } from '@/db/schema';
import { eq, sql } from 'drizzle-orm';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const now = new Date().toISOString();
    
    // Basic Validation
    if (!body.shipmentRef || !body.driver || !body.vehicle || !body.lineItems?.length) {
      return NextResponse.json({ error: 'Missing required fields or line items' }, { status: 400 });
    }

    return await db.transaction(async (tx) => {
      // Find max claim number within transaction for safer concurrency
      const result = await tx
        .select({ maxClaimNumber: claims.claimNumber })
        .from(claims)
        .orderBy(sql`CAST(SUBSTR(${claims.claimNumber}, 4) AS INTEGER) DESC`)
        .limit(1);

      let nextNum = 1;
      if (result.length > 0 && result[0].maxClaimNumber) {
        const match = result[0].maxClaimNumber.match(/CT-(\d+)/);
        if (match) {
          nextNum = parseInt(match[1], 10) + 1;
        }
      }
      const claimNumber = `CT-${String(nextNum).padStart(4, '0')}`;

      const [newClaim] = await tx
        .insert(claims)
        .values({
          claimNumber,
          dateLogged: body.dateLogged || now.split('T')[0],
          shipmentRef: body.shipmentRef,
          driver: body.driver,
          vehicle: body.vehicle,
          claimType: body.claimType,
          status: body.status || 'submitted',
          statusDate: body.dateLogged || now.split('T')[0],
          notes: body.notes || null,
          createdAt: now,
          updatedAt: now,
        })
        .returning();

      for (const item of body.lineItems) {
        await tx.insert(claimLineItems).values({
          claimId: newClaim.id,
          stockCode: item.stockCode,
          description: item.description,
          pallet: item.pallet ? 1 : 0,
          quantity: Number(item.quantity) || 0,
          unitType: item.unitType,
          ppUnit: Number(item.ppUnit) || 0,
          disc: Number(item.disc) || 0,
          amount: Number(item.amount) || 0,
          vat: Number(item.vat) || 0,
          inclVat: Number(item.inclVat) || 0,
          driverLiableAmount: Number(item.driverLiableAmount) || 0,
        });
      }

      if (body.images && body.images.length > 0) {
        for (const image of body.images) {
          await tx.insert(claimImages).values({
            claimId: newClaim.id,
            imageData: image.imageData,
            fileName: image.fileName,
            createdAt: now,
          });
        }
      }

      return NextResponse.json(newClaim);
    });
  } catch (error) {
    console.error('Error creating claim:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function GET() {
  const allClaims = await db.query.claims.findMany({
    with: { lineItems: true, images: true },
    orderBy: (claims, { desc }) => [desc(claims.dateLogged)],
  });
  return NextResponse.json(allClaims);
}
