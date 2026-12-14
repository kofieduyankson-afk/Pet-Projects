
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentSession } from "@/lib/auth";
import { createDownloadUrl } from "@/lib/r2";
import { Prisma } from "@/generated/prisma/client";
const allowedEmploymentTypes = [
  "SAINT",
   "ASHAWO",
   "NORMAL",
   "DELUSIONAL",
   "MENTALLY_INEPT",
   "SPAWN_OF_SATAN",
   "PROBLEMATIC",
   "WEIRD",
   "OTHER"
] as const;

type RouteContext = {
  params: Promise<{ personId: string }>;
};

async function findWorkspacePerson(personId: string, workspaceId: string) {
  return prisma.person.findFirst({
    where: { id: personId, workspaceId, archivedAt: null },
  });
}

// GET /api/people/[personId]
export async function GET(
  _request: NextRequest,
  { params }: RouteContext,
) {
  try {
    const session = await getCurrentSession();

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { personId } = await params;

    const person = await prisma.person.findFirst({
      where: {
        id: personId,
        workspaceId: session.workspace.id,
        archivedAt: null,
      },
      include: {
        department: {
          select: { id: true, name: true, color: true },
        },
        projectMemberships: {
          orderBy: { createdAt: "desc" },
          select: {
            role: true,
            title: true,
            project: {
              select: { id: true, name: true, status: true },
            },
          },
        },
        assignedTasks: {
          orderBy: { updatedAt: "desc" },
          take: 10,
          select: {
            id: true,
            title: true,
            status: true,
            priority: true,
            dueDate: true,
            project: {
              select: { id: true, name: true },
            },
          },
        },
        _count: {
          select: {
            projectMemberships: true,
            assignedTasks: true,
            notes: true,
          },
        },
      },
    });

    if (!person) {
      return NextResponse.json({ error: "Person not found." }, { status: 404 });
    }

    const avatarUrl = person.avatarUrl
      ? await createDownloadUrl(person.avatarUrl)
      : null;

    return NextResponse.json({
      person: {
        ...person,
        avatarUrl,
      },
    });
  } catch (error) {
    console.error("[GET /api/people/[personId]]", error);
    return NextResponse.json(
      { error: "Failed to fetch person." },
      { status: 500 },
    );
  }
}

// PATCH /api/people/[personId]
export async function PATCH(
  request: NextRequest,
  { params }: RouteContext,
) {
  try {
    const session = await getCurrentSession();

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { personId } = await params;
    const existingPerson = await findWorkspacePerson(
      personId,
      session.workspace.id,
    );

    if (!existingPerson) {
      return NextResponse.json({ error: "Person not found." }, { status: 404 });
    }

    const body = await request.json().catch(() => null);

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
    }

   const data: Prisma.PersonUpdateInput = {};

    if ("name" in body) {
      if (typeof body.name !== "string" || !body.name.trim()) {
        return NextResponse.json(
          { error: "Person's name is required." },
          { status: 400 },
        );
      }

      if (body.name.trim().length > 150) {
        return NextResponse.json(
          { error: "Name cannot exceed 150 characters." },
          { status: 400 },
        );
      }

      data.name = body.name.trim();
    }

    if ("alias" in body) {
      if (body.alias !== null && typeof body.alias !== "string") {
        return NextResponse.json({ error: "Alias must be a string." }, { status: 400 });
      }
      data.alias = typeof body.alias === "string" ? body.alias.trim() || null : null;
    }

    if ("jobTitle" in body) {
      if (body.jobTitle !== null && typeof body.jobTitle !== "string") {
        return NextResponse.json({ error: "Job title must be a string." }, { status: 400 });
      }
      data.jobTitle = typeof body.jobTitle === "string" ? body.jobTitle.trim() || null : null;
    }

    if ("email" in body) {
      if (body.email !== null && typeof body.email !== "string") {
        return NextResponse.json({ error: "Email must be a string." }, { status: 400 });
      }

      const email = typeof body.email === "string"
        ? body.email.trim().toLowerCase()
        : "";

      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
      }

      data.email = email || null;
    }

    if ("phone" in body) {
      if (body.phone !== null && typeof body.phone !== "string") {
        return NextResponse.json({ error: "Phone must be a string." }, { status: 400 });
      }
      data.phone = typeof body.phone === "string" ? body.phone.trim() || null : null;
    }

    if ("bio" in body) {
      if (body.bio !== null && typeof body.bio !== "string") {
        return NextResponse.json({ error: "Bio must be a string." }, { status: 400 });
      }
      data.bio = typeof body.bio === "string" ? body.bio.trim() || null : null;
    }

   if ("skills" in body) {
  const skills: unknown = body.skills;

  if (
    !Array.isArray(skills) ||
    !skills.every((skill: unknown) => typeof skill === "string")
  ) {
    return NextResponse.json(
      { error: "Skills must be an array of strings." },
      { status: 400 },
    );
  }

  data.skills = {
    set: [
      ...new Set(
        (skills as string[])
          .map((skill) => skill.trim())
          .filter(Boolean),
      ),
    ],
  };
}

 if ("metadata" in body) {
  if (
    body.metadata !== null &&
    (typeof body.metadata !== "object" || Array.isArray(body.metadata))
  ) {
    return NextResponse.json(
      { error: "Metadata must be a JSON object or empty." },
      { status: 400 },
    );
  }

  data.metadata =
    body.metadata === null
      ? Prisma.JsonNull
      : (body.metadata as Prisma.InputJsonValue);
}

    if ("employmentType" in body) {
      if (
        body.employmentType !== null &&
        !allowedEmploymentTypes.includes(
          body.employmentType as (typeof allowedEmploymentTypes)[number],
        )
      ) {
        return NextResponse.json({ error: "Invalid employment type." }, { status: 400 });
      }
      data.employmentType = body.employmentType;
    }

    if ("department" in body) {
      if (body.department !== null && typeof body.department !== "string") {
        return NextResponse.json({ error: "Department must be a string." }, { status: 400 });
      }

      const departmentName = typeof body.department === "string"
        ? body.department.trim()
        : "";

      data.department = departmentName
        ? {
            connectOrCreate: {
              where: {
                workspaceId_name: {
                  workspaceId: session.workspace.id,
                  name: departmentName,
                },
              },
              create: {
                name: departmentName,
                workspaceId: session.workspace.id,
              },
            },
          }
        : { disconnect: true };
    }

    if (Object.keys(data).length === 0) {
      return NextResponse.json(
        { error: "No valid fields provided to update." },
        { status: 400 },
      );
    }

    const person = await prisma.person.update({
      where: { id: personId },
      data,
      select: {
        id: true,
        name: true,
        alias: true,
        jobTitle: true,
        email: true,
        phone: true,
        bio: true,
        skills: true,
        metadata: true,
        employmentType: true,
        department: {
          select: { id: true, name: true, color: true },
        },
        updatedAt: true,
      },
    });

    return NextResponse.json({
      message: "Person updated successfully.",
      person,
    });
  } catch (error) {
    console.error("[PATCH /api/people/[personId]]", error);
    return NextResponse.json(
      { error: "Failed to update person. Check that the email address is not already in use.",
      },
      { status: 500 },
    );
  }
}
