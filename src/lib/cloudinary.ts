import { auth } from "./firebase";

const MAX_FILE_SIZE = 10 * 1024 * 1024;

interface CloudinarySignature {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  signature: string;
  folder: string;
}

async function getSignature(): Promise<CloudinarySignature> {
  if (!auth.currentUser) {
    throw new Error("Vous devez être connecté.");
  }

  const idToken = await auth.currentUser.getIdToken();
  const res = await fetch("/api/cloudinary-sign", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idToken }),
  });

  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new Error(
      (body as { error?: string } | null)?.error ?? "Impossible de préparer l'envoi de la photo."
    );
  }

  return (await res.json()) as CloudinarySignature;
}

/** Envoie une photo de recette à Cloudinary (upload signé) et renvoie son URL publique. */
export async function uploadRecipePhoto(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error(`"${file.name}" n'est pas une image.`);
  }
  if (file.size > MAX_FILE_SIZE) {
    throw new Error(`"${file.name}" dépasse la taille maximale de 10 Mo.`);
  }

  const { cloudName, apiKey, timestamp, signature, folder } = await getSignature();

  const formData = new FormData();
  formData.append("file", file);
  formData.append("api_key", apiKey);
  formData.append("timestamp", String(timestamp));
  formData.append("signature", signature);
  formData.append("folder", folder);

  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
    method: "POST",
    body: formData,
  });

  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new Error(
      (body as { error?: { message?: string } } | null)?.error?.message ??
        "Échec de l'envoi de la photo."
    );
  }

  const data = (await res.json()) as { secure_url: string };
  return data.secure_url;
}
