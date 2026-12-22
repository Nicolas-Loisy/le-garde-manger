/**
 * Vérifie côté serveur qu'un jeton Firebase Auth fourni par le client est
 * valide, via l'API publique Identity Toolkit (même clé Web que côté
 * client — aucun compte de service requis). Utilisé par les routes API qui
 * ne doivent être appelables que par un utilisateur connecté.
 */
export async function isValidFirebaseIdToken(idToken: string): Promise<boolean> {
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  if (!apiKey) return false;

  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken }),
    }
  );
  return res.ok;
}
