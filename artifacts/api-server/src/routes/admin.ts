import { Router, type IRouter, type Request, type Response, type NextFunction } from "express";
import { getAuth, createClerkClient } from "@clerk/express";

const router: IRouter = Router();

const clerkClient = createClerkClient({ secretKey: process.env.CLERK_SECRET_KEY });

function getAdminIds(): string[] {
  return (process.env.ADMIN_USER_IDS ?? "").split(",").map((s) => s.trim()).filter(Boolean);
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const auth = getAuth(req);
  if (!auth?.userId) { res.status(401).json({ error: "Não autorizado" }); return; }
  const adminIds = getAdminIds();
  if (adminIds.length > 0 && !adminIds.includes(auth.userId)) {
    res.status(403).json({ error: "Acesso negado" }); return;
  }
  next();
}

router.get("/admin/check", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  if (!auth?.userId) { res.json({ isAdmin: false, userId: null }); return; }
  const adminIds = getAdminIds();
  const isAdmin = adminIds.length === 0 || adminIds.includes(auth.userId);
  res.json({ isAdmin, userId: auth.userId, configured: adminIds.length > 0 });
});

router.get("/admin/users", requireAdmin as any, async (_req, res): Promise<void> => {
  const response = await clerkClient.users.getUserList({ limit: 100, orderBy: "-created_at" });
  const users = response.data.map((u) => ({
    id: u.id,
    firstName: u.firstName,
    lastName: u.lastName,
    email: u.emailAddresses.find((e) => e.id === u.primaryEmailAddressId)?.emailAddress ?? null,
    createdAt: u.createdAt,
    lastSignInAt: u.lastSignInAt,
    imageUrl: u.imageUrl,
  }));
  res.json(users);
});

router.post("/admin/invite", requireAdmin as any, async (req, res): Promise<void> => {
  const { email } = req.body as { email?: string };
  if (!email) { res.status(400).json({ error: "Email obrigatório" }); return; }
  const invitation = await clerkClient.invitations.createInvitation({
    emailAddress: email,
    ignoreExisting: true,
  });
  res.status(201).json({ id: invitation.id, email: invitation.emailAddress, status: invitation.status });
});

router.delete("/admin/users/:id", requireAdmin as any, async (req, res): Promise<void> => {
  const { id } = req.params;
  await clerkClient.users.deleteUser(id);
  res.sendStatus(204);
});

export default router;
