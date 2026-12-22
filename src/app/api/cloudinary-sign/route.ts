import crypto from "crypto";
import { NextResponse } from "next/server";
import { isValidFirebaseIdToken } from "@/lib/server-auth";

const FOLDER = "recipes";

export async function POST(request: Request) {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    return NextResponse.json(
      { error: "Cloudinary n'est pas configuré côté serveur." },
      { status: 500 }
    );
  }

  let body: { idToken?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
  }

  const { idToken } = body;
  if (typeof idToken !== "string" || !idToken || !(await isValidFirebaseIdToken(idToken))) {
    return NextResponse.json({ error: "Non authentifié." }, { status: 401 });
  }

  // Signature Cloudinary : hash SHA-1 des paramètres triés (hors file/api_key/
  // cloud_name/resource_type, exclus par Cloudinary) suivis de la clé secrète.
  // La clé secrète ne quitte jamais le serveur ; seule la signature est
  // renvoyée au client, qui l'utilise pour uploader directement vers
  // Cloudinary sans jamais connaître le secret.
  const timestamp = Math.round(Date.now() / 1000);
  const paramsToSign = `folder=${FOLDER}&timestamp=${timestamp}`;
  const signature = crypto
    .createHash("sha1")
    .update(paramsToSign + apiSecret)
    .digest("hex");

  return NextResponse.json({ cloudName, apiKey, timestamp, signature, folder: FOLDER });
}
