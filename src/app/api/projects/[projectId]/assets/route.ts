
import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";

import { PutObjectCommand } from "@aws-sdk/client-s3";

import { getCurrentSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  createDownloadUrl,
  deleteR2Object,
  getR2Config,
  r2,
} from "@/lib/r2";

type RouteContext = {
  params: Promise<{ projectId: string }>;
};

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const MAX_REQUEST_SIZE = MAX_FILE_SIZE + 128 * 1024;

const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

/**
 * Verify the actual file signature instead of trusting
 * the MIME type supplied by the browser.
 */
function detectImageType(buffer: Buffer): string | null {
  // JPEG
  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return "image/jpeg";
  }

  // PNG
  if (
    buffer.length >= 8 &&
    buffer.subarray(0, 8).equals(
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
    )
  ) {
    return "image/png";
  }

  // GIF
  if (
    buffer.length >= 6 &&
    (
      buffer.subarray(0, 6).toString("ascii") === "GIF87a" ||
      buffer.subarray(0, 6).toString("ascii") === "GIF89a"
    )
  ) {
    return "image/gif";
  }

  // WebP
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "image/webp";
  }

  return null;
}

/**
 * Remove path separators and control characters from
 * the original filename before storing it.
 */
function sanitizeFileName(name: string): string {
  const sanitized = name
    .replace(/\\/g, "/")
    .split("/")
    .pop()
    ?.replace(/[\x00-\x1f\x7f]/g, "")
    .trim();

  return (sanitized || "image").slice(0, 255);
}

// POST /api/projects/[projectId]/assets
export async function POST(
  request: NextRequest,
  { params }: RouteContext
) {
  let uploadedKey: string | null = null;

  try {
    // 1. Authenticate the user.
    const session = await getCurrentSession();

    if (!session) {
      return NextResponse.json(
        { error: "Unauthorized." },
        { status: 401 }
      );
    }

    // 2. Reject excessively large requests early.
    const contentLength = Number(
      request.headers.get("content-length")
    );

    if (
      Number.isFinite(contentLength) &&
      contentLength > MAX_REQUEST_SIZE
    ) {
      return NextResponse.json(
        { error: "Images cannot exceed 10 MB." },
        { status: 413 }
      );
    }

    // 3. Resolve and authorize the project.
    const { projectId } = await params;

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

    // 4. Parse multipart form data.
    let formData: FormData;

    try {
      formData = await request.formData();
    } catch {
      return NextResponse.json(
        { error: "Invalid multipart upload." },
        { status: 400 }
      );
    }

    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Please provide an image file." },
        { status: 400 }
      );
    }

    // 5. Validate file size.
    if (file.size === 0) {
      return NextResponse.json(
        { error: "The uploaded file is empty." },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: "Images cannot exceed 10 MB." },
        { status: 413 }
      );
    }

    // 6. Validate declared MIME type.
    const extension = ALLOWED_TYPES[file.type];

    if (!extension) {
      return NextResponse.json(
        {
          error: "Only JPEG, PNG, WebP and GIF images are supported.",
        },
        { status: 400 }
      );
    }

    // 7. Read and inspect the actual file contents.
    const buffer = Buffer.from(await file.arrayBuffer());

    const detectedType = detectImageType(buffer);

    if (!detectedType || detectedType !== file.type) {
      return NextResponse.json(
        { error: "The uploaded file is not a valid supported image." },
        { status: 400 }
      );
    }

    // 8. Generate a server-controlled storage key.
    const key =
      `workspaces/${session.workspace.id}/` +
      `projects/${projectId}/images/` +
      `${randomUUID()}.${extension}`;

    const config = getR2Config();

    // 9. Upload to the private R2 bucket.
    await r2.send(
      new PutObjectCommand({
        Bucket: config.bucketName,
        Key: key,
        Body: buffer,
        ContentType: detectedType,
        ContentLength: file.size,
      })
    );

    uploadedKey = key;

    // 10. Generate a temporary private download URL.
    const downloadUrl = await createDownloadUrl(key);

    // 11. Persist the asset metadata in PostgreSQL.
    const asset = await prisma.boardAsset.create({
      data: {
        projectId: project.id,
        storageKey: key,
        originalName: sanitizeFileName(file.name),
        contentType: detectedType,
        size: file.size,
      },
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
    });

    // 12. Return the saved asset.
    return NextResponse.json(
      {
        success: true,
        asset: {
          ...asset,
          downloadUrl,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[R2_UPLOAD]", error);

    // Roll back the R2 object if the database operation fails.
    if (uploadedKey) {
      try {
        await deleteR2Object(uploadedKey);
      } catch (cleanupError) {
        console.error(
          "[R2_UPLOAD_CLEANUP] Failed to remove uploaded object:",
          cleanupError
        );
      }
    }

    return NextResponse.json(
      { error: "Failed to upload image." },
      { status: 500 }
    );
  }
}

// GET /api/projects/[projectId]/assets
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

    const assets = await prisma.boardAsset.findMany({
      where: {
        projectId: project.id,
      },
      orderBy: {
        createdAt: "desc",
      },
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
    });

    const results = await Promise.all(
      assets.map(async (asset) => {
        const downloadUrl = await createDownloadUrl(asset.storageKey);
        const { storageKey: _storageKey, ...metadata } = asset;

        return {
          ...metadata,
          downloadUrl,
        };
      }),
    );

    return NextResponse.json({
      success: true,
      assets: results,
      total: results.length,
    });
  } catch (error) {
    console.error("[GET PROJECT ASSETS]", error);

    return NextResponse.json(
      { error: "Failed to retrieve project images." },
      { status: 500 },
    );
  }
}