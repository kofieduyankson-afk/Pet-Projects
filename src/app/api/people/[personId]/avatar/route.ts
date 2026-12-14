
import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { prisma } from "@/lib/prisma";
import { getCurrentSession } from "@/lib/auth";
import {
  r2,
  createDownloadUrl,
  deleteR2Object,
  getR2Config,
} from "@/lib/r2";

type RouteContext = {
  params: Promise<{ personId: string }>;
};

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const allowedTypes = {
  "image/jpeg": {
    extension: "jpg",
    signature: (bytes: Uint8Array) =>
      bytes[0] === 0xff &&
      bytes[1] === 0xd8 &&
      bytes[2] === 0xff,
  },
  "image/png": {
    extension: "png",
    signature: (bytes: Uint8Array) =>
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47,
  },
  "image/webp": {
    extension: "webp",
    signature: (bytes: Uint8Array) =>
      bytes[0] === 0x52 &&
      bytes[1] === 0x49 &&
      bytes[2] === 0x46 &&
      bytes[3] === 0x46 &&
      bytes[8] === 0x57 &&
      bytes[9] === 0x45 &&
      bytes[10] === 0x42 &&
      bytes[11] === 0x50,
  },
};

export async function POST(
  request: NextRequest,
  { params }: RouteContext,
) {
  let uploadedKey: string | null = null;

  try {
    const session = await getCurrentSession();

    if (!session) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 },
      );
    }

    const { personId } = await params;

    const person = await prisma.person.findFirst({
      where: {
        id: personId,
        workspaceId: session.workspace.id,
        archivedAt: null,
      },
      select: {
        id: true,
        avatarUrl: true,
      },
    });

    if (!person) {
      return NextResponse.json(
        { error: "Person not found." },
        { status: 404 },
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Please select an image." },
        { status: 400 },
      );
    }

    if (file.size === 0 || file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: "Image must be between 1 byte and 5 MB." },
        { status: 400 },
      );
    }

    const fileConfig =
      allowedTypes[file.type as keyof typeof allowedTypes];

    if (!fileConfig) {
      return NextResponse.json(
        { error: "Only JPEG, PNG, and WebP images are supported." },
        { status: 400 },
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const bytes = new Uint8Array(buffer);

    if (!fileConfig.signature(bytes)) {
      return NextResponse.json(
        { error: "The uploaded file is not a valid image." },
        { status: 400 },
      );
    }

    const { bucketName } = getR2Config();

    const key =
      `workspaces/${session.workspace.id}/people/` +
      `${person.id}/avatar/${randomUUID()}.${fileConfig.extension}`;

    await r2.send(
      new PutObjectCommand({
        Bucket: bucketName,
        Key: key,
        Body: buffer,
        ContentType: file.type,
      }),
    );

    uploadedKey = key;

    await prisma.person.update({
      where: {
        id: person.id,
      },
      data: {
        avatarUrl: key,
      },
    });

    // Remove the previous image only after the database update succeeds.
    if (person.avatarUrl && person.avatarUrl !== key) {
      try {
        await deleteR2Object(person.avatarUrl);
      } catch (error) {
        console.error("[PERSON_AVATAR_OLD_IMAGE_DELETE]", error);
      }
    }

    const avatarUrl = await createDownloadUrl(key);

    return NextResponse.json({
      message: "Profile picture updated successfully.",
      avatarUrl,
    });
  } catch (error) {
    console.error("[PERSON_AVATAR_UPLOAD]", error);

    // Clean up the newly uploaded image if the operation failed.
    if (uploadedKey) {
      try {
        await deleteR2Object(uploadedKey);
      } catch (cleanupError) {
        console.error("[PERSON_AVATAR_CLEANUP]", cleanupError);
      }
    }

    return NextResponse.json(
      { error: "Failed to upload profile picture." },
      { status: 500 },
    );
  }
}
