
import { NextRequest, NextResponse } from "next/server";
import argon2 from "argon2";
import { prisma } from "@/lib/prisma";
import { createSession } from "@/lib/auth";


export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const email =
      typeof body.email === "string"
        ? body.email.trim().toLowerCase()
        : "";

    const password =
      typeof body.password === "string" ? body.password : "";

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required." },
        { status: 400 },
      );
    }

    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        memberships: {
          orderBy: { createdAt: "asc" },
          take: 1,
          include: {
            workspace: true,
          },
        },
      },
    });

    if (!user?.passwordHash || !user.memberships[0]) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 },
      );
    }

    const validPassword = await argon2.verify(
      user.passwordHash,
      password,
    );

    if (!validPassword) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 },
      );
    }

    const membership = user.memberships[0];

    await createSession(user.id, membership.workspaceId);

    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

   return NextResponse.json({
  message: "Login successful.",
  authenticated: true,
  user: {
    id: user.id,
    name: user.name,
    email: user.email,
  },
  workspace: {
    id: membership.workspace.id,
    name: membership.workspace.name,
    slug: membership.workspace.slug,
  },
});
  } catch (error) {
    console.error("[AUTH_LOGIN]", error);

    return NextResponse.json(
      { error: "Unable to log in. Please try again." },
      { status: 500 },
    );
  }
}
