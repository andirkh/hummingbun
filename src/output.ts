import { write } from "bun";
import {
  isAbsolute,
  relative,
  resolve as resolvePath,
  sep,
} from "node:path";

async function writeInside(
  rootDir: string,
  relativePath: string,
  content: string | Uint8Array,
  description = "distributionDir",
): Promise<void> {
  const root = resolvePath(rootDir);
  const target = resolvePath(root, relativePath);
  const pathFromRoot = relative(root, target);
  if (
    pathFromRoot === ".." ||
    pathFromRoot.startsWith(`..${sep}`) ||
    isAbsolute(pathFromRoot)
  ) {
    throw new Error(
      `[hummingbun] Refusing to write outside ${description}: ${relativePath}`,
    );
  }
  await write(target, content);
}

async function writeOutput(
  distributionDir: string,
  relativePath: string,
  content: string | Uint8Array,
): Promise<void> {
  await writeInside(distributionDir, relativePath, content, "distributionDir");
}

export { writeInside, writeOutput };
