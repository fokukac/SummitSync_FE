import { clampCoverPosition, coverPositionAfterDrag, coverResize, isCoverTooSmall } from '@/lib/cover';

describe('clampCoverPosition', () => {
  it('keeps the position between 0 and 100, rounded', () => {
    expect(clampCoverPosition(-5)).toBe(0);
    expect(clampCoverPosition(140)).toBe(100);
    expect(clampCoverPosition(33.6)).toBe(34);
  });

  it('falls back to the middle for garbage', () => {
    expect(clampCoverPosition(Number.NaN)).toBe(50);
  });
});

describe('isCoverTooSmall', () => {
  it('mirrors the server minimum of 600 × 200', () => {
    expect(isCoverTooSmall(600, 200)).toBe(false);
    expect(isCoverTooSmall(599, 400)).toBe(true);
    expect(isCoverTooSmall(1200, 199)).toBe(true);
  });
});

describe('coverResize', () => {
  it('leaves photos within 2400 px alone', () => {
    expect(coverResize(2400, 1600)).toBeNull();
  });

  it('shrinks the longest side to 2400 px', () => {
    expect(coverResize(4032, 3024)).toEqual({ width: 2400 });
    expect(coverResize(3024, 4032)).toEqual({ height: 2400 });
  });
});

describe('coverPositionAfterDrag', () => {
  // A 3:2 photo in a 300 × 100 frame renders 200 px tall: 100 px of overflow.
  const frame = { frameWidth: 300, frameHeight: 100, imageWidth: 1500, imageHeight: 1000 };

  it('moves the photo with the finger', () => {
    expect(coverPositionAfterDrag({ ...frame, startPosition: 50, dy: 20 })).toBe(30);
    expect(coverPositionAfterDrag({ ...frame, startPosition: 50, dy: -20 })).toBe(70);
  });

  it('stops at the edges', () => {
    expect(coverPositionAfterDrag({ ...frame, startPosition: 50, dy: 500 })).toBe(0);
    expect(coverPositionAfterDrag({ ...frame, startPosition: 50, dy: -500 })).toBe(100);
  });

  it('cannot move a photo that does not overflow the frame', () => {
    expect(coverPositionAfterDrag({ ...frame, imageWidth: 3000, imageHeight: 900, startPosition: 40, dy: 30 })).toBe(40);
  });
});
