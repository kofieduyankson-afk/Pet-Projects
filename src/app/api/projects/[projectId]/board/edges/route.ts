
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentSession } from "@/lib/auth";
import { createBoardRevision } from "@/lib/board-history";

type RouteContext = {
  params: Promise<{ projectId: string }>;
};

const allowedRelationshipTypes = [
  "REPORTS_TO",
  "WORKS_WITH",
  "RESPONSIBLE_FOR",
  "SUPPORTS",
  "RELATED_TO",
  "CUSTOM",
] as const;

async function getAccessibleBoard(
  projectId: string,
  workspaceId: string,
) {
  const project = await prisma.project.findFirst({
    where: { id: projectId, workspaceId },
    select: { id: true },
  });

  if (!project) return null;

  let board = await prisma.board.findFirst({
    where: { projectId, isDefault: true },
    select: { id: true },
  });

  if (!board) {
    board = await prisma.board.create({
      data: {
        projectId,
        name: "Main board",
        isDefault: true,
      },
      select: { id: true },
    });
  }

  return board;
}

// POST: Create a connection and its relationship.
export async function POST(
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
    const body = await request.json().catch(() => null);

    const sourceNodeId =
      typeof body?.sourceNodeId === "string"
        ? body.sourceNodeId
        : "";

    const targetNodeId =
      typeof body?.targetNodeId === "string"
        ? body.targetNodeId
        : "";

    const type = body?.type ?? "RELATED_TO";

    const label =
      typeof body?.label === "string"
        ? body.label.trim()
        : "";

    if (
      !sourceNodeId ||
      !targetNodeId ||
      sourceNodeId === targetNodeId
    ) {
      return NextResponse.json(
        { error: "Two different board nodes are required." },
        { status: 400 },
      );
    }

    if (
      !allowedRelationshipTypes.includes(
        type as (typeof allowedRelationshipTypes)[number],
      )
    ) {
      return NextResponse.json(
        { error: "Invalid relationship type." },
        { status: 400 },
      );
    }

    const board = await getAccessibleBoard(
      projectId,
      session.workspace.id,
    );

    if (!board) {
      return NextResponse.json(
        { error: "Project not found." },
        { status: 404 },
      );
    }

    const nodes = await prisma.boardNode.findMany({
      where: {
        boardId: board.id,
        id: {
          in: [sourceNodeId, targetNodeId],
        },
      },
      select: {
        id: true,
        personId: true,
      },
    });

    if (
      nodes.length !== 2 ||
      nodes.some((node) => !node.personId)
    ) {
      return NextResponse.json(
        {
          error:
            "Both connection endpoints must be people on this board.",
        },
        { status: 400 },
      );
    }

    const source = nodes.find(
      (node) => node.id === sourceNodeId,
    )!;

    const target = nodes.find(
      (node) => node.id === targetNodeId,
    )!;

    const existingEdge = await prisma.boardEdge.findFirst({
      where: {
        boardId: board.id,
        sourceNodeId,
        targetNodeId,
      },
    });

    if (existingEdge) {
      return NextResponse.json(
        { error: "This connection already exists." },
        { status: 409 },
      );
    }

    const edge = await prisma.$transaction(async (tx) => {
      const relationship = await tx.relationship.create({
        data: {
          workspaceId: session.workspace.id,
          type,
          label: label || null,
          sourceType: "PERSON",
          sourcePersonId: source.personId!,
          targetType: "PERSON",
          targetPersonId: target.personId!,
        },
      });

      return tx.boardEdge.create({
        data: {
          boardId: board.id,
          sourceNodeId,
          targetNodeId,
          relationshipId: relationship.id,
          lineType: "BEZIER",
        },
        include: {
          relationship: true,
        },
      });
    });

    await prisma.$transaction(async (tx) => {
      // Perform the board mutation using tx.

      await createBoardRevision(tx, {
        boardId: board.id,
        actorId: session.user.id,
        title: "Relationship added",
        summary: `Created a ${type.toLowerCase().replaceAll("_", " ")} connection.`,
      });
    }, {
  maxWait: 10000,
  timeout: 30000,
});

    return NextResponse.json(
      {
        message: "Relationship created.",
        edge,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("[CREATE BOARD EDGE]", error);

    return NextResponse.json(
      { error: "Failed to create relationship." },
      { status: 500 },
    );
  }
}


// DELETE: Remove a connection and its relationship if unused elsewhere.
export async function DELETE(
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

    const edgeId = request.nextUrl.searchParams.get("edgeId");

    if (!edgeId) {
      return NextResponse.json(
        { error: "Edge ID is required." },
        { status: 400 },
      );
    }

    const board = await getAccessibleBoard(
      projectId,
      session.workspace.id,
    );

    if (!board) {
      return NextResponse.json(
        { error: "Project not found." },
        { status: 404 },
      );
    }

    const deleted = await prisma.$transaction(
      async (tx) => {
        // 1. Find the edge on this board.
        const edge = await tx.boardEdge.findFirst({
          where: {
            id: edgeId,
            boardId: board.id,
          },
          select: {
            id: true,
            relationshipId: true,
          },
        });

        if (!edge) {
          return false;
        }

        // 2. Delete the visual connection.
        await tx.boardEdge.delete({
          where: {
            id: edge.id,
          },
        });

        // 3. Check whether another board still uses this relationship.
        if (edge.relationshipId) {
          const remainingEdges = await tx.boardEdge.count({
            where: {
              relationshipId: edge.relationshipId,
            },
          });

          // 4. Delete the relationship only when no edges reference it.
          if (remainingEdges === 0) {
            await tx.relationship.deleteMany({
              where: {
                id: edge.relationshipId,
                workspaceId: session.workspace.id,
              },
            });
          }
        }

        // 5. Record the deletion in board history.
        await createBoardRevision(tx, {
          boardId: board.id,
          actorId: session.user.id,
          title: "Relationship removed",
          summary:
            "Removed a connection from the investigation board.",
        });

        return true;
      },
      {
        maxWait: 10000,
        timeout: 30000,
      },
    );

    if (!deleted) {
      return NextResponse.json(
        { error: "Board connection not found." },
        { status: 404 },
      );
    }

    return NextResponse.json({
      message: "Connection removed.",
    });
  } catch (error) {
    console.error("[DELETE BOARD EDGE]", error);

    return NextResponse.json(
      { error: "Failed to remove connection." },
      { status: 500 },
    );
  }
}


// PATCH: Update a board-specific relationship label.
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
    const body = await request.json().catch(() => null);

    const edgeId =
      typeof body?.edgeId === "string"
        ? body.edgeId
        : "";

    const label =
      typeof body?.label === "string"
        ? body.label.trim()
        : null;

    if (!edgeId || label === null) {
      return NextResponse.json(
        { error: "Edge ID and a valid label are required." },
        { status: 400 },
      );
    }

    if (label.length > 100) {
      return NextResponse.json(
        {
          error:
            "Relationship labels cannot exceed 100 characters.",
        },
        { status: 400 },
      );
    }

    const board = await getAccessibleBoard(
      projectId,
      session.workspace.id,
    );

    if (!board) {
      return NextResponse.json(
        { error: "Project not found." },
        { status: 404 },
      );
    }

    const existingEdge = await prisma.boardEdge.findFirst({
      where: {
        id: edgeId,
        boardId: board.id,
      },
      select: {
        id: true,
        label: true,
      },
    });

    if (!existingEdge) {
      return NextResponse.json(
        { error: "Relationship not found on this board." },
        { status: 404 },
      );
    }

    const normalizedLabel = label || null;

    // Avoid creating revisions for unchanged labels.
    if (existingEdge.label === normalizedLabel) {
      return NextResponse.json({
        message: "Relationship label is unchanged.",
        edge: existingEdge,
      });
    }

    const edge = await prisma.boardEdge.update({
      where: {
        id: edgeId,
      },
      data: {
        label: normalizedLabel,
      },
      select: {
        id: true,
        label: true,
      },
    });

    await prisma.$transaction(async (tx) => {
      // Perform the board mutation using tx.

      await createBoardRevision(tx, {
        boardId: board.id,
        actorId: session.user.id,
        title: "Relationship updated",
        summary: `Changed a relationship label to "${normalizedLabel || "default"}".`,
      });
    });

    return NextResponse.json({
      message: "Relationship label updated.",
      edge,
    });
  } catch (error) {
    console.error("[UPDATE BOARD EDGE]", error);

    return NextResponse.json(
      { error: "Failed to update relationship label." },
      { status: 500 },
    );
  }
}
