/**
 * Group cover photos: the whole photo is stored and every place crops it around one vertical focal point
 * (`cover_position`, 0 = top, 100 = bottom), like CSS `object-position: 50% <position>%`.
 */

/** Longest side sent to the server (matches StoreGroupCover::MAX_SIDE there). */
export const COVER_MAX_SIDE = 2400;
/** Smallest photo the server accepts. */
export const COVER_MIN_WIDTH = 600;
export const COVER_MIN_HEIGHT = 200;
export const DEFAULT_COVER_POSITION = 50;

export function clampCoverPosition(position: number): number {
  if (!Number.isFinite(position)) {
    return DEFAULT_COVER_POSITION;
  }

  return Math.round(Math.min(100, Math.max(0, position)));
}

export function isCoverTooSmall(width: number, height: number): boolean {
  return width < COVER_MIN_WIDTH || height < COVER_MIN_HEIGHT;
}

/** The resize to apply before upload, or null when the photo is already small enough. */
export function coverResize(width: number, height: number): { width: number } | { height: number } | null {
  if (Math.max(width, height) <= COVER_MAX_SIDE) {
    return null;
  }

  return width >= height ? { width: COVER_MAX_SIDE } : { height: COVER_MAX_SIDE };
}

/**
 * The focal point after dragging the photo `dy` pixels inside a frame, so the photo follows the finger 1:1.
 * Dragging down shows more of the top (a smaller position). A photo that does not overflow the frame cannot move.
 */
export function coverPositionAfterDrag({
  startPosition,
  dy,
  frameWidth,
  frameHeight,
  imageWidth,
  imageHeight,
}: {
  startPosition: number;
  dy: number;
  frameWidth: number;
  frameHeight: number;
  imageWidth: number;
  imageHeight: number;
}): number {
  if (frameWidth <= 0 || imageWidth <= 0) {
    return clampCoverPosition(startPosition);
  }

  const overflow = (frameWidth * imageHeight) / imageWidth - frameHeight;

  if (overflow <= 0) {
    return clampCoverPosition(startPosition);
  }

  return clampCoverPosition(startPosition - (dy / overflow) * 100);
}
