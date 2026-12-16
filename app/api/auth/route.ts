import { NextRequest, NextResponse } from "next/server";
import userAuthenticationRequestSchema from "@/dto/userAuthenticaionRequest";
import prisma from "@/lib/prisma";
import { compare } from "bcryptjs";
import * as jose from "jose";
import { UserJWTInfo } from "@/dto/userJWTinfo";
import { error } from "console";

export async function POST(request: NextRequest) {
  try {
    // Read JSON data and parses it into a JavaScript object.
    //request.json() converts incoming JSON data into a JavaScript object that your backend can work with.
    const body = await request.json();

    // Validate the incoming login data using Zod
    // .safeParse(body) is a zod method and It takes the incoming body and checks whether it follows the rules defined in your schema. Also it returns an object containing either success: true or success: false.
    const parsedBody = userAuthenticationRequestSchema.safeParse(body);

    if (!parsedBody.success) {
      return NextResponse.json(
        { message: parsedBody.error.issues[0].message },
        { status: 400 },
      );
    }

    // Check if the user exists in the database
    // .findFirst() is prisma query model and it searches for the first record that matches to the condition you provide.
    //	findUnique() Finds a record using a unique field
    //Ask Prisma to search the PostgreSQL User table for a user whose email matches the validated email address. Wait until the database responds and store the matching user record in the existingUser variable. If no matching user exists, store null.
    const existingUser = await prisma.user.findUnique({
      where: {
        email: parsedBody.data.email,
      },
    });

    if (existingUser == null) {
      return NextResponse.json({ message: "User not found" }, { status: 404 });
    }

    // Check the status of searched user.
    if (existingUser.status !== "ACTIVE") {
      return NextResponse.json(
        { message: "User account is not active in the system" },
        { status: 403 },
      );
    }

    // Compare the provided password with the hashed password stored in the database and return true or false.
    // Here bcryptjs compare the user given plain-text password against the hashed password in the DB.
    const isPasswordValid = await compare(
      parsedBody.data.password,
      existingUser.password,
    );

    if (!isPasswordValid) {
      return NextResponse.json(
        { message: "Invalid email or password" },
        { status: 401 },
      );
    }

    // If all validations are passed, create the user info object to be included in the JWT token
    const userInfo: UserJWTInfo = {
      id: existingUser.id,
      email: existingUser.email,
      firstName: existingUser.firstName,
      lastName: existingUser.lastName,
      role: existingUser.role,
      image: existingUser.image,
      permission: existingUser.permission,
    };

    // In Node.js process.env will provide access to evironment variables. In .env file we store scret data.
    // Here signature give the original String which was saved in .env like hello123
    const signature = process.env.JOSE_JWT_SECRET;

    // Ensures the secret exists before attempting to sign the JWT.
    if (!signature) {
      throw new Error("JOSE_JWT_SECRET is not configured");
    }

    // Create the encoded signature
    // 104, 101, 108, 108, 111, 49, 50, 51
    // TextEncoder() converts text into bytes
    const signatureEncorded = new TextEncoder().encode(signature);

    // Create the JWT token with the user info,  expiration time of 48 hours
    // SignJWT is a class provided by the jose library. Then information in the userInfor will become payload of the JWT.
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

    // why we add cookies to response - send the JWT token to the browser and store it as a cookie, so the browser can send it back automatically with future requests.
    response.cookies.set({
      name: "auth-token", //any name you want to give to the cookie
      value: token, // the JWT token we created above
      httpOnly: true,
      secure: false, // set to true in production
      sameSite: "lax", // or "strict" depending on your needs
      maxAge: 60 * 60 * 24 * 2, // 2 days in seconds
    });

    return response;
    /*
    User Authentication Process – app/api/auth/route.ts

Parse JSON: Read the incoming login request and convert its JSON body into a JavaScript object.

Validate request data: Use Zod to validate the email and password.

Find the user: Search the PostgreSQL User table using the validated email address.

Check user existence: Return HTTP 404 if the user does not exist.

Check account status: Confirm that the user's account is ACTIVE. Otherwise, return HTTP 403.

Verify password: Use bcryptjs compare() to compare the submitted password with the stored password hash.

Prepare user information: Create a userInfo object containing the selected user properties.

Retrieve JWT secret: Get the secret key from the .env environment variable.

Encode the secret: Convert the secret string into a Uint8Array using TextEncoder.

Generate JWT: Use JOSE to create and sign a JWT with the HS256 algorithm and a 48-hour expiration.

Prepare HTTP response: Create a JSON response containing the success message, user information, and HTTP 200 status.

Set authentication cookie: Attach the JWT to the response as an HttpOnly cookie.

Return response: Send the completed HTTP response to the browser.
*/
  } catch (error) {
    console.error("Auth error:", error);
    return NextResponse.json(
      { message: "Error authenticating user" },
      { status: 500 },
    );
  }
}
