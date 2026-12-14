import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentSession } from "@/lib/auth";
import { createDownloadUrl } from "@/lib/r2";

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

// GET /api/people
export async function GET() {
  try {
    const session = await getCurrentSession();

    if (!session) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 },
      );
    }

    const people = await prisma.person.findMany({
      where: {
        workspaceId: session.workspace.id,
        archivedAt: null,
      },
      orderBy: {
        createdAt: "desc",
      },
      select: {
        id: true,
        name: true,
        alias: true,
        jobTitle: true,
        email: true,
        phone: true,
        bio: true,
        avatarUrl: true,
        employmentType: true,
        department: {
          select: {
            id: true,
            name: true,
            color: true,
          },
        },
        _count: {
          select: {
            projectMemberships: true,
          },
        },
      },
    });

    const mappedPeople = await Promise.all(
      people.map(async (person) => {
        const avatarUrl = person.avatarUrl
          ? await createDownloadUrl(person.avatarUrl)
          : null;

        return {
          id: person.id,
          name: person.name,
          alias: person.alias,
          role: person.jobTitle,
          department: person.department?.name ?? "Unassigned",
          departmentId: person.department?.id ?? null,
          departmentColor: person.department?.color ?? null,
          email: person.email,
          phone: person.phone,
          bio: person.bio,
          avatarUrl,
          employmentType: person.employmentType,
          projects: person._count.projectMemberships,
        };
      }),
    );

    return NextResponse.json({
      people: mappedPeople,
    });
  } catch (error) {
    console.error("[GET /api/people]", error);

    return NextResponse.json(
      { error: "Failed to fetch people." },
      { status: 500 },
    );
  }
}

// POST /api/people
export async function POST(request: NextRequest) {
  try {
    const session = await getCurrentSession();

    if (!session) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 },
      );
    }

    const body = await request.json().catch(() => null);

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        { error: "Invalid request body." },
        { status: 400 },
      );
    }

    const name =
      typeof body.name === "string" ? body.name.trim() : "";

    const jobTitle =
      typeof body.jobTitle === "string"
        ? body.jobTitle.trim()
        : "";

    const departmentName =
      typeof body.department === "string"
        ? body.department.trim()
        : "";

    const email =
      typeof body.email === "string"
        ? body.email.trim().toLowerCase()
        : "";

    const phone =
      typeof body.phone === "string"
        ? body.phone.trim()
        : "";

    const bio =
      typeof body.bio === "string"
        ? body.bio.trim()
        : "";

    const employmentType =
      body.employmentType || null;

    if (!name) {
      return NextResponse.json(
        { error: "Person's name is required." },
        { status: 400 },
      );
    }

    if (name.length > 150) {
      return NextResponse.json(
        { error: "Name cannot exceed 150 characters." },
        { status: 400 },
      );
    }

    if (
      email &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      return NextResponse.json(
        { error: "Enter a valid email address." },
        { status: 400 },
      );
    }

    if (
      employmentType !== null &&
      !allowedEmploymentTypes.includes(
        employmentType as (typeof allowedEmploymentTypes)[number],
      )
    ) {
      return NextResponse.json(
        { error: "Invalid employment type." },
        { status: 400 },
      );
    }

    const person = await prisma.person.create({
      data: {
        name,
        jobTitle: jobTitle || null,
        email: email || null,
        phone: phone || null,
        bio: bio || null,
        employmentType,
        workspace: {
          connect: {
            id: session.workspace.id,
          },
        },
        ...(departmentName
          ? {
              department: {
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
              },
            }
          : {}),
      },
      select: {
        id: true,
        name: true,
        jobTitle: true,
        email: true,
        phone: true,
        bio: true,
        employmentType: true,
        department: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    return NextResponse.json(
      {
        message: "Person created successfully.",
        person: {
          ...person,
          avatarUrl: null,
        },
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("[POST /api/people]", error);

    return NextResponse.json(
      { error: "Failed to create person." },
      { status: 500 },
    );
  }
}