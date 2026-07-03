import { boolean, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const pesertaMuscabTable = pgTable("peserta_muscab", {
  id: serial("id").primaryKey(),
  nama: text("nama").notNull(),
  nia: text("nia").notNull(),
  alamat: text("alamat").notNull(),
  hp: text("hp").notNull(),
  email: text("email").notNull(),
  statusNia: text("status_nia").notNull().default("pending"),
  statusBayar: text("status_bayar").notNull().default("menunggu"),
  hadir: boolean("hadir").notNull().default(false),
  selfiePath: text("selfie_path").notNull(),
  buktiPath: text("bukti_path").notNull(),
  fotoKtaPath: text("foto_kta_path").notNull(),
  catatanAdmin: text("catatan_admin"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export const insertPesertaSchema = createInsertSchema(pesertaMuscabTable).omit({
  id: true,
  statusNia: true,
  statusBayar: true,
  hadir: true,
  catatanAdmin: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertPeserta = z.infer<typeof insertPesertaSchema>;
export type Peserta = typeof pesertaMuscabTable.$inferSelect;
