export const CONTENT_PREVIEW_APP_METADATA_KEY = 'klassmate_content_preview';

export function isDeveloperContentPreviewEnabled(
  appMetadata: Record<string, unknown> | null | undefined,
): boolean {
  return appMetadata?.[CONTENT_PREVIEW_APP_METADATA_KEY] === true;
}
