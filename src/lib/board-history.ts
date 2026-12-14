
import { Prisma } from "@/generated/prisma/client";

type Transaction = Prisma.TransactionClient;

type CreateBoardRevisionOptions = {
  boardId: string;
  actorId: string;
  title: string;
  summary: string;
};

export async function createBoardRevision(
  tx: Transaction,
  options: CreateBoardRevisionOptions,
) {
  const { boardId, actorId, title, summary } = options;

  // Serialize revision creation for this board so two simultaneous
  // changes cannot receive the same version number.
await tx.$queryRaw(
  Prisma.sql`
    SELECT pg_advisory_xact_lock(hashtext(${boardId})) IS NULL AS locked
  `,
);

  const board = await tx.board.findUnique({
    where: { id: boardId },
    include: {
      nodes: {
        include: {
          person: true,
          task: true,
          milestone: true,
        },
        orderBy: { createdAt: "asc" },
      },
      edges: {
        include: {
          relationship: true,
          taskDependency: true,
          assets: {
            include: {
              asset: true,
            },
          },
        },
        orderBy: { createdAt: "asc" },
      },
      assetPlacements: {
        include: {
          asset: true,
        },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (!board) {
    throw new Error("Board not found while creating revision.");
  }

  const latest = await tx.boardRevision.aggregate({
    where: { boardId },
    _max: { version: true },
  });

  const version = (latest._max.version ?? 0) + 1;

  // JSON serialization converts Date objects into ISO strings and
  // guarantees the snapshot is suitable for a Prisma Json field.
  const snapshot = JSON.parse(
    JSON.stringify({
      board: {
        id: board.id,
        name: board.name,
        type: board.type,
        viewportX: board.viewportX,
        viewportY: board.viewportY,
        zoom: board.zoom,
        settings: board.settings,
      },
      nodes: board.nodes,
      edges: board.edges,
      assetPlacements: board.assetPlacements,
    }),
  ) as Prisma.InputJsonValue;

  return tx.boardRevision.create({
    data: {
      boardId,
      version,
      title,
      summary,
      snapshot,
      createdById: actorId,
    },
  });
}
