import { Router, type IRouter, type Request, type Response } from "express";
import { eq } from "drizzle-orm";
import {
  AdminLoginBody,
  AdminLoginResponse,
  AdminMeResponse,
  CreateAdminUserBody,
  UpdateAdminUserBody,
  ListAdminPesertaResponse,
  ListAdminUsersResponse,
  CreateAdminUserResponse,
  UpdateAdminPesertaBody,
  UpdateAdminPesertaResponse,
  UpdateAdminUserResponse,
} from "@workspace/api-zod";
import { db, pesertaMuscabTable, adminUsersTable } from "@workspace/db";
import {
  clearAdminSessionCookie,
  getAdminSession,
  hashPassword,
  isAdminAuthenticated,
  requireAdmin,
  requireRole,
  setAdminSessionCookie,
  verifyAdminCredentials,
} from "../lib/adminAuth";

const router: IRouter = Router();

router.post("/admin/login", async (req: Request, res: Response) => {
  const parsed = AdminLoginBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(401).json({ error: "Username atau password salah" });
    return;
  }

  const { username, password } = parsed.data;
  const session = await verifyAdminCredentials(username, password);
  if (!session) {
    res.status(401).json({ error: "Username atau password salah" });
    return;
  }

  setAdminSessionCookie(res, session);
  res.json(
    AdminLoginResponse.parse({ authenticated: true, username: session.username, role: session.role }),
  );
});

router.post("/admin/logout", (_req: Request, res: Response) => {
  clearAdminSessionCookie(res);
  res.status(204).end();
});

router.get("/admin/me", (req: Request, res: Response) => {
  const session = getAdminSession(req);
  res.json(
    AdminMeResponse.parse(
      session
        ? { authenticated: true, username: session.username, role: session.role }
        : { authenticated: isAdminAuthenticated(req) },
    ),
  );
});

// Registrasi & keuangan can view participant list; spectator is read-only too.
router.get(
  "/admin/peserta",
  requireAdmin,
  requireRole("full_access", "registrasi", "keuangan", "spectator"),
  async (req: Request, res: Response) => {
    try {
      const rows = await db
        .select()
        .from(pesertaMuscabTable)
        .orderBy(pesertaMuscabTable.createdAt);

      res.json(ListAdminPesertaResponse.parse(rows));
    } catch (error) {
      req.log.error({ err: error }, "Error fetching peserta list");
      res.status(500).json({ error: "Gagal mengambil data peserta" });
    }
  },
);

// registrasi can edit statusNia/catatanAdmin; keuangan can edit statusBayar/catatanAdmin;
// full_access can edit everything; spectator cannot write.
router.patch(
  "/admin/peserta/:id",
  requireAdmin,
  requireRole("full_access", "registrasi", "keuangan"),
  async (req: Request, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      res.status(404).json({ error: "Peserta tidak ditemukan" });
      return;
    }

    const parsed = UpdateAdminPesertaBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Data pembaruan tidak valid" });
      return;
    }

    const role = req.adminSession!.role;
    const patch = { ...parsed.data };
    if (role === "registrasi" && "statusBayar" in patch) {
      delete patch.statusBayar;
    }
    if (role === "keuangan" && "statusNia" in patch) {
      delete patch.statusNia;
    }

    if (Object.keys(patch).length === 0) {
      res.status(403).json({ error: "Anda tidak memiliki akses untuk mengubah kolom ini" });
      return;
    }

    try {
      const [updated] = await db
        .update(pesertaMuscabTable)
        .set(patch)
        .where(eq(pesertaMuscabTable.id, id))
        .returning();

      if (!updated) {
        res.status(404).json({ error: "Peserta tidak ditemukan" });
        return;
      }

      res.json(UpdateAdminPesertaResponse.parse(updated));
    } catch (error) {
      req.log.error({ err: error }, "Error updating peserta");
      res.status(500).json({ error: "Gagal memperbarui data peserta" });
    }
  },
);

// --- Admin user management (full_access only) ---

router.get(
  "/admin/users",
  requireAdmin,
  requireRole("full_access"),
  async (req: Request, res: Response) => {
    try {
      const rows = await db
        .select({
          id: adminUsersTable.id,
          username: adminUsersTable.username,
          role: adminUsersTable.role,
          createdAt: adminUsersTable.createdAt,
        })
        .from(adminUsersTable)
        .orderBy(adminUsersTable.createdAt);

      res.json(ListAdminUsersResponse.parse(rows));
    } catch (error) {
      req.log.error({ err: error }, "Error fetching admin users");
      res.status(500).json({ error: "Gagal mengambil data admin" });
    }
  },
);

router.post(
  "/admin/users",
  requireAdmin,
  requireRole("full_access"),
  async (req: Request, res: Response) => {
    const parsed = CreateAdminUserBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Data admin tidak valid" });
      return;
    }

    const { username, password, role } = parsed.data;

    try {
      const [existing] = await db
        .select({ id: adminUsersTable.id })
        .from(adminUsersTable)
        .where(eq(adminUsersTable.username, username))
        .limit(1);

      if (existing) {
        res.status(409).json({ error: "Username sudah digunakan" });
        return;
      }

      const passwordHash = await hashPassword(password);
      const [created] = await db
        .insert(adminUsersTable)
        .values({ username, passwordHash, role })
        .returning({
          id: adminUsersTable.id,
          username: adminUsersTable.username,
          role: adminUsersTable.role,
          createdAt: adminUsersTable.createdAt,
        });

      res.status(201).json(CreateAdminUserResponse.parse(created));
    } catch (error) {
      req.log.error({ err: error }, "Error creating admin user");
      res.status(500).json({ error: "Gagal membuat admin baru" });
    }
  },
);

router.patch(
  "/admin/users/:id",
  requireAdmin,
  requireRole("full_access"),
  async (req: Request, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      res.status(404).json({ error: "Admin tidak ditemukan" });
      return;
    }

    const parsed = UpdateAdminUserBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Data pembaruan tidak valid" });
      return;
    }

    const patch: { role?: string; passwordHash?: string } = {};
    if (parsed.data.role) patch.role = parsed.data.role;
    if (parsed.data.password) patch.passwordHash = await hashPassword(parsed.data.password);

    if (Object.keys(patch).length === 0) {
      res.status(400).json({ error: "Tidak ada perubahan yang dikirim" });
      return;
    }

    // Prevent an admin from demoting themselves out of full_access, locking
    // everyone out of user management.
    if (req.adminSession!.userId === id && patch.role && patch.role !== "full_access") {
      res.status(400).json({ error: "Anda tidak bisa mengubah role akun Anda sendiri" });
      return;
    }

    try {
      const [updated] = await db
        .update(adminUsersTable)
        .set(patch)
        .where(eq(adminUsersTable.id, id))
        .returning({
          id: adminUsersTable.id,
          username: adminUsersTable.username,
          role: adminUsersTable.role,
          createdAt: adminUsersTable.createdAt,
        });

      if (!updated) {
        res.status(404).json({ error: "Admin tidak ditemukan" });
        return;
      }

      res.json(UpdateAdminUserResponse.parse(updated));
    } catch (error) {
      req.log.error({ err: error }, "Error updating admin user");
      res.status(500).json({ error: "Gagal memperbarui admin" });
    }
  },
);

router.delete(
  "/admin/users/:id",
  requireAdmin,
  requireRole("full_access"),
  async (req: Request, res: Response) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      res.status(404).json({ error: "Admin tidak ditemukan" });
      return;
    }

    if (req.adminSession!.userId === id) {
      res.status(400).json({ error: "Anda tidak bisa menghapus akun Anda sendiri" });
      return;
    }

    try {
      const [deleted] = await db
        .delete(adminUsersTable)
        .where(eq(adminUsersTable.id, id))
        .returning({ id: adminUsersTable.id });

      if (!deleted) {
        res.status(404).json({ error: "Admin tidak ditemukan" });
        return;
      }

      res.status(204).end();
    } catch (error) {
      req.log.error({ err: error }, "Error deleting admin user");
      res.status(500).json({ error: "Gagal menghapus admin" });
    }
  },
);

export default router;
