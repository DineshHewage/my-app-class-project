import { NextRequest, NextResponse } from "next/server";
import userAthennticationRequestShema from "@/dto/userAuthenticaionRequest";
import prisma from "@/lib/prisma";
import { compare } from "bcryptjs";
import * as jose from "jose";
import { permission } from "process";
import { UserJWTInfo } from "@/dto/userJWTinfo";

export async function POST(request: NextRequest) {
  try {
    // Parse the request body as JSON
    const body = await request.json();

    // Validate the request body using the Zod schema
    const parsedBody = userAthennticationRequestShema.safeParse(body);

    // If the validation fails, return a 400 response with the error message
    if (!parsedBody.success) {
      return NextResponse.json(
        { message: parsedBody.error.issues[0].message },
        { status: 400 },
      );
    }

    // Check if the user exists in the database
    const existingUser = await prisma.user.findFirst({
      where: {
        email: body.email,
      },
    });

    // If the user does not exist, return a 404 response with an error message
    if (existingUser == null) {
      return NextResponse.json({ message: "User not found" }, { status: 404 });
    }

    // If the user exists but is not active, return a 403 response with an error message
    if (existingUser.status !== "ACTIVE") {
      return NextResponse.json(
        { message: "User account is not active in the system" },
        { status: 403 },
      );
    }

    // Compare the provided password with the hashed password stored in the database
    const isPasswordValid = await compare(body.password, existingUser.password);

    // If the password is invalid, return a 401 response with an error message
    if (!isPasswordValid) {
      return NextResponse.json(
        { message: "Invalid email or password" },
        { status: 401 },
      );
    }

    // If the user exists and the password is valid, create the user info object to be included in the JWT token
    const userInfo: UserJWTInfo = {
      id: existingUser.id,
      email: existingUser.email,
      firstName: existingUser.firstName,
      lastName: existingUser.lastName,
      role: existingUser.role,
      image: existingUser.image,
      permission: existingUser.permission,
    };

    // Create a signature for the JWT token using the JOSE library and the secret key from the environment variables
    const signature = process.env.JOSE_JWT_SECRET;

    // Create the encoded signature
    const signatureEncorded = new TextEncoder().encode(signature);

    // Create the JWT token with the user info, protected header, and expiration time of 48 hours
    const token = await new jose.SignJWT(userInfo)
      .setProtectedHeader({
        alg: "HS256",
      })
      .setExpirationTime("48h")
      .sign(signatureEncorded);

    // we can read this token using token.io

    // At this stage we can return the token to the client. But to make it more secure, we can set the token in a cookie with the HttpOnly flag, which prevents client-side JavaScript from accessing the cookie. This helps mitigate the risk of cross-site scripting (XSS) attacks.
    const response = NextResponse.json(
      { message: "User authenticated successfully", user: userInfo },
      { status: 200 },
    );

    response.cookies.set({
      name: "auth-token", //any name you want to give to the cookie
      value: token, // the JWT token we created above
      httpOnly: true,
      secure: false, // set to true in production
      sameSite: "lax", // or "strict" depending on your needs
      maxAge: 60 * 60 * 24 * 2, // 2 days in seconds
    });

    return response;
  } catch (error) {
    console.error("Auth error:", error);
    return NextResponse.json(
      { message: "Error authenticating user" },
      { status: 500 },
    );
  }
}
