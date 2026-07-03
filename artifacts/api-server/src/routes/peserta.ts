import { Router, type IRouter, type Request, type Response } from "express";
import { SubmitPesertaBody, SubmitPesertaResponse } from "@workspace/api-zod";
import { db, pesertaMuscabTable } from "@workspace/db";
import { checkNiaStatus } from "../lib/niaVerification";

const router: IRouter = Router();

router.post("/peserta", async (req: Request, res: Response) => {
  const parsed = SubmitPesertaBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Data pendaftaran tidak valid" });
    return;
  }

  try {
    // Registration is never blocked by NIA status — only proof of payment is
    // required. The check just pre-fills statusNia so admins see it immediately.
    const statusNia = await checkNiaStatus(parsed.data.nia);

    const [created] = await db
      .insert(pesertaMuscabTable)
      .values({ ...parsed.data, statusNia })
      .returning();

    res.status(201).json(SubmitPesertaResponse.parse(created));
  } catch (error) {
    req.log.error({ err: error }, "Error inserting peserta");
    res.status(500).json({ error: "Gagal menyimpan data pendaftaran" });
  }
});

export default router;
