const CLOUDINARY_TRANSFORM_TOKEN_RE =
  /^(?:f|q|w|h|c|g|ar|dpr|e|fl|t|b|bo|co|l|u|o|r|a|x|y|z|if|pg|cs|dn|dl|so|eo|sp|vc|vs|ac|af|br|du|ki)_[^/,]+$/;

const FILE_EXTENSION_RE = /\.(?:jpe?g|png|webp|avif|gif|svg|bmp|tiff?)$/i;

function isCloudinaryTransformSegment(segment: string): boolean {
  if (!segment || /^v\d+$/.test(segment) || FILE_EXTENSION_RE.test(segment)) {
    return false;
  }
  const tokens = segment.split(',');
  return (
    tokens.length > 0 &&
    tokens.every((token) => CLOUDINARY_TRANSFORM_TOKEN_RE.test(token))
  );
}

/**
 * Automatically optimizes Cloudinary image URLs at render time by injecting
 * `f_auto,q_auto,w_<width>,c_limit` right after `/upload/` if transformation
 * parameters are not already present.
 * Raw un-transformed URLs remain untouched in the database.
 */
export function optimizeCloudinaryImageUrl(
  url: string | null | undefined,
  width: 500 | 900 | 1200 = 900,
): string {
  const trimmed = (url || '').trim();
  if (!trimmed) return '';

  if (
    !trimmed.includes('res.cloudinary.com') ||
    !trimmed.includes('/upload/') ||
    trimmed.includes('/video/upload/') ||
    trimmed.includes('/raw/upload/')
  ) {
    return trimmed;
  }

  const uploadMarker = '/upload/';
  const uploadIdx = trimmed.indexOf(uploadMarker);
  if (uploadIdx === -1) return trimmed;

  const prefix = trimmed.slice(0, uploadIdx + uploadMarker.length);
  const rest = trimmed.slice(uploadIdx + uploadMarker.length);
  if (!rest) return trimmed;

  const firstSlashIdx = rest.indexOf('/');
  const firstSegment = firstSlashIdx === -1 ? rest : rest.slice(0, firstSlashIdx);

  if (isCloudinaryTransformSegment(firstSegment)) {
    return trimmed;
  }

  return `${prefix}f_auto,q_auto,w_${width},c_limit/${rest}`;
}
