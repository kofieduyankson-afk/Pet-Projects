
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentSession } from "@/lib/auth";
import { createBoardRevision } from "@/lib/board-history";

type RouteContext = {
  params: Promise<{ projectId: string }>;
};

async function getBoard(projectId: string, workspaceId: string) {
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

function validNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

// POST: Place an uploaded asset on the board.
export async function POST(
  request: NextRequest,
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
    const body = await request.json().catch(() => null);

    const assetId =
      typeof body?.assetId === "string" ? body.assetId : "";

    if (!assetId) {
      return NextResponse.json(
        { error: "Asset ID is required." },
        { status: 400 },
      );
    }

    const board = await getBoard(projectId, session.workspace.id);

    if (!board) {
      return NextResponse.json(
        { error: "Project not found." },
        { status: 404 },
      );
    }

    const asset = await prisma.boardAsset.findFirst({
      where: { id: assetId, projectId },
      select: { id: true },
    });

    if (!asset) {
      return NextResponse.json(
        { error: "Image asset not found." },
        { status: 404 },
      );
    }

    const existingPlacement =
      await prisma.boardAssetPlacement.findUnique({
        where: {
          boardId_assetId: {
            boardId: board.id,
            assetId,
          },
        },
        select: { id: true },
      });

    const placement = await prisma.boardAssetPlacement.upsert({
      where: {
        boardId_assetId: {
          boardId: board.id,
          assetId,
        },
      },
      update: {},
      create: {
        boardId: board.id,
        assetId,
        positionX: validNumber(body.positionX)
          ? body.positionX
          : 180,
        positionY: validNumber(body.positionY)
          ? body.positionY
          : 160,
        width: 280,
        height: 200,
        zIndex: 1,
      },
    });

    if (!existingPlacement) {
      await prisma.$transaction(async (tx) => {
        // Perform the board mutation using tx.

        await createBoardRevision(tx, {
          boardId: board.id,
          actorId: session.user.id,
          title: "Image added",
          summary: "An image was added to the board.",
        });
     }, {
  maxWait: 10000,
  timeout: 30000,
});
    }

    return NextResponse.json(
      { success: true, placement },
      { status: 201 },
    );
  } catch (error) {
    console.error("[ADD BOARD ASSET]", error);

    return NextResponse.json(
      { error: "Failed to add image to board." },
      { status: 500 },
    );
  }
}

// PATCH: Save an image placement's position and dimensions.
export async function PATCH(
  request: NextRequest,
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
    const body = await request.json().catch(() => null);

    const placementId =
      typeof body?.placementId === "string"
        ? body.placementId
        : "";

    if (
      !placementId ||
      !validNumber(body.positionX) ||
      !validNumber(body.positionY)
    ) {
      return NextResponse.json(
        {
          error: "A placement ID and valid position are required.",
        },
        { status: 400 },
      );
    }

    const board = await getBoard(projectId, session.workspace.id);

    if (!board) {
      return NextResponse.json(
        { error: "Project not found." },
        { status: 404 },
      );
    }

    const currentPlacement =
      await prisma.boardAssetPlacement.findFirst({
        where: {
          id: placementId,
          boardId: board.id,
        },
      });

    if (!currentPlacement) {
      return NextResponse.json(
        { error: "Image placement not found." },
        { status: 404 },
      );
    }

    const data: {
      positionX: number;
      positionY: number;
      width?: number;
      height?: number;
      zIndex?: number;
    } = {
      positionX: body.positionX,
      positionY: body.positionY,
    };

    if (validNumber(body.width)) {
      data.width = Math.min(1200, Math.max(100, body.width));
    }

    if (validNumber(body.height)) {
      data.height = Math.min(1200, Math.max(100, body.height));
    }

    if (
      Number.isInteger(body.zIndex) &&
      body.zIndex >= 0 &&
      body.zIndex <= 10000
    ) {
      data.zIndex = body.zIndex;
    }

    const hasChanged = Object.entries(data).some(
      ([key, value]) =>
        currentPlacement[key as keyof typeof currentPlacement] !== value,
    );

    if (!hasChanged) {
      return NextResponse.json({
        success: true,
        message: "No changes detected.",
      });
    }

    await prisma.boardAssetPlacement.updateMany({
      where: {
        id: placementId,
        boardId: board.id,
      },
      data,
    });
await prisma.$transaction(async (tx) => {
  // Perform the board mutation using tx.

  await createBoardRevision(tx, {
    boardId: board.id,
    actorId: session.user.id,
    title: "Image added",
    summary: "An image was added to the board.",
  });
}, {
  maxWait: 10000,
  timeout: 30000,
});

    return NextResponse.json({
      success: true,
      message: "Image placement saved.",
    });
  } catch (error) {
    console.error("[UPDATE BOARD ASSET]", error);

    return NextResponse.json(
      { error: "Failed to update image placement." },
      { status: 500 },
    );
  }
}

// DELETE: Remove an image from the board, not from R2.
export async function DELETE(
  request: NextRequest,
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
    const placementId =
      request.nextUrl.searchParams.get("placementId");

    if (!placementId) {
      return NextResponse.json(
        { error: "Placement ID is required." },
        { status: 400 },
      );
    }

    const board = await getBoard(projectId, session.workspace.id);

    if (!board) {
      return NextResponse.json(
        { error: "Project not found." },
        { status: 404 },
      );
    }

    const result = await prisma.boardAssetPlacement.deleteMany({
      where: {
        id: placementId,
        boardId: board.id,
      },
    });

    if (result.count === 0) {
      return NextResponse.json(
        { error: "Image placement not found." },
        { status: 404 },
      );
    }

await prisma.$transaction(async (tx) => {
  // Perform the board mutation using tx.

  await createBoardRevision(tx, {
    boardId: board.id,
    actorId: session.user.id,
    title: "Image added",
    summary: "An image was added to the board.",
  });
}, {
  maxWait: 10000,
  timeout: 30000,
});

    return NextResponse.json({
      success: true,
      message: "Image removed from board.",
    });
  } catch (error) {
    console.error("[DELETE BOARD ASSET]", error);

    return NextResponse.json(
      { error: "Failed to remove image from board." },
      { status: 500 },
    );
  }
}
