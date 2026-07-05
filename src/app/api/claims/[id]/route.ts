import { NextResponse } from 'next/server';
import { db } from '@/db';
import { claims, claimLineItems, claimImages } from '@/db/schema';
import { eq } from 'drizzle-orm';

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  const id = parseInt(params.id, 10);
  if (isNaN(id)) {
    return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });
  }
  
  const claim = await db.query.claims.findFirst({
    where: eq(claims.id, id),
    with: { lineItems: true, images: true },
  });
  if (!claim) {
    return NextResponse.json({ error: 'Claim not found' }, { status: 404 });
  }
  return NextResponse.json(claim);
}

export async function PUT(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const id = parseInt(params.id, 10);
    if (isNaN(id)) {
      return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });
    }

    const body = await request.json();
    const now = new Date().toISOString();

    return await db.transaction(async (tx) => {
      const existingClaim = await tx.query.claims.findFirst({
        where: eq(claims.id, id),
      });
      
      if (!existingClaim) {
        return NextResponse.json({ error: 'Claim not found' }, { status: 404 });
      }

      let statusDate = existingClaim.statusDate;
      if (existingClaim.status !== body.status) {
        statusDate = now.split('T')[0];
      }

      await tx
        .update(claims)
        .set({
          dateLogged: body.dateLogged || existingClaim.dateLogged,
          shipmentRef: body.shipmentRef || existingClaim.shipmentRef,
          driver: body.driver || existingClaim.driver,
          vehicle: body.vehicle || existingClaim.vehicle,
          claimType: body.claimType || existingClaim.claimType,
          status: body.status || existingClaim.status,
          statusDate,
          notes: body.notes ?? existingClaim.notes,
          updatedAt: now,
        })
        .where(eq(claims.id, id));

      if (body.lineItems) {
        await tx.delete(claimLineItems).where(eq(claimLineItems.claimId, id));
        for (const item of body.lineItems) {
          await tx.insert(claimLineItems).values({
            claimId: id,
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
      }

      if (body.images !== undefined) {
        await tx.delete(claimImages).where(eq(claimImages.claimId, id));
        if (body.images && body.images.length > 0) {
          for (const image of body.images) {
            await tx.insert(claimImages).values({
              claimId: id,
              imageData: image.imageData,
              fileName: image.fileName,
              createdAt: image.createdAt || now,
            });
          }
        }
      }

      const updatedClaim = await tx.query.claims.findFirst({
        where: eq(claims.id, id),
        with: { lineItems: true, images: true },
      });
      return NextResponse.json(updatedClaim);
    });
  } catch (error) {
    console.error('Error updating claim:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
