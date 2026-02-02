import { promises as fs } from "fs";
import { join, isAbsolute } from "path";

/**
 * Read and parse a JSON file
 * @param filePath - Absolute or relative path to JSON file
 * @returns Parsed JSON data
 * @throws {Error} if file cannot be read or parsed
 */
export async function readJsonFile<T>(filePath: string): Promise<T> {
  try {
    const absolutePath = isAbsolute(filePath) ? filePath : join(process.cwd(), filePath);
    const fileContent = await fs.readFile(absolutePath, "utf-8");
    return JSON.parse(fileContent) as T;
  } catch (error) {
    const errnoError = error as NodeJS.ErrnoException;
    if (errnoError?.code === "ENOENT") {
      throw errnoError;
    }

    if (error instanceof Error) {
      throw new Error(`Failed to read JSON file ${filePath}: ${error.message}`);
    }

    throw error;
  }
}

/**
 * Write data to a JSON file
 * @param filePath - Absolute or relative path to JSON file
 * @param data - Data to write (will be JSON.stringify'd)
 * @param pretty - Whether to format JSON with indentation (default: true)
 * @throws {Error} if file cannot be written
 */
export async function writeJsonFile<T>(
  filePath: string,
  data: T,
  pretty = true
): Promise<void> {
  try {
    const absolutePath = isAbsolute(filePath) ? filePath : join(process.cwd(), filePath);
    const jsonContent = pretty ? JSON.stringify(data, null, 2) : JSON.stringify(data);
    await fs.writeFile(absolutePath, jsonContent, "utf-8");
  } catch (error) {
    if (error instanceof Error) {
      throw new Error(`Failed to write JSON file ${filePath}: ${error.message}`);
    }
    throw error;
  }
}

/**
 * Check if a file exists
 * @param filePath - Absolute or relative path to file
 * @returns true if file exists, false otherwise
 */
export async function fileExists(filePath: string): Promise<boolean> {
  try {
    const absolutePath = filePath.startsWith("/") ? filePath : join(process.cwd(), filePath);
    await fs.access(absolutePath);
    return true;
  } catch {
    return false;
  }
}

/**
 * Ensure directory exists, create if it doesn't
 * @param dirPath - Absolute or relative path to directory
 */
export async function ensureDir(dirPath: string): Promise<void> {
  const absolutePath = dirPath.startsWith("/") ? dirPath : join(process.cwd(), dirPath);
  await fs.mkdir(absolutePath, { recursive: true });
}
