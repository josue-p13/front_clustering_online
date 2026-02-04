// app/api/upload/route.ts
import { NextRequest, NextResponse } from "next/server";
import { S3Client } from "@aws-sdk/client-s3";
import { Upload } from "@aws-sdk/lib-storage";

export const runtime = 'nodejs';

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
    const formData = await request.formData();
    const file = formData.get("file") as File;
    const folderPath = formData.get("folderPath") as string;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    // Convertir File a Buffer
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Construir la key
    const key = folderPath
      ? `${folderPath}/${file.name}`
      : `images/${Date.now()}-${file.name}`;

    console.log("📤 Uploading to S3:", { key, size: buffer.length });

    // Subir a S3
    const upload = new Upload({
      client: s3Client,
      params: {
        Bucket: BUCKET,
        Key: key,
        Body: buffer,
        ContentType: file.type,
      },
    });

    await upload.done();

    const url = `https://nyc3.digitaloceanspaces.com/${BUCKET}/${key}`;

    console.log("✅ Upload successful:", url);

    return NextResponse.json({
      success: true,
      url,
      key,
    });
  } catch (error: any) {
    console.error("❌ Upload error:", error);
    return NextResponse.json(
      { error: error.message || "Upload failed" },
      { status: 500 },
    );
  }
}
