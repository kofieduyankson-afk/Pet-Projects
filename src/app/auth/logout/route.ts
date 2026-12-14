
import { NextResponse } from "next/server";
import { destroySession } from "@/lib/auth";

export async function POST() {
  try {
    await destroySession();

    return NextResponse.json({
      message: "Signed out successfully.",
    });
  } catch (error) {
    console.error("[AUTH_LOGOUT]", error);

    return NextResponse.json(
      { message: "Failed to sign out." },
      { status: 500 },
    );
  }
}
