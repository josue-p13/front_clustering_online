// app/api/delete/route.ts
import { NextRequest, NextResponse } from "next/server";
import { S3Client, DeleteObjectCommand } from "@aws-sdk/client-s3";

const s3Client = new S3Client({
  endpoint: "https://nyc3.digitaloceanspaces.com",
  region: "NYC3",
  credentials: {
    accessKeyId: process.env.DO_SPACES_KEY || "DO8012KLZA9PEWTVRQA3",
    secretAccessKey:
      process.env.DO_SPACES_SECRET ||
      "8+xFL9e4KlZeI3gsVjarz8jnT62FxSyMfE8EbkgSY5w",
  },
});

const BUCKET = "imagenes-proyecto";

export async function POST(request: NextRequest) {
  try {
    const { urls } = await request.json();

    if (!urls || !Array.isArray(urls) || urls.length === 0) {
      return NextResponse.json({ error: "No URLs provided" }, { status: 400 });
    }

    console.log("🗑️ Deleting files from S3:", { count: urls.length });

    const deletePromises = urls.map(async (url: string) => {
      try {
        // Extraer la key de la URL
        const urlObj = new URL(url);
        const pathname = decodeURIComponent(urlObj.pathname);
        const key = pathname.substring(1); // Remover el '/' inicial
        const cleanKey = key.replace("imagenes-proyecto/", "");

        console.log("🗑️ Deleting:", cleanKey);

        const command = new DeleteObjectCommand({
          Bucket: BUCKET,
          Key: cleanKey,
        });

        await s3Client.send(command);
        return { success: true, key: cleanKey };
      } catch (error: any) {
        console.error("❌ Error deleting file:", error);
        return { success: false, error: error.message };
      }
    });

    const results = await Promise.all(deletePromises);
    const successCount = results.filter((r) => r.success).length;
    const failCount = results.filter((r) => !r.success).length;

    console.log(`✅ Deleted: ${successCount}, Failed: ${failCount}`);

    return NextResponse.json({
      success: true,
      deleted: successCount,
      failed: failCount,
      results,
    });
  } catch (error: any) {
    console.error("❌ Delete error:", error);
    return NextResponse.json(
      { error: error.message || "Delete failed" },
      { status: 500 },
    );
  }
}
