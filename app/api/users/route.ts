import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import userRegistrationRequestSchema from "@/dto/usrRegistrationRequest";
import bcrypt from "bcryptjs";

export async function POST(request: NextRequest) {
  try {
    // Parse the request body as JSON
    const body = await request.json();

    // Validate the request body using the Zod schema
    const validatedBody =
      await userRegistrationRequestSchema.safeParseAsync(body);

    if (!validatedBody.success) {
      return NextResponse.json(
        {
          message: "Invalid request body",
          errors: validatedBody.error.issues[0].message,
        },
        { status: 400 },
      );
    }

    // Check if the user already exists
    const existingUser = await prisma.user.findFirst({
      where: {
        email: body.email,
      },
    });

    if (existingUser != null) {
      return NextResponse.json(
        { message: "User already exists" },
        { status: 400 },
      );
    }

    // Hash the password before storing it in the database
    const passwordHash = await bcrypt.hash(body.password, 10);

    await prisma.user.create({
      data: {
        firstName: body.firstName,
        lastName: body.lastName,
        email: body.email,
        password: passwordHash, // Store the hashed password in the database
      },
    });

    return NextResponse.json(
      { message: "User created successfully" },
      { status: 201 },
    );
  } catch (error) {
    return NextResponse.json(
      { message: "Error creating user" },
      { status: 500 },
    );
  }
}

export async function GET(request: NextRequest) {
  const users = await prisma.user.findMany();
  return NextResponse.json(users);
}
