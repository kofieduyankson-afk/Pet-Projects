
import { NextRequest, NextResponse } from "next/server";

import { getCurrentSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createDownloadUrl } from "@/lib/r2";

type RouteContext = {
  params: Promise<{
    projectId: string;
    assetId: string;
  }>;
};
import { deleteR2Object } from "@/lib/r2";
// GET /api/projects/[projectId]/assets/[assetId]
export async function GET(
  _request: NextRequest,
  { params }: RouteContext
) {
  try {
    // 1. Authenticate the user.
    const session = await getCurrentSession();

    if (!session) {
      return NextResponse.json(
        { error: "Unauthorized." },
        { status: 401 }
      );
    }

    // 2. Resolve route parameters.
    const { projectId, assetId } = await params;

    // 3. Verify project ownership.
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
        { status: 404 }
      );
    }

    // 4. Find the asset within this project.
    const asset = await prisma.boardAsset.findFirst({
      where: {
        id: assetId,
        projectId: project.id,
      },
      select: {
        id: true,
        projectId: true,
        originalName: true,
        contentType: true,
        size: true,
        width: true,
        height: true,
        caption: true,
        createdAt: true,
        storageKey: true,
      },
    });

    if (!asset) {
      return NextResponse.json(
        { error: "Image asset not found." },
        { status: 404 }
      );
    }

    // 5. Generate a fresh temporary download URL.
    const downloadUrl = await createDownloadUrl(
      asset.storageKey
    );

    // 6. Return asset metadata and the signed URL.
    return NextResponse.json({
      success: true,
      asset: {
        id: asset.id,
        projectId: asset.projectId,
        originalName: asset.originalName,
        contentType: asset.contentType,
        size: asset.size,
        width: asset.width,
        height: asset.height,
        caption: asset.caption,
        createdAt: asset.createdAt,
        downloadUrl,
      },
    });
  } catch (error) {
    console.error("[GET PROJECT ASSET]", error);

    return NextResponse.json(
      { error: "Failed to retrieve image asset." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: RouteContext
) {
  try {
    const session = await getCurrentSession();

    if (!session) {
      return NextResponse.json(
        { error: "Unauthorized." },
        { status: 401 }
      );
    }

    const { projectId, assetId } = await params;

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
        { status: 404 }
      );
    }

    const asset = await prisma.boardAsset.findFirst({
      where: {
        id: assetId,
        projectId: project.id,
      },
      select: {
        id: true,
        storageKey: true,
      },
    });

    if (!asset) {
      return NextResponse.json(
        { error: "Image asset not found." },
        { status: 404 }
      );
    }

    // Delete the object from R2 first.
    await deleteR2Object(asset.storageKey);

    // Then remove its database record.
    await prisma.boardAsset.delete({
      where: {
        id: asset.id,
      },
    });

    return NextResponse.json({
      success: true,
      message: "Image asset deleted successfully.",
    });
  } catch (error) {
    console.error("[DELETE PROJECT ASSET]", error);

    return NextResponse.json(
      { error: "Failed to delete image asset." },
      { status: 500 }
    );
  }
}
