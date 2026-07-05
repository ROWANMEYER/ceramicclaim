import { integer, real, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import { relations } from 'drizzle-orm';

export const claims = sqliteTable('claims', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  claimNumber: text('claim_number').unique().notNull(),
  dateLogged: text('date_logged').notNull(),
  shipmentRef: text('shipment_ref').notNull(),
  driver: text('driver').notNull(),
  vehicle: text('vehicle').notNull(),
  claimType: text('claim_type', { enum: ['damage', 'shortage', 'both'] }).notNull(),
  status: text('status', { enum: ['submitted', 'under_review', 'approved', 'rejected', 'paid'] }).notNull(),
  statusDate: text('status_date').notNull(),
  notes: text('notes'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export const claimLineItems = sqliteTable('claim_line_items', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  claimId: integer('claim_id').references(() => claims.id, { onDelete: 'cascade' }).notNull(),
  stockCode: text('stock_code').notNull(),
  description: text('description').notNull(),
  pallet: integer('pallet').notNull(),
  quantity: real('quantity').notNull(),
  unitType: text('unit_type', { enum: ['M2', 'PC'] }).notNull(),
  ppUnit: real('pp_unit').notNull(),
  disc: real('disc').default(0).notNull(),
  amount: real('amount').notNull(),
  vat: real('vat').notNull(),
  inclVat: real('incl_vat').notNull(),
  driverLiableAmount: real('driver_liable_amount').default(0).notNull(),
});

export const claimImages = sqliteTable('claim_images', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  claimId: integer('claim_id').references(() => claims.id, { onDelete: 'cascade' }).notNull(),
  imageData: text('image_data').notNull(),
  fileName: text('file_name').notNull(),
  createdAt: text('created_at').notNull(),
});

export const claimsRelations = relations(claims, ({ many }) => ({
  lineItems: many(claimLineItems),
  images: many(claimImages),
}));

export const claimLineItemsRelations = relations(claimLineItems, ({ one }) => ({
  claim: one(claims, {
    fields: [claimLineItems.claimId],
    references: [claims.id],
  }),
}));

export const claimImagesRelations = relations(claimImages, ({ one }) => ({
  claim: one(claims, {
    fields: [claimImages.claimId],
    references: [claims.id],
  }),
}));
