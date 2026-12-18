import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";

const createOperatorSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters")
    .max(80, "Full name cannot exceed 80 characters"),
  email: z.string().trim().email("Enter a valid email address").toLowerCase(),
  phone: z
    .string()
    .trim()
    .min(7, "Phone number must be at least 7 characters")
    .max(25, "Phone number is too long"),
  password: z
    .string()
    .min(8, "Temporary password must be at least 8 characters")
    .max(128, "Password is too long"),
});

export async function POST(req) {
  try {
    const session = await auth.api.getSession({
      headers: req.headers,
    });

    if (!session?.user) {
      return NextResponse.json(
        { success: false, message: "Unauthorized: please sign in" },
        { status: 401 }
      );
    }

    if (session.user.isActive === false) {
      return NextResponse.json(
        { success: false, message: "Forbidden: account is deactivated" },
        { status: 403 }
      );
    }

    if (session.user.role !== "admin") {
      return NextResponse.json(
        { success: false, message: "Forbidden: only admins can create operators" },
        { status: 403 }
      );
    }

    const body = await req.json();
    const parsed = createOperatorSchema.safeParse(body);
    if (!parsed.success) {
      const firstIssue =
        parsed.error.issues?.[0]?.message || "Invalid operator details";
      return NextResponse.json(
        { success: false, message: firstIssue },
        { status: 400 }
      );
    }

    const { name, email, phone, password } = parsed.data;

    const created = await auth.api.createUser({
      headers: req.headers,
      body: {
        name,
        email,
        password,
        role: "operator",
        data: {
          phone,
          isActive: true,
        },
      },
    });

    const user = created?.user;
    return NextResponse.json(
      {
        success: true,
        operator: {
          id: user?.id,
          name: user?.name || name,
          email: user?.email || email,
          phone: user?.phone || phone,
          role: user?.role || "operator",
          isActive: user?.isActive !== false,
          createdAt: user?.createdAt || new Date().toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    const msg = String(error?.body?.message || error?.message || "");
    if (
      error?.status === 422 ||
      /already exists|duplicate|email.*in use/i.test(msg)
    ) {
      return NextResponse.json(
        { success: false, message: "An account with this email already exists." },
        { status: 409 }
      );
    }

    console.error("Failed to create operator account:", error);
    return NextResponse.json(
      {
        success: false,
        message: msg || "Unable to create operator account right now.",
      },
      { status: error?.status && Number.isInteger(error.status) ? error.status : 500 }
    );
  }
}
