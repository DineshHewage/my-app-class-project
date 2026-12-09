import { NextRequest, NextResponse } from "next/server";
import {
  getUserInformation,
  invalidUserInformationException,
  isHavePermission,
  UserNotFoundException,
} from "@/utils/authetication";
import { Permission } from "@/app/generated/prisma/enums";

// To view products
export async function GET(req: NextRequest) {
  try {
    const user = await getUserInformation(req);
    return NextResponse.json(
      { message: "Products list", user },
      { status: 200 },
    );
  } catch (error) {
    if (error instanceof UserNotFoundException) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 },
    );
  }
}

// To create products
export async function POST(req: NextRequest) {
  // As this request is to create a product, befor allowing to create product, we need to identify which user is this.
  // Then only if the user has ALL or CREATE_PRODUCT permission, that specific user is allowed to create products. If not return 403 forbidden response.

  try {
    const isAllowed = await isHavePermission(req, Permission.CREATE_PRODUCT);
    if (!isAllowed) {
      return NextResponse.json(
        {
          message: "You are not allowed to perform this action",
        },
        {
          status: 403,
        },
      );
    }

    return NextResponse.json(
      {
        message: "You're allowed to perform this action",
      },
      {
        status: 200,
      },
    );
  } catch (error) {
    if (error instanceof UserNotFoundException) {
      return NextResponse.json(
        {
          message: "User not found",
        },
        {
          status: 400,
        },
      );
    }

    if (error instanceof invalidUserInformationException) {
      return NextResponse.json(
        {
          message: "User not found",
        },
        {
          status: 400,
        },
      );
    }

    return NextResponse.json(
      {
        message: "Internal server error",
      },
      {
        status: 500,
      },
    );
  }
}
