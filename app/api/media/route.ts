import { createMedia, FileUploadError, supabase } from "@/lib/media";
import prisma from "@/lib/prisma";
import { getUserInformation, isAuthenticated } from "@/utils/authetication";
import { NextRequest, NextResponse } from "next/server";

// Create a database record when file upload and upload that file to the superbase.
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

// When someone send a request with Id of media, this will returnn the exact image file to them.
export async function GET(req: NextRequest) {
  /**
   * Step 1 – Client sends a request
   * Step 2 – Next.js finds the database record
   * Step 3 – Next.js asks Supabase for a signed URL
   * Step 4 – Supabase generates the URL
   * Step 5 – Next.js redirects the client
   */
  try {
    // Read the request and get the ID
    const id = req.nextUrl.searchParams.get("id") || "";

    // Check this id avilable in the DB
    const media = await prisma.media.findUnique({
      where: {
        id: id,
      },
    });

    // If the media record was not found in the database.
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

    // If the media file is saved on AWS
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

      /**
       * The main purpose of this code is to ask Supabase to generate a temporary URL that allows someone to access a particular file stored in your Supabase Storage bucket.
       * supabase - client
       * supabase.storage - Access to Supabase Storage functionality.
       * Supabase returns an object containing two properties.(data – Information about the generated signed URL | error – Information about an error, if the operation fails). So if data is return I have the permission to acess to data.signedUrl.
       */
      const { data, error } = await supabase.storage
        .from("media") //In your project, the bucket name is media
        .createSignedUrl(media.name, 3600); //media.name is database record name and 3600 time the linnk is live. Simply it tells that Find the file named 550e8400.jpg inside the media bucket.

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

      return NextResponse.redirect(data.signedUrl); //This redirects the client to the signed URL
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
