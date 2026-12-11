
import { createClient } from "@supabase/supabase-js";
import { readFile } from "fs/promises";

function getRequiredEnv(name: string): string {
  const value = process.env[name];

  if (!value) {
    throw new Error(`Missing environment variable: ${name}`);
  }

  return value;
}

const supabaseUrl = getRequiredEnv("SUPABASE_URL");
const supabaseSecretKey = getRequiredEnv("SUPABASE_SECRET_KEY");
const bucketName = getRequiredEnv("SUPABASE_BUCKET");

const supabase = createClient(supabaseUrl, supabaseSecretKey);

// Upload PDF to Supabase Storage
export async function uploadPdf(
  filePath: string,
  fileBuffer: Buffer
): Promise<string> {
  const { error } = await supabase.storage
    .from(bucketName)
    .upload(filePath, fileBuffer, {
      contentType: "application/pdf",
      upsert: false,
    });

  if (error) {
    throw new Error(`Supabase upload failed: ${error.message}`);
  }

  return filePath;
}

// Delete PDF from Supabase Storage
export async function deletePdf(filePath: string): Promise<void> {
  const { error } = await supabase.storage
    .from(bucketName)
    .remove([filePath]);

  if (error) {
    throw new Error(`Supabase delete failed: ${error.message}`);
  }
}

// Download PDF from Supabase Storage
export async function downloadPdf(filePath: string): Promise<Buffer> {
  const { data, error } = await supabase.storage
    .from(bucketName)
    .download(filePath);

  if (error) {
    throw new Error(`Supabase download failed: ${error.message}`);
  }

  return Buffer.from(await data.arrayBuffer());
}

// Read a local PDF file as a Buffer
export async function readLocalPdf(filePath: string): Promise<Buffer> {
  return readFile(filePath);
}
