import { readFileSync, writeFileSync, existsSync } from 'fs';
import { join, resolve } from 'path';
import pdfParse from 'pdf-parse';

const DATA_DIR = '../../data';
const PROJECT_ROOT = '../..';

export async function loadPdf(filename: string): Promise<{
  success: boolean;
  text?: string;
  pages?: number;
  error?: string;
}> {
  try {
    const filePath = join(DATA_DIR, filename);
    if (!existsSync(filePath)) {
      return { success: false, error: `File not found: ${resolve(filePath)}` };
    }
    const buffer = readFileSync(filePath);
    const data = await pdfParse(buffer);
    return { success: true, text: data.text, pages: data.numpages };
  } catch (error) {
    return { success: false, error: String(error) };
  }
}

export function saveHtmlReport(filename: string, content: string): {
  success: boolean;
  path?: string;
  error?: string;
} {
  try {
    const outputPath = join(PROJECT_ROOT, filename);
    const absolutePath = resolve(outputPath);
    writeFileSync(outputPath, content, 'utf-8');
    return { success: true, path: absolutePath };
  } catch (error) {
    return { success: false, error: String(error) };
  }
}
