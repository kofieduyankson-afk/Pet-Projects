
import { NextRequest, NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const THEMES = ["EMBER", "MIDNIGHT", "FOREST"] as const;

export async function GET() {
  try {
    const session = await getCurrentSession();

    if (!session) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 },
      );
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        theme: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      return NextResponse.json(
        { message: "User not found" },
        { status: 404 },
      );
    }

    return NextResponse.json({ user });
  } catch (error) {
    console.error("[SETTINGS_GET]", error);

    return NextResponse.json(
      { message: "Failed to load settings" },
      { status: 500 },
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const session = await getCurrentSession();

    if (!session) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 },
      );
    }

    const body = await request.json();

    const data: {
      name?: string | null;
      theme?: (typeof THEMES)[number];
    } = {};

    if (Object.prototype.hasOwnProperty.call(body, "name")) {
      if (
        typeof body.name !== "string" ||
        !body.name.trim() ||
        body.name.trim().length > 100
      ) {
        return NextResponse.json(
          { message: "Name is required and must be under 100 characters." },
          { status: 400 },
        );
      }

      data.name = body.name.trim();
    }

    if (Object.prototype.hasOwnProperty.call(body, "theme")) {
      if (
        typeof body.theme !== "string" ||
        !THEMES.includes(body.theme as (typeof THEMES)[number])
      ) {
        return NextResponse.json(
          { message: "Invalid theme selected." },
          { status: 400 },
        );
      }

      data.theme = body.theme as (typeof THEMES)[number];
    }

    if (Object.keys(data).length === 0) {
      return NextResponse.json(
        { message: "No valid settings were provided." },
        { status: 400 },
      );
    }

    const user = await prisma.user.update({
      where: { id: session.user.id },
      data,
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        theme: true,
        updatedAt: true,
      },
    });

    return NextResponse.json({
      message: "Settings updated successfully.",
      user,
    });
  } catch (error) {
    console.error("[SETTINGS_UPDATE]", error);

    return NextResponse.json(
      { message: "Failed to update settings." },
      { status: 500 },
    );
  }
}
