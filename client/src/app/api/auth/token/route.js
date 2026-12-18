import { NextResponse } from "next/server";
import jwt from "jsonwebtoken";
import { auth } from "@/lib/auth";

export async function GET(req) {
  try {
    const session = await auth.api.getSession({
      headers: req.headers,
    });

    if (!session?.user) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    if (session.user.isActive === false) {
      return NextResponse.json(
        { success: false, message: "Account is deactivated" },
        { status: 401 }
      );
    }

    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret) {
      return NextResponse.json(
        { success: false, message: "Server JWT_SECRET is not configured" },
        { status: 500 }
      );
    }

    const role = session.user.role || "customer";
    const token = jwt.sign(
      {
        sub: session.user.id,
        email: session.user.email,
        role,
      },
      jwtSecret,
      { expiresIn: "7d" }
    );

    return NextResponse.json({
      token,
      user: {
        id: session.user.id,
        name: session.user.name || "",
        email: session.user.email,
        phone: session.user.phone || "",
        role,
        isActive: session.user.isActive !== false,
        image: session.user.image || null,
      },
    });
  } catch (error) {
    if (error?.digest === "NEXT_PRERENDER_INTERRUPTED") {
      throw error;
    }
    console.error("Failed to issue auth token:", error);
    return NextResponse.json(
      { success: false, message: "Failed to issue auth token" },
      { status: 500 }
    );
  }
}
