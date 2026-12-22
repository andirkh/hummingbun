/**
 * Reject relative paths that could traverse outside the directory they are
 * intended to live in. Slashes are allowed so nested listings continue to work;
 * only actual `.` / `..` segments and null bytes are rejected.
 */
function assertSafeRelativePath(relativePath: string, label: string): void {
  if (relativePath.includes('\0')) {
    throw new Error(`[hummingbun] ${label} contains a null byte`);
  }

  const segments = relativePath.split(/[\\/]/);
  if (segments.some((segment) => segment === '.' || segment === '..')) {
    throw new Error(
      `[hummingbun] ${label} must not contain "." or ".." path segments: ${relativePath}`,
    );
  }
}

export { assertSafeRelativePath };
