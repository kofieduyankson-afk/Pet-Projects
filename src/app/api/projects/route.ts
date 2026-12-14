
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentSession } from "@/lib/auth";

const allowedStatuses = [
  "PLANNING",
  "ACTIVE",
  "ON_HOLD",
  "COMPLETED",
  "ARCHIVED",
] as const;

export async function GET() {
  try {
    const session = await getCurrentSession();

    if (!session) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 },
      );
    }

    const projects = await prisma.project.findMany({
      where: {
        workspaceId: session.workspace.id,
      },
      orderBy: {
        updatedAt: "desc",
      },
      select: {
        id: true,
        name: true,
        description: true,
        status: true,
        updatedAt: true,
        _count: {
          select: {
            members: true,
          },
        },
      },
    });

    return NextResponse.json({
      projects: projects.map((project) => ({
        id: project.id,
        name: project.name,
        description: project.description,
        status: project.status,
        updatedAt: project.updatedAt,
        members: project._count.members,
      })),
    });
  } catch (error) {
    console.error("[GET /api/projects]", error);

    return NextResponse.json(
      { error: "Failed to fetch projects." },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getCurrentSession();

    if (!session) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 },
      );
    }

    const body = await request.json().catch(() => null);

    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { error: "Invalid request body." },
        { status: 400 },
      );
    }

    const name =
      typeof body.name === "string" ? body.name.trim() : "";

    const description =
      typeof body.description === "string"
        ? body.description.trim()
        : "";

    const status =
      typeof body.status === "string" ? body.status : "";

    if (!name) {
      return NextResponse.json(
        { error: "Project name is required." },
        { status: 400 },
      );
    }

    if (name.length > 150) {
      return NextResponse.json(
        { error: "Project name cannot exceed 150 characters." },
        { status: 400 },
      );
    }

    if (!allowedStatuses.includes(status as (typeof allowedStatuses)[number])) {
      return NextResponse.json(
        { error: "Invalid project status." },
        { status: 400 },
      );
    }

    const project = await prisma.project.create({
      data: {
        name,
        description: description || null,
        status: status as (typeof allowedStatuses)[number],
        workspaceId: session.workspace.id,
      },
      select: {
        id: true,
        name: true,
        description: true,
        status: true,
        updatedAt: true,
      },
    });

    return NextResponse.json(
      {
        message: "Project created successfully.",
        project,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("[POST /api/projects]", error);

    return NextResponse.json(
      { error: "Failed to create project." },
      { status: 500 },
    );
  }
}
