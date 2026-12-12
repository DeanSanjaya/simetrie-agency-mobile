import { Linking } from "react-native";

export interface SafeUrlOptions {
  allowMailto?: boolean;
  allowTel?: boolean;
}

/**
 * Validates that an external URL uses a safe scheme (http/https by default)
 * before handing it off to Linking.openURL. Prevents javascript:, file:, or
 * unexpected deep-link injection from untrusted backend/user-provided URLs.
 */
export function isSafeExternalUrl(
  rawUrl?: string | null,
  options: SafeUrlOptions = {},
): boolean {
  if (!rawUrl || typeof rawUrl !== "string") return false;
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;

  try {
    const parsed = new URL(trimmed);
    const protocol = parsed.protocol.toLowerCase();
    if (protocol === "https:" || protocol === "http:") return true;
    if (options.allowMailto && protocol === "mailto:") return true;
    if (options.allowTel && protocol === "tel:") return true;
    return false;
  } catch {
    return false;
  }
}

export async function openSafeUrl(
  rawUrl?: string | null,
  options: SafeUrlOptions = {},
): Promise<boolean> {
  if (!isSafeExternalUrl(rawUrl, options)) {
    return false;
  }
  const trimmed = rawUrl!.trim();
  const canOpen = await Linking.canOpenURL(trimmed);
  if (!canOpen) return false;
  await Linking.openURL(trimmed);
  return true;
}
