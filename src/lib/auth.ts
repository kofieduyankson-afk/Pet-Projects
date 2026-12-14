
// import "server-only";

// import { SignJWT, jwtVerify } from "jose";
// import { cookies } from "next/headers";
// import { prisma } from "@/lib/prisma";

// const COOKIE_NAME = "crumpet_session";
// const SESSION_DURATION = 60 * 60 * 24 * 7;

// function getSecret() {
//   const secret = process.env.AUTH_SECRET;

//   if (!secret || secret.length < 32) {
//     throw new Error("AUTH_SECRET must be configured with a strong secret.");
//   }

//   return new TextEncoder().encode(secret);
// }

// export async function createSession(
//   userId: string,
//   workspaceId: string,
// ) {
//   const token = await new SignJWT({ workspaceId })
//     .setProtectedHeader({ alg: "HS256" })
//     .setSubject(userId)
//     .setIssuedAt()
//     .setExpirationTime(`${SESSION_DURATION}s`)
//     .sign(getSecret());

//   const cookieStore = await cookies();

//   cookieStore.set(COOKIE_NAME, token, {
//     httpOnly: true,
//     secure: process.env.NODE_ENV === "production",
//     sameSite: "lax",
//     path: "/",
//     maxAge: SESSION_DURATION,
//   });
// }

// export async function destroySession() {
//   const cookieStore = await cookies();
//   cookieStore.delete(COOKIE_NAME);
// }

// export async function getCurrentSession() {
//   const cookieStore = await cookies();
//   const token = cookieStore.get(COOKIE_NAME)?.value;

//   if (!token) {
//     console.warn("[AUTH_SESSION] Session cookie is missing.");
//     return null;
//   }

//   let userId: string;
//   let workspaceId: string;

//   try {
//     const { payload } = await jwtVerify(token, getSecret(), {
//       algorithms: ["HS256"],
//     });

//     if (
//       typeof payload.sub !== "string" ||
//       typeof payload.workspaceId !== "string"
//     ) {
//       console.warn("[AUTH_SESSION] JWT payload is missing required fields.");
//       return null;
//     }

//     userId = payload.sub;
//     workspaceId = payload.workspaceId;
//   } catch (error) {
//     console.error("[AUTH_SESSION] JWT verification failed:", error);
//     return null;
//   }

//   try {
//     const membership = await prisma.workspaceMember.findUnique({
//       where: {
//         workspaceId_userId: {
//           workspaceId,
//           userId,
//         },
//       },
//       select: {
//         role: true,
//         workspace: {
//           select: {
//             id: true,
//             name: true,
//             slug: true,
//           },
//         },
//         user: {
//           select: {
//             id: true,
//             name: true,
//             email: true,
//           },
//         },
//       },
//     });

//     if (!membership) {
//       console.warn(
//         "[AUTH_SESSION] Workspace membership not found.",
//         { userId, workspaceId },
//       );
//       return null;
//     }

//     return {
//       user: membership.user,
//       workspace: membership.workspace,
//       role: membership.role,
//     };
//   } catch (error) {
//     console.error("[AUTH_SESSION] Membership lookup failed:", error);
//     return null;
//   }
// }

import "server-only";

import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";

const COOKIE_NAME = "crumpet_session";
const SESSION_DURATION = 60 * 60 * 24 * 7;

const DEV_USER_EMAIL = "developer@crumpet.local";
const DEV_WORKSPACE_SLUG = "crumpet-development";

function getSecret() {
  const secret = process.env.AUTH_SECRET;

  if (!secret || secret.length < 32) {
    throw new Error("AUTH_SECRET must be configured with a strong secret.");
  }

  return new TextEncoder().encode(secret);
}

/**
 * Creates or retrieves a local development user and workspace.
 *
 * This must never run outside development mode with explicit opt-in.
 */
async function getDevelopmentSession() {
  if (
    process.env.NODE_ENV !== "development" ||
    process.env.CRUMPET_DEV_AUTH !== "true"
  ) {
    return null;
  }

  const user = await prisma.user.upsert({
    where: {
      email: DEV_USER_EMAIL,
    },
    update: {},
    create: {
      email: DEV_USER_EMAIL,
      name: "Crumpet Developer",
    },
  });

  const workspace = await prisma.workspace.upsert({
    where: {
      slug: DEV_WORKSPACE_SLUG,
    },
    update: {},
    create: {
      name: "Crumpet Development",
      slug: DEV_WORKSPACE_SLUG,
    },
  });

  const membership = await prisma.workspaceMember.upsert({
    where: {
      workspaceId_userId: {
        workspaceId: workspace.id,
        userId: user.id,
      },
    },
    update: {
      role: "OWNER",
    },
    create: {
      workspaceId: workspace.id,
      userId: user.id,
      role: "OWNER",
    },
  });

  console.info("[AUTH_SESSION] Using development workspace.", {
    userId: user.id,
    workspaceId: workspace.id,
  });

  return {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      theme: user.theme,
    },
    workspace: {
      id: workspace.id,
      name: workspace.name,
      slug: workspace.slug,
    },
    role: membership.role,
  };
}

export async function createSession(
  userId: string,
  workspaceId: string,
) {
  const token = await new SignJWT({ workspaceId })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DURATION}s`)
    .sign(getSecret());

  const cookieStore = await cookies();

  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DURATION,
  });
}

export async function destroySession() {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}

export async function getCurrentSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  
 if (!token) {
  console.warn("[AUTH_SESSION] Session cookie is missing.");

  // if (
  //   process.env.NODE_ENV === "development" &&
  //   process.env.CRUMPET_DEV_AUTH === "true"
  // ) {
  //   return await getDevelopmentSession();
  // }

  return null;
}
  // No login page yet: use the development workspace locally.
  // if (!token) {
  //   console.warn("[AUTH_SESSION] Session cookie is missing.");
    
///REMOVE WHEN LOGIN PAGE IS IMPLEMENTED
    // return await getDevelopmentSession();
 

  let userId: string;
  let workspaceId: string;

  try {
    const { payload } = await jwtVerify(token, getSecret(), {
      algorithms: ["HS256"],
    });

    if (
      typeof payload.sub !== "string" ||
      typeof payload.workspaceId !== "string"
    ) {
      console.warn("[AUTH_SESSION] JWT payload is missing required fields.");
      return null;
    }

    userId = payload.sub;
    workspaceId = payload.workspaceId;
  } catch (error) {
    console.error("[AUTH_SESSION] JWT verification failed:", error);
    return null;
  }

  try {
    const membership = await prisma.workspaceMember.findUnique({
      where: {
        workspaceId_userId: {
          workspaceId,
          userId,
        },
      },
      select: {
        role: true,
        workspace: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            theme: true,
          },
        },
      },
    });

    if (!membership) {
      console.warn(
        "[AUTH_SESSION] Workspace membership not found.",
        { userId, workspaceId },
      );

      return null;
    }

    return {
      user: membership.user,
      workspace: membership.workspace,
      role: membership.role,
    };
  } catch (error) {
    console.error("[AUTH_SESSION] Membership lookup failed:", error);
    return null;
  }
}
