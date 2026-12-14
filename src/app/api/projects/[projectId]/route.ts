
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

type RouteContext = {
  params: Promise<{ projectId: string }>;
};

async function getProject(projectId: string, workspaceId: string) {
  return prisma.project.findFirst({
    where: {
      id: projectId,
      workspaceId,
    },
    include: {
      _count: {
        select: {
          members: true,
          tasks: true,
          milestones: true,
          notes: true,
        },
      },
    },
  });
}

// GET /api/projects/[projectId]
export async function GET(
  _request: NextRequest,
  { params }: RouteContext,
) {
  try {
    const session = await getCurrentSession();

    if (!session) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 },
      );
    }

    const { projectId } = await params;

    const project = await getProject(
      projectId,
      session.workspace.id,
    );

    if (!project) {
      return NextResponse.json(
        { error: "Project not found." },
        { status: 404 },
      );
    }

    return NextResponse.json({ project });
  } catch (error) {
    console.error("[GET /api/projects/[projectId]]", error);

    return NextResponse.json(
      { error: "Failed to fetch project." },
      { status: 500 },
    );
  }
}

// PATCH /api/projects/[projectId]
export async function PATCH(
  request: NextRequest,
  { params }: RouteContext,
) {
  try {
    const session = await getCurrentSession();

    if (!session) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 },
      );
    }

    const { projectId } = await params;

    const existingProject = await prisma.project.findFirst({
      where: {
        id: projectId,
        workspaceId: session.workspace.id,
      },
      select: { id: true },
    });

    if (!existingProject) {
      return NextResponse.json(
        { error: "Project not found." },
        { status: 404 },
      );
    }

    const body = await request.json().catch(() => null);

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        { error: "Invalid request body." },
        { status: 400 },
      );
    }

    const data: {
      name?: string;
      description?: string | null;
      status?: (typeof allowedStatuses)[number];
    } = {};

    if ("name" in body) {
      if (typeof body.name !== "string" || !body.name.trim()) {
        return NextResponse.json(
          { error: "Project name is required." },
          { status: 400 },
        );
      }

      if (body.name.trim().length > 150) {
        return NextResponse.json(
          { error: "Project name cannot exceed 150 characters." },
          { status: 400 },
        );
      }

      data.name = body.name.trim();
    }

    if ("description" in body) {
      if (
        body.description !== null &&
        typeof body.description !== "string"
      ) {
        return NextResponse.json(
          { error: "Description must be a string." },
          { status: 400 },
        );
      }

      data.description =
        typeof body.description === "string"
          ? body.description.trim() || null
          : null;
    }

    if ("status" in body) {
      if (
        typeof body.status !== "string" ||
        !allowedStatuses.includes(
          body.status as (typeof allowedStatuses)[number],
        )
      ) {
        return NextResponse.json(
          { error: "Invalid project status." },
          { status: 400 },
        );
      }

      data.status = body.status as (typeof allowedStatuses)[number];
    }

    if (Object.keys(data).length === 0) {
      return NextResponse.json(
        { error: "No valid fields provided to update." },
        { status: 400 },
      );
    }

    const project = await prisma.project.update({
      where: { id: projectId },
      data,
      select: {
        id: true,
        name: true,
        description: true,
        status: true,
        updatedAt: true,
      },
    });

    return NextResponse.json({
      message: "Project updated successfully.",
      project,
    });
  } catch (error) {
    console.error("[PATCH /api/projects/[projectId]]", error);

    return NextResponse.json(
      { error: "Failed to update project." },
      { status: 500 },
    );
  }
}

// DELETE /api/projects/[projectId]
export async function DELETE(
  _request: NextRequest,
  { params }: RouteContext,
) {
  try {
    const session = await getCurrentSession();

    if (!session) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 },
      );
    }

    const { projectId } = await params;

    const existingProject = await prisma.project.findFirst({
      where: {
        id: projectId,
        workspaceId: session.workspace.id,
      },
      select: { id: true },
    });

    if (!existingProject) {
      return NextResponse.json(
        { error: "Project not found." },
        { status: 404 },
      );
    }

    await prisma.project.delete({
      where: { id: projectId },
    });

    return NextResponse.json({
      message: "Project deleted successfully.",
    });
  } catch (error) {
    console.error("[DELETE /api/projects/[projectId]]", error);

    return NextResponse.json(
      { error: "Failed to delete project." },
      { status: 500 },
    );
  }
}
