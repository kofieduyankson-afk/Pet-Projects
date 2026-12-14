
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentSession } from "@/lib/auth";

type RouteContext = {
  params: Promise<{ projectId: string }>;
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

    const { projectId } = await params;

    const project = await prisma.project.findFirst({
      where: {
        id: projectId,
        workspaceId: session.workspace.id,
      },
      select: { id: true },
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
      select: { id: true },
    });

    if (!board) {
      return NextResponse.json({
        success: true,
        revisions: [],
      });
    }

    const revisions = await prisma.boardRevision.findMany({
      where: {
        boardId: board.id,
      },
      orderBy: {
        version: "desc",
      },
      select: {
        id: true,
        version: true,
        title: true,
        summary: true,
        createdAt: true,
        createdBy: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        _count: {
          select: {
            notes: true,
          },
        },
      },
    });

    return NextResponse.json({
      success: true,
      revisions: revisions.map((revision) => ({
        id: revision.id,
        version: revision.version,
        title: revision.title,
        summary: revision.summary,
        createdAt: revision.createdAt,
        createdBy: revision.createdBy,
        notesCount: revision._count.notes,
      })),
    });
  } catch (error) {
    console.error("[GET BOARD HISTORY]", error);

    return NextResponse.json(
      { error: "Failed to load board history." },
      { status: 500 },
    );
  }
}
