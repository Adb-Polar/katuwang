import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { notifyMany } from "@/lib/notifications";
import { deviceBuckets, limitOr429 } from "@/lib/rateLimit";
import { withQueue } from "@/lib/requestQueue";
import { contactCategoryLabel, contactMessageSchema } from "@/lib/validations/contact";

// ─── POST: Send a message to the administrators ─────────────────────────────
// Public on purpose: the people who need it most are logged out, suspended or banned.
async function handlePost(req: NextRequest) {
  try {
    const limited = limitOr429(deviceBuckets(req.headers, "contact", { device: "CONTACT_DEVICE", ip: "CONTACT_IP" }));
    if (limited) return limited;

    const body = await req.json().catch(() => null);
    const result = contactMessageSchema.safeParse(body);
    if (!result.success) {
      const errorMsg = result.error.issues[0]?.message || "Invalid inputs.";
      return NextResponse.json({ error: errorMsg, fieldErrors: result.error.issues.map(({ path, message }) => ({ path, message })) }, { status: 400 });
    }

    const { name, email, category, message } = result.data;

    await prisma.$transaction(async (tx) => {
      const created = await tx.contactMessage.create({ data: { name, email, category, message }, select: { id: true } });

      const admins = await tx.user.findMany({
        where: { role: { in: ["ADMIN", "SUPER_ADMIN"] }, status: "ACTIVE" },
        select: { id: true },
      });
      // No sender details in the notification text: it is only a pointer to the inbox.
      await notifyMany(
        tx,
        admins.map((a) => a.id),
        "CONTACT_MESSAGE_NEW",
        `New contact message: ${contactCategoryLabel(category)}.`,
        `/admin/contact-messages?id=${created.id}`
      );
    });

    return NextResponse.json(
      { message: "Your message was sent. An administrator will reply to the email address you gave." },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error saving contact message:", error);
    return NextResponse.json({ error: "An unexpected error occurred. Please try again." }, { status: 500 });
  }
}

export const POST = withQueue("read", handlePost);
