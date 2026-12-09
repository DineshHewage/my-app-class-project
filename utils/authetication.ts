import { NextRequest } from "next/server";
import * as jose from "jose";
import { Permission, Role } from "@/app/generated/prisma/enums";
import userJWTInfoSchema, { UserJWTInfo } from "@/dto/userJWTinfo";

//user not found exception. A custom exception class to handle cases where a user is not found in the system. This can be used to provide more specific error handling and messaging in the application.
export class UserNotFoundException extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UserNotFoundException";
  }
}

export class invalidUserInformationException extends Error {
  constructor(message: string) {
    super(message);
    this.name = "invalidUserInformationException";
  }
}

export async function isAuthenticated(request: NextRequest): Promise<boolean> {
  // Read the "auth-token" cookie that the login route set on the response.
  // Returns undefined if the browser did not send it.
  const authToken = request.cookies.get("auth-token");

  // Proceed only if the cookie is present. A missing cookie means the user
  // has not logged in, or the cookie has expired or been removed.
  if (authToken) {
    try {
      // Verify the JWT. jwtVerify performs two checks:
      //   1. Signature: confirms the token was issued by this server and its
      //      payload has not been modified.
      //   2. Expiry: confirms the "exp" claim (48 hours after login) has not passed.
      // If either check fails, it throws an error, which is handled in the catch block.
      await jose.jwtVerify(
        authToken?.value || "",
        new TextEncoder().encode(process.env.JOSE_JWT_SECRET),
      );
      // Verification succeeded: the token is genuine and still valid.
      return true;
    } catch (error) {
      // Verification failed: the token is invalid, tampered with, signed with a
      // different secret, or expired. Treat the user as unauthenticated rather
      // than letting the error surface as a 500 response.
      return false;
    }
  } else {
    // No auth cookie was sent, so the user is not authenticated.
    return false;
  }
}

export async function getUserInformation(
  request: NextRequest,
): Promise<UserJWTInfo> {
  // Step 1: Confirm the user is logged in (valid, unexpired token).
  if (await isAuthenticated(request)) {
    // Step 2: Read the cookie again, because isAuthenticated only returned a boolean.
    const authToken = request.cookies.get("auth-token");

    // Step 3: Verify the JWT again to get its contents (the payload).
    const userInformation = await jose.jwtVerify(
      authToken?.value || "",
      new TextEncoder().encode(process.env.JOSE_JWT_SECRET),
    );

    // Step 4: Check that the payload has the shape the app expects, using zod.
    const user = userJWTInfoSchema.safeParse(userInformation.payload);

    if (!user.success) {
      // The token is genuine, but its contents are missing or wrong.
      throw new invalidUserInformationException("Invalid user information");
    }

    // Step 5: Return the validated, fully typed user data.
    return user.data;
  } else {
    // Not logged in, or the token is invalid or expired.
    throw new UserNotFoundException("User not found or not authenticated.");
  }
}

export async function isHavePermission(
  request: NextRequest,
  permission: Permission,
): Promise<boolean> {
  // From this funnction we validate whether this user has the permision to do this activity.
  const user = await getUserInformation(request); // Throws UserNotFoundException if the user is not logged in.

  // "ALL" grants access to every feature.
  if (user.permission.includes(Permission.ALL)) {
    return true;
  }

  // Otherwise the user needs the specific permission being asked for.
  return user.permission.includes(permission);
}

export async function isAdminUser(request: NextRequest) {
  const user = await getUserInformation(request);

  if (user.role === Role.ADMIN) {
    return true;
  } else {
    return false;
  }
}

export async function isStaffUser(request: NextRequest) {
  const user = await getUserInformation(request);

  if (user.role === Role.STAFF) {
    return true;
  } else {
    return false;
  }
}

export async function isCustomerUser(request: NextRequest) {
  const user = await getUserInformation(request);

  if (user.role === Role.CUSTOMER) {
    return true;
  } else {
    return false;
  }
}
