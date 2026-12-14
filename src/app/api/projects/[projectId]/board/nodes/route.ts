
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentSession } from "@/lib/auth";
import { createBoardRevision } from "@/lib/board-history";

type RouteContext = {
  params: Promise<{ projectId: string }>;
};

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
      data: { projectId, name: "Main board", isDefault: true },
      select: { id: true },
    });
  }

  return board;
}

// POST: Add a person to the project and board.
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

    const personId =
      typeof body?.personId === "string" ? body.personId : "";

    if (!personId) {
      return NextResponse.json(
        { error: "Person ID is required." },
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

    const person = await prisma.person.findFirst({
      where: {
        id: personId,
        workspaceId: session.workspace.id,
        archivedAt: null,
      },
      select: { id: true },
    });

    if (!person) {
      return NextResponse.json(
        { error: "Person not found." },
        { status: 404 },
      );
    }

    const existingNode = await prisma.boardNode.findFirst({
      where: {
        boardId: board.id,
        personId,
      },
      include: {
        person: {
          select: {
            id: true,
            name: true,
            jobTitle: true,
          },
        },
      },
    });

    if (existingNode) {
      return NextResponse.json({
        message: "Person is already on the board.",
        node: existingNode,
      });
    }

    const node = await prisma.$transaction(async (tx) => {
      await tx.projectMember.upsert({
        where: {
          projectId_personId: {
            projectId,
            personId,
          },
        },
        update: {},
        create: {
          projectId,
          personId,
          role: "CONTRIBUTOR",
        },
      });

      const createdNode = await tx.boardNode.create({
        data: {
          boardId: board.id,
          type: "PERSON",
          personId,
          positionX:
            typeof body.positionX === "number" &&
            Number.isFinite(body.positionX)
              ? body.positionX
              : 100,
          positionY:
            typeof body.positionY === "number" &&
            Number.isFinite(body.positionY)
              ? body.positionY
              : 100,
        },
        include: {
          person: {
            select: {
              id: true,
              name: true,
              alias: true,
              jobTitle: true,
              email: true,
              department: {
                select: {
                  name: true,
                  color: true,
                },
              },
            },
          },
        },
      });

   
    await createBoardRevision(tx, {
      boardId: board.id,
      actorId: session.user.id,
      title: "Person added",
      summary: "Added a person to the board.",
    });

    return createdNode;
  },
  {
    maxWait: 10000,
    timeout: 30000,
  },
);

    return NextResponse.json(
      {
        message: "Person added to board.",
        node,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("[ADD BOARD NODE]", error);

    return NextResponse.json(
      { error: "Failed to add person to board." },
      { status: 500 },
    );
  }
}

// PATCH: Save a node's position after dragging.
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

    const nodeId =
      typeof body?.nodeId === "string" ? body.nodeId : "";

    const positionX = body?.positionX;
    const positionY = body?.positionY;

    if (
      !nodeId ||
      typeof positionX !== "number" ||
      !Number.isFinite(positionX) ||
      typeof positionY !== "number" ||
      !Number.isFinite(positionY)
    ) {
      return NextResponse.json(
        { error: "A node ID and valid position are required." },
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

    const result = await prisma.$transaction(async (tx) => {
      const existingNode = await tx.boardNode.findFirst({
        where: {
          id: nodeId,
          boardId: board.id,
        },
        include: {
          person: {
            select: { name: true },
          },
        },
      });

      if (!existingNode) {
        return { found: false, changed: false };
      }

      const changed =
        existingNode.positionX !== positionX ||
        existingNode.positionY !== positionY;

      if (!changed) {
        return { found: true, changed: false };
      }

      await tx.boardNode.update({
        where: { id: nodeId },
        data: {
          positionX,
          positionY,
        },
      });

      await createBoardRevision(tx, {
        boardId: board.id,
        actorId: session.user.id,
        title: "Person moved",
        summary: `${existingNode.person?.name ?? "A person"} was moved on the board.`,
      });

      return { found: true, changed: true };
   }, {
  maxWait: 10000,
  timeout: 30000,
});

    if (!result.found) {
      return NextResponse.json(
        { error: "Board node not found." },
        { status: 404 },
      );
    }

    return NextResponse.json({
      message: "Node position saved.",
      revisionCreated: result.changed,
    });
  } catch (error) {
    console.error("[UPDATE BOARD NODE]", error);

    return NextResponse.json(
      { error: "Failed to update board node." },
      { status: 500 },
    );
  }
}

// DELETE: Remove a card from the board.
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
    const nodeId = request.nextUrl.searchParams.get("nodeId");

    if (!nodeId) {
      return NextResponse.json(
        { error: "Node ID is required." },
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

    const result = await prisma.$transaction(async (tx) => {
      const existingNode = await tx.boardNode.findFirst({
        where: {
          id: nodeId,
          boardId: board.id,
        },
        include: {
          person: {
            select: { name: true },
          },
          task: {
            select: { title: true },
          },
          milestone: {
            select: { title: true },
          },
        },
      });

      if (!existingNode) {
        return { found: false };
      }

      await tx.boardNode.delete({
        where: { id: nodeId },
      });

      const entityName =
        existingNode.person?.name ??
        existingNode.task?.title ??
        existingNode.milestone?.title ??
        "A board item";

      await createBoardRevision(tx, {
        boardId: board.id,
        actorId: session.user.id,
        title: "Board item removed",
        summary: `${entityName} was removed from the board.`,
      });

      return { found: true };
   }, {
  maxWait: 10000,
  timeout: 30000,
});

    if (!result.found) {
      return NextResponse.json(
        { error: "Board node not found." },
        { status: 404 },
      );
    }

    return NextResponse.json({
      message: "Node removed from board.",
    });
  } catch (error) {
    console.error("[DELETE BOARD NODE]", error);

    return NextResponse.json(
      { error: "Failed to remove board node." },
      { status: 500 },
    );
  }
}
