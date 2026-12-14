import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentSession } from "@/lib/auth";
import { createDownloadUrl } from "@/lib/r2";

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
        { error: "Unauthorized" },
        { status: 401 },
      );
    }

    const { projectId } = await params;

    const project = await prisma.project.findFirst({
      where: {
        id: projectId,
        workspaceId: session.workspace.id,
      },
      select: {
        id: true,
        name: true,
        description: true,
        status: true,
      },
    });

    if (!project) {
      return NextResponse.json(
        { error: "Project not found." },
        { status: 404 },
      );
    }

    const include = {
      nodes: {
        orderBy: { zIndex: "asc" as const },
        include: {
          person: {
            select: {
              id: true,
              name: true,
              alias: true,
              jobTitle: true,
              email: true,
              bio: true,
              avatarUrl: true,
              department: {
                select: {
                  name: true,
                  color: true,
                },
              },
            },
          },
        },
      },
      edges: {
        include: {
          relationship: {
            select: {
              id: true,
              type: true,
              label: true,
              description: true,
            },
          },
        },
      },
      assetPlacements: {
        orderBy: { zIndex: "asc" as const },
        include: {
          asset: {
            select: {
              id: true,
              projectId: true,
              storageKey: true,
              originalName: true,
              contentType: true,
              size: true,
              width: true,
              height: true,
              caption: true,
              createdAt: true,
            },
          },
        },
      },
    };

    let board = await prisma.board.findFirst({
      where: {
        projectId,
        isDefault: true,
      },
      include,
    });

    if (!board) {
      board = await prisma.board.create({
        data: {
          projectId,
          name: "Main board",
          isDefault: true,
        },
        include,
      });
    }

    // Generate signed URLs for person profile pictures.
    const nodes = await Promise.all(
      board.nodes.map(async (node) => {
        if (!node.person) {
          return node;
        }

        const avatarUrl = node.person.avatarUrl
          ? await createDownloadUrl(node.person.avatarUrl)
          : null;

        const {
          avatarUrl: _avatarStorageKey,
          ...person
        } = node.person;

        return {
          ...node,
          person: {
            ...person,
            avatarUrl,
          },
        };
      }),
    );

    // Generate signed URLs for board image assets.
    const assetPlacements = await Promise.all(
      board.assetPlacements.map(async (placement) => {
        const downloadUrl = await createDownloadUrl(
          placement.asset.storageKey,
        );

        const {
          storageKey: _storageKey,
          ...asset
        } = placement.asset;

        return {
          ...placement,
          asset: {
            ...asset,
            downloadUrl,
          },
        };
      }),
    );

    return NextResponse.json({
      project,
      board: {
        ...board,
        nodes,
        assetPlacements,
      },
    });
  } catch (error) {
    console.error("[GET PROJECT BOARD]", error);

    return NextResponse.json(
      { error: "Failed to load project board." },
      { status: 500 },
    );
  }
}