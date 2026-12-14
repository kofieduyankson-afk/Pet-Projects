
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentSession } from "@/lib/auth";

type RouteContext = {
  params: Promise<{
    projectId: string;
    revisionId: string;
  }>;
};

export async function GET(
  _request: NextRequest,
  { params }: RouteContext,
) {
  try {
    const session = await getCurrentSession();

    if (!session) {
      return NextResponse.json(
        { error: "Unauthorized." },
        { status: 401 },
      );
    }

    const { projectId, revisionId } = await params;

    const project = await prisma.project.findFirst({
      where: {
        id: projectId,
        workspaceId: session.workspace.id,
      },
      select: {
        id: true,
      },
    });

    if (!project) {
      return NextResponse.json(
        { error: "Project not found." },
        { status: 404 },
      );
    }

    const board = await prisma.board.findFirst({
      where: {
        projectId,
        isDefault: true,
      },
      select: {
        id: true,
      },
    });

    if (!board) {
      return NextResponse.json(
        { error: "Board not found." },
        { status: 404 },
      );
    }

    const revision = await prisma.boardRevision.findFirst({
      where: {
        id: revisionId,
        boardId: board.id,
      },
      select: {
        id: true,
        boardId: true,
        version: true,
        title: true,
        summary: true,
        snapshot: true,
        createdAt: true,
        createdBy: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        notes: {
          orderBy: {
            createdAt: "desc",
          },
          select: {
            id: true,
            title: true,
            body: true,
            createdAt: true,
            updatedAt: true,
            author: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
        },
      },
    });

    if (!revision) {
      return NextResponse.json(
        { error: "Revision not found." },
        { status: 404 },
      );
    }

    return NextResponse.json({
      success: true,
      revision: {
        id: revision.id,
        boardId: revision.boardId,
        version: revision.version,
        title: revision.title,
        summary: revision.summary,
        snapshot: revision.snapshot,
        createdAt: revision.createdAt,
        createdBy: revision.createdBy,
        notes: revision.notes,
      },
    });
  } catch (error) {
    console.error("[GET BOARD REVISION]", error);

    return NextResponse.json(
      { error: "Failed to load board revision." },
      { status: 500 },
    );
  }
}
