
import { readFile } from "fs/promises";

const pdfParse = require("pdf-parse") as (
  buffer: Buffer,
  options?: {
    pagerender?: (pageData: any) => Promise<string>;
  }
) => Promise<{
  text: string;
  numpages: number;
}>;

export async function extractPdfText(filePath: string) {
  const buffer = await readFile(filePath);

  const pageTexts: string[] = [];

  const result = await pdfParse(buffer, {
    pagerender: async (pageData: any): Promise<string> => {
      const content = await pageData.getTextContent({
        normalizeWhitespace: true,
      });

      const pageText = content.items
        .map((item: any) => item.str || "")
        .join(" ")
        .replace(/\s+/g, " ")
        .trim();

      pageTexts.push(pageText);

      return pageText;
    },
  });

  const text = result.text.trim();

  if (!text) {
    throw new Error("No readable text found in this PDF.");
  }

  return {
    text,
    pages: result.numpages,
    characters: text.length,
    pageTexts,
  };
}
