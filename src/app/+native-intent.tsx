import { appPathFor } from '@/lib/app-links';

/**
 * Incoming links (Android app links to the website, and the app's own scheme) pass through here before routing:
 * website paths that differ from the app's are rewritten (src/lib/app-links.ts). Never throws: a bad link opens
 * the path it came with.
 */
export function redirectSystemPath({ path }: { path: string; initial: boolean }): string {
  try {
    return appPathFor(path);
  } catch {
    return path;
  }
}
