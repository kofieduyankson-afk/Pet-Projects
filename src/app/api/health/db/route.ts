
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;

    const [users, workspaces, projects, people] = await Promise.all([
      prisma.user.count(),
      prisma.workspace.count(),
      prisma.project.count(),
      prisma.person.count(),
    ]);

    return NextResponse.json({
      status: "ok",
      database: "connected",
      counts: {
        users,
        workspaces,
        projects,
        people,
      },
    });
  } catch (error) {
    console.error("[DB_HEALTH] Database connection failed:", error);

    return NextResponse.json(
      {
        status: "error",
        message: "Database connection failed.",
      },
      { status: 503 },
    );
  }
}
