import { Router, type IRouter } from "express";
import { z } from "zod";
import { validateAdminCredentials } from "../middlewares/admin-auth";

const router: IRouter = Router();

const loginSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
});

router.post("/auth/login", async (req, res): Promise<void> => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const result = await validateAdminCredentials(parsed.data.username, parsed.data.password);
  if (!result) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }

  res.json({ data: { token: result.jwt, legacyToken: result.token, role: result.role, tenantRole: result.tenantRole } });
});

export default router;