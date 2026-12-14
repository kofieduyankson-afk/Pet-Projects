
import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentSession } from "@/lib/auth";
import { createBoardRevision } from "@/lib/board-history";

type RouteContext = {
  params: Promise<{
    projectId: string;
    revisionId: string;
  }>;
};

type SnapshotNode = {
  id: string;
  type: "PERSON" | "TASK" | "MILESTONE";
  personId: string | null;
  taskId: string | null;
  milestoneId: string | null;
  positionX: number;
  positionY: number;
  width: number | null;
  height: number | null;
  zIndex: number;
  style: Prisma.JsonValue;
};

type SnapshotEdge = {
  id: string;
  sourceNodeId: string;
  targetNodeId: string;
  sourceHandle: string | null;
  targetHandle: string | null;
  relationshipId: string | null;
  taskDependencyId: string | null;
  lineType: "BEZIER" | "STRAIGHT" | "STEP" | "SMOOTH_STEP";
  label: string | null;
  color: string | null;
  animated: boolean;
  style: Prisma.JsonValue;
  relationship: {
    id: string;
    workspaceId: string;
    type: "REPORTS_TO" | "WORKS_WITH" | "RESPONSIBLE_FOR" | "SUPPORTS" | "RELATED_TO" | "CUSTOM";
    label: string | null;
    description: string | null;
    sourceType: "PERSON" | "PROJECT" | "TASK" | "MILESTONE";
    sourcePersonId: string | null;
    sourceProjectId: string | null;
    sourceTaskId: string | null;
    sourceMilestoneId: string | null;
    targetType: "PERSON" | "PROJECT" | "TASK" | "MILESTONE";
    targetPersonId: string | null;
    targetProjectId: string | null;
    targetTaskId: string | null;
    targetMilestoneId: string | null;
    metadata: Prisma.JsonValue;
  } | null;
  taskDependency: {
    id: string;
    taskId: string;
    dependsOnTaskId: string;
  } | null;
  assets: Array<{
    assetId: string;
  }>;
};

type SnapshotPlacement = {
  id: string;
  assetId: string;
  positionX: number;
  positionY: number;
  width: number | null;
  height: number | null;
  zIndex: number;
  caption: string | null;
};

type BoardSnapshot = {
  board: {
    name: string;
    type: "RELATIONSHIP_MAP" | "TIMELINE" | "FREEFORM";
    viewportX: number;
    viewportY: number;
    zoom: number;
    settings: Prisma.JsonValue;
  };
  nodes: SnapshotNode[];
  edges: SnapshotEdge[];
  assetPlacements: SnapshotPlacement[];
};

export async function POST(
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
      return NextResponse.json(
        { error: "Board not found." },
        { status: 404 },
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      // Serialize restores and revision creation for this board.
      await tx.$queryRaw(
        Prisma.sql`SELECT pg_advisory_xact_lock(hashtext(${board.id}))`,
      );

      const revision = await tx.boardRevision.findFirst({
        where: {
          id: revisionId,
          boardId: board.id,
        },
        select: {
          id: true,
          version: true,
          snapshot: true,
        },
      });

      if (!revision) {
        throw new Error("REVISION_NOT_FOUND");
      }

      const snapshot = revision.snapshot as unknown as BoardSnapshot;

      if (
        !snapshot?.board ||
        !Array.isArray(snapshot.nodes) ||
        !Array.isArray(snapshot.edges) ||
        !Array.isArray(snapshot.assetPlacements)
      ) {
        throw new Error("INVALID_SNAPSHOT");
      }

      // Only restore entities that still belong to this project/workspace.
      const personIds = snapshot.nodes
        .filter((node) => node.type === "PERSON" && node.personId)
        .map((node) => node.personId as string);

      const taskIds = snapshot.nodes
        .filter((node) => node.type === "TASK" && node.taskId)
        .map((node) => node.taskId as string);

      const milestoneIds = snapshot.nodes
        .filter((node) => node.type === "MILESTONE" && node.milestoneId)
        .map((node) => node.milestoneId as string);

      const [people, tasks, milestones, assets] = await Promise.all([
        tx.person.findMany({
          where: {
            id: { in: personIds },
            workspaceId: session.workspace.id,
          },
          select: { id: true },
        }),
        tx.task.findMany({
          where: {
            id: { in: taskIds },
            projectId,
          },
          select: { id: true },
        }),
        tx.milestone.findMany({
          where: {
            id: { in: milestoneIds },
            projectId,
          },
          select: { id: true },
        }),
        tx.boardAsset.findMany({
          where: {
            projectId,
            id: {
              in: [
                ...snapshot.assetPlacements.map((item) => item.assetId),
                ...snapshot.edges.flatMap((edge) =>
                  (edge.assets ?? []).map((asset) => asset.assetId),
                ),
              ],
            },
          },
          select: { id: true },
        }),
      ]);

      const validPeople = new Set(people.map((item) => item.id));
      const validTasks = new Set(tasks.map((item) => item.id));
      const validMilestones = new Set(milestones.map((item) => item.id));
      const validAssets = new Set(assets.map((item) => item.id));

      const validNodes = snapshot.nodes.filter((node) => {
        if (node.type === "PERSON") {
          return !!node.personId && validPeople.has(node.personId);
        }

        if (node.type === "TASK") {
          return !!node.taskId && validTasks.has(node.taskId);
        }

        if (node.type === "MILESTONE") {
          return !!node.milestoneId &&
            validMilestones.has(node.milestoneId);
        }

        return false;
      });

      const validNodeIds = new Set(validNodes.map((node) => node.id));

      // Remove existing board contents. Semantic project records are
      // not deleted simply because their board edges are removed.
      await tx.boardEdge.deleteMany({
        where: { boardId: board.id },
      });

      await tx.boardAssetPlacement.deleteMany({
        where: { boardId: board.id },
      });

      await tx.boardNode.deleteMany({
        where: { boardId: board.id },
      });

      await tx.board.update({
        where: { id: board.id },
        data: {
          name: snapshot.board.name,
          type: snapshot.board.type,
          viewportX: snapshot.board.viewportX,
          viewportY: snapshot.board.viewportY,
          zoom: snapshot.board.zoom,
          settings:
            snapshot.board.settings == null
              ? Prisma.DbNull
              : snapshot.board.settings as Prisma.InputJsonValue,
        },
      });

      // Recreate nodes first so their IDs can be used by edges.
      for (const node of validNodes) {
        await tx.boardNode.create({
          data: {
            id: node.id,
            boardId: board.id,
            type: node.type,
            personId: node.personId,
            taskId: node.taskId,
            milestoneId: node.milestoneId,
            positionX: node.positionX,
            positionY: node.positionY,
            width: node.width,
            height: node.height,
            zIndex: node.zIndex,
            style:
              node.style == null
                ? Prisma.DbNull
                : node.style as Prisma.InputJsonValue,
          },
        });
      }

      // Restore image placements only when the original asset still exists.
      for (const placement of snapshot.assetPlacements) {
        if (!validAssets.has(placement.assetId)) continue;

        await tx.boardAssetPlacement.create({
          data: {
            id: placement.id,
            boardId: board.id,
            assetId: placement.assetId,
            positionX: placement.positionX,
            positionY: placement.positionY,
            width: placement.width,
            height: placement.height,
            zIndex: placement.zIndex,
            caption: placement.caption,
          },
        });
      }

      // Restore semantic relationships if they were deleted after
      // this snapshot was created.
      const restoredRelationshipIds = new Set<string>();

      for (const edge of snapshot.edges) {
        const relationship = edge.relationship;

        if (
          !relationship ||
          !edge.relationshipId ||
          restoredRelationshipIds.has(relationship.id)
        ) {
          continue;
        }

        const existing = await tx.relationship.findUnique({
          where: { id: relationship.id },
          select: { id: true },
        });

        if (!existing) {
          if (relationship.workspaceId !== session.workspace.id) {
            continue;
          }

          await tx.relationship.create({
            data: {
              id: relationship.id,
              workspaceId: relationship.workspaceId,
              type: relationship.type,
              label: relationship.label,
              description: relationship.description,
              sourceType: relationship.sourceType,
              sourcePersonId: relationship.sourcePersonId,
              sourceProjectId: relationship.sourceProjectId,
              sourceTaskId: relationship.sourceTaskId,
              sourceMilestoneId: relationship.sourceMilestoneId,
              targetType: relationship.targetType,
              targetPersonId: relationship.targetPersonId,
              targetProjectId: relationship.targetProjectId,
              targetTaskId: relationship.targetTaskId,
              targetMilestoneId: relationship.targetMilestoneId,
              metadata:
                relationship.metadata == null
                  ? Prisma.DbNull
                  : relationship.metadata as Prisma.InputJsonValue,
            },
          });
        }

        restoredRelationshipIds.add(relationship.id);
      }

      // Restore task dependencies if they were deleted.
      const restoredDependencyIds = new Set<string>();

      for (const edge of snapshot.edges) {
        const dependency = edge.taskDependency;

        if (
          !dependency ||
          !edge.taskDependencyId ||
          restoredDependencyIds.has(dependency.id)
        ) {
          continue;
        }

        const existing = await tx.taskDependency.findUnique({
          where: { id: dependency.id },
          select: { id: true },
        });

        if (!existing) {
          if (
            !validTasks.has(dependency.taskId) &&
            !(await tx.task.findFirst({
              where: { id: dependency.taskId, projectId },
              select: { id: true },
            }))
          ) {
            continue;
          }

          const dependencyTasks = await tx.task.findMany({
            where: {
              id: {
                in: [
                  dependency.taskId,
                  dependency.dependsOnTaskId,
                ],
              },
              projectId,
            },
            select: { id: true },
          });

          if (dependencyTasks.length !== 2) continue;

          await tx.taskDependency.create({
            data: {
              id: dependency.id,
              taskId: dependency.taskId,
              dependsOnTaskId: dependency.dependsOnTaskId,
            },
          });
        }

        restoredDependencyIds.add(dependency.id);
      }

      // Recreate edges only when both endpoint nodes and semantic
      // records are available.
      for (const edge of snapshot.edges) {
        if (
          !validNodeIds.has(edge.sourceNodeId) ||
          !validNodeIds.has(edge.targetNodeId)
        ) {
          continue;
        }

        if (
          edge.relationshipId &&
          !restoredRelationshipIds.has(edge.relationshipId)
        ) {
          continue;
        }

        if (
          edge.taskDependencyId &&
          !restoredDependencyIds.has(edge.taskDependencyId)
        ) {
          continue;
        }

        await tx.boardEdge.create({
          data: {
            id: edge.id,
            boardId: board.id,
            sourceNodeId: edge.sourceNodeId,
            targetNodeId: edge.targetNodeId,
            sourceHandle: edge.sourceHandle,
            targetHandle: edge.targetHandle,
            relationshipId: edge.relationshipId,
            taskDependencyId: edge.taskDependencyId,
            lineType: edge.lineType,
            label: edge.label,
            color: edge.color,
            animated: edge.animated,
            style:
              edge.style == null
                ? Prisma.DbNull
                : edge.style as Prisma.InputJsonValue,
            assets: {
              create: (edge.assets ?? [])
                .filter((asset) => validAssets.has(asset.assetId))
                .map((asset) => ({
                  assetId: asset.assetId,
                })),
            },
          },
        });
      }

      // The restore itself becomes a new revision.
      const newRevision = await createBoardRevision(tx, {
        boardId: board.id,
        actorId: session.user.id,
        title: "Board restored",
        summary: `Restored from revision ${revision.version}.`,
      });

      return {
        restoredFrom: revision.version,
        newRevision,
        restoredNodes: validNodes.length,
      };
    }, {});

    return NextResponse.json({
      success: true,
      message: "Board restored successfully.",
      ...result,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "REVISION_NOT_FOUND") {
      return NextResponse.json(
        { error: "Revision not found." },
        { status: 404 },
      );
    }

    if (error instanceof Error && error.message === "INVALID_SNAPSHOT") {
      return NextResponse.json(
        { error: "This revision contains an invalid snapshot." },
        { status: 422 },
      );
    }

    console.error("[RESTORE BOARD REVISION]", error);

    return NextResponse.json(
      { error: "Failed to restore board revision." },
      { status: 500 },
    );
  }
}
