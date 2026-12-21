import { randomUUID } from "crypto";
import prisma from "./prisma";
import { MediaType, StorageService } from "@/app/generated/prisma/enums";
import { createClient } from "@supabase/supabase-js";

// process.env allows Node.js to access environment variables.
const superbaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const superbaseSecretKey = process.env.SUPABASE_SECRET_KEY;

// Validate both url and secretKey are given.
if (!superbaseUrl || !superbaseSecretKey) {
  throw new Error("Supabase environment variables are missing");
}

// createClient() creates a Supabase client.
// Creating a communication channel between the Next.js backend and Supabase.
// createClient() prepares the communication mechanism between your Next.js backend and Supabase. The actual communication takes place when you call a Supabase operation.
export const supabase = createClient(superbaseUrl, superbaseSecretKey, {
  auth: {
    autoRefreshToken: false, // false tells it not to manage automatic access-token refreshing.
    /**
     * When a user logs in to an application, Supabase provides an access token. This token proves that the user is authenticated when they make requests.
     * Access tokens have an expiry time. When an access token expires, Supabase can automatically use a refresh token to obtain a new access token.
     */
    persistSession: false, // false tells it not to save a user session.
    /**
     * The word persist means to keep or save something for future use. 
     * Supabase can store authentication session information, such as access and refresh tokens, so that a user's session can continue after a page reload or when they return to the application.
        - persistSession: true – Supabase attempts to save the session using available storage.
        - persistSession: false – Supabase does not persist the session.
     * Why use false in your project?
     * Your server-side Supabase client doesn't need to remember a user's login session. It uses the Supabase secret key to perform its Storage operation.
     */
  },
});

// Identify the type of the file that user trying to upload.
// userID? - UserID can be null, without being logged into the system, a user should be able to upload a file. Like uploading a payment slip.
// This function will be called from route.ts files. As the application allows three file type those are Imagers, Videos and Documents, If user tryes to upload different type, app will reject it.
export async function createMedia(file: File, userID?: string) {
  // Selecting the storage provider
  const preferedStorageService = process.env
    .PREFEERD_STORAGE_SERVICE as StorageService;

  try {
    let mediaType: MediaType;
    /**
     * The type property gives you the file's MIME type (a standard way of identifying the file format).
     * file.type(photo.jpg)	- image/jpeg
     * file.type(photo.png)	- image/png
     * file.type(photo.webp)	- image/webp
     * file.type(video.mp4)	- video/mp4
     * file.type(document.pdf)	- application/pdf
     * startsWith is a built-in JS String method and it checks whether a Strig start with the supplied text
     */

    if (file.type.startsWith("image/")) {
      mediaType = MediaType.IMAGE;
    } else if (file.type.startsWith("video/")) {
      mediaType = MediaType.VIDEO;
    } else if (file.type === "application/pdf") {
      mediaType = MediaType.DOCUMENT;
    } else {
      throw new FileUploadError("Unsupported file type");
    }

    // Generate a unique filename for every uploaded file.
    const randomId = randomUUID();
    const fileExtension = file.name.split(".").pop();
    /**
     * file.name take the name of the uploaded file. ex-"profile.jpg"
     * split() is a in-build JS string method and it splits a String to an array using supplied seperator. ex - ["profile", "jpg"]
    const fileExtension = file.name.split(".").pop();
     * pop() is JS array method and it rmove & return the last element from the array. so fileExtension - jpg.  
     */

    // Generate final filename by combining randomId and extenntion.
    const fileName = `${randomId}.${fileExtension}`;

    // Create database record
    const media = await prisma.media.create({
      data: {
        type: mediaType,
        name: fileName,
        storageService: preferedStorageService,
        ...(userID
          ? {
              createdByUser: {
                connect: { id: userID },
              },
            }
          : {}),
      },
    });

    // Upload to Supabase
    if (preferedStorageService === StorageService.SUPERBASE) {
      try {
        const { error } = await supabase.storage
          .from("media")
          .upload(fileName, file, {
            contentType: file.type,
            upsert: false,
          });

        if (error) {
          throw error;
        }
      } catch (error) {
        // Remove the database record if uploading fails
        await prisma.media
          .delete({
            where: { id: media.id },
          })
          .catch((cleanupError) => {
            console.error("Database cleanup error:", cleanupError);
          });

        const message =
          error instanceof Error ? error.message : "Unknown Supabase error";

        throw new FileUploadError(`Supabase upload failed: ${message}`);
      }
    } else if (preferedStorageService === StorageService.AWS_S3) {
      throw new FileUploadError(
        "AWS S3 storage service is not implemented yet",
      );
    } else {
      throw new FileUploadError("Invalid storage service configuration");
    }

    return media;
  } catch (error) {
    console.log(error);
    throw error;
  }
}

//JavaScript already has a built-in Error class.
export class FileUploadError extends Error {
  constructor(message: string) {
    super(message);
    this.name = " ";
  }
}
