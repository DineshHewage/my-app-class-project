import { createMedia, FileUploadError, supabase } from "@/lib/media";
import prisma from "@/lib/prisma";
import { getUserInformation, isAuthenticated } from "@/utils/authetication";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  /*
  This POST request does 2 things. 
  01. Create a record in the database.
  02. Upload files to superbase
  */
  try {
    // Your API receives an HTTP request containing form data.
    // The formData() method extracts the submitted form data.
    const formData = await req.formData();

    // The get() method retrieves the value associated with the mediaFile field.
    const file = formData.get("mediaFile");

    // The formData.get() method can return different types of values. File | string | null
    // Verify the value is a File object
    if (!(file instanceof File)) {
      throw new FileUploadError("Invalid media file");
    }
    //After this validation, TypeScript knows that mediaFile is a File object.

    // Authentication.
    let userId;
    // isAuthenticated(req) - This checks whether the incoming request belongs to an authenticated user.
    // getUserInformation(req) - This retrieves information about the authenticated user.
    if (await isAuthenticated(req)) {
      const userInformation = await getUserInformation(req);
      // Extract the user's database ID
      userId = userInformation.id;
    }

    // Create media record
    const media = await createMedia(file, userId);

    return NextResponse.json(
      {
        message: "Media uploaded successfully",
        media: media,
      },
      {
        status: 200,
      },
    );
  } catch (error) {
    if (error instanceof FileUploadError) {
      return NextResponse.json(
        {
          message: error.message,
        },
        {
          status: 400,
        },
      );
    }

    // Server side error.
    console.error("Media upload failed:", error);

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

export async function GET(req: NextRequest) {
  // once it has the Id, it will send
  try {
    const id = req.nextUrl.searchParams.get("id") || "";

    const media = await prisma.media.findUnique({
      where: {
        id: id,
      },
    });

    if (!media) {
      return NextResponse.json(
        {
          message: "Media not found",
        },
        {
          status: 404,
        },
      );
    }

    if (media.storageService === "AWS_S3") {
      return NextResponse.json(
        {
          message: "Please contact developer to get the media url",
          media: media,
        },
        {
          status: 500,
        },
      );
    } else if (media.storageService === "SUPERBASE") {
      console.log("Media name : ", media.name);

      const { data, error } = await supabase.storage
        .from("media")
        .createSignedUrl(media.name, 3600);

      // return NextResponse.json(
      //     {
      //         link : data.signedUrl,
      //     }
      // )

      if (error) {
        return NextResponse.json(
          {
            message: "Error creating signed URL",
          },
          {
            status: 500,
          },
        );
      }

      return NextResponse.redirect(data.signedUrl);
    }
  } catch (error) {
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
