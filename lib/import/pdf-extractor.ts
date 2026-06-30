import { FILE_LIMITS, PDF_MAX_SIZE_LABEL } from "../validations/limits.ts";

export const PDF_MAX_BYTES = FILE_LIMITS.PDF_MAX_BYTES;

export const PDF_PASSWORD_RESPONSES = {
  NEED_PASSWORD: 1,
  INCORRECT_PASSWORD: 2,
} as const;

export const PDF_ERROR_MESSAGES = {
  missingPassword: "PDF protegido por senha. Informe a senha para continuar.",
  invalidPassword: "Senha inválida para este PDF.",
  oversized: `PDF deve ter no máximo ${PDF_MAX_SIZE_LABEL}`,
  tooManyPages: `PDF deve ter no máximo ${FILE_LIMITS.PDF_MAX_PAGE_COUNT} páginas`,
  tooMuchText: `Texto extraído do PDF deve ter no máximo ${FILE_LIMITS.PDF_EXTRACTED_TEXT_MAX_LENGTH} caracteres`,
  emptyText: "Não foi possível extrair texto do PDF. OCR não está disponível para PDFs escaneados.",
  invalidPdf: "Arquivo PDF inválido ou corrompido.",
  extractionFailed: "Não foi possível ler o PDF.",
} as const;

export type PdfExtractorErrorCode =
  | "missing_password"
  | "invalid_password"
  | "oversized_pdf"
  | "too_many_pages"
  | "too_much_text"
  | "empty_text"
  | "invalid_pdf"
  | "extraction_failed";

export class PdfExtractorError extends Error {
  readonly code: PdfExtractorErrorCode;

  constructor(message: string, code: PdfExtractorErrorCode) {
    super(message);
    this.name = "PdfExtractorError";
    this.code = code;
  }
}

export type PdfTextInput = {
  content: string | Uint8Array | ArrayBuffer;
  password?: string;
};

export type ExtractedPdfText = {
  text: string;
  pages: readonly string[];
  pageCount: number;
};

type PdfDocumentProxy = {
  numPages: number;
  getPage(pageNumber: number): Promise<PdfPageProxy>;
};

type PdfPageProxy = {
  getTextContent(): Promise<{ items: readonly unknown[] }>;
  cleanup(): void;
};

type PdfLoadingTask = {
  promise: Promise<PdfDocumentProxy>;
  onPassword?: (updatePassword: (password: string) => void, reason: number) => void;
  destroy(): Promise<void>;
};

type PdfGetDocument = (params: { data: Uint8Array; password?: string; stopAtErrors: boolean }) => PdfLoadingTask;
type PdfTextItem = { str: string; hasEOL?: boolean };
type PdfModule = {
  getDocument: PdfGetDocument;
  GlobalWorkerOptions?: { workerPort?: unknown };
};

export async function extractPdfText({ content, password }: PdfTextInput): Promise<ExtractedPdfText> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs") as PdfModule;
  configurePdfjsForServer(pdfjs);
  return extractPdfTextWithGetDocument({ content, password }, pdfjs.getDocument);
}

export async function extractPdfTextWithGetDocument(
  { content, password }: PdfTextInput,
  getDocumentImpl: PdfGetDocument,
): Promise<ExtractedPdfText> {
  const bytes = toPdfBytes(content);
  assertPdfSize(bytes.byteLength);

  const loadingTask = getDocumentImpl({ data: new Uint8Array(bytes), password, stopAtErrors: true });
  loadingTask.onPassword = (_updatePassword, reason) => {
    throw createPasswordError(reason);
  };

  try {
    const pdf = await loadingTask.promise;
    assertPdfPageCount(pdf.numPages);

    const pages = await extractPages(pdf);
    const nonEmptyPages = pages.filter((pageText) => pageText.length > 0);

    if (nonEmptyPages.length === 0) {
      throw new PdfExtractorError(PDF_ERROR_MESSAGES.emptyText, "empty_text");
    }

    return {
      text: withPageSeparators(pages),
      pages,
      pageCount: pdf.numPages,
    };
  } catch (error) {
    throw mapPdfError(error);
  } finally {
    await destroyLoadingTask(loadingTask);
  }
}

function toPdfBytes(content: PdfTextInput["content"]): Uint8Array {
  if (typeof content === "string") return decodeBase64Pdf(content);
  if (content instanceof ArrayBuffer) return new Uint8Array(content);
  return content;
}

function decodeBase64Pdf(content: string): Uint8Array {
  const base64 = content.replace(/^data:application\/pdf;base64,/, "").replace(/\s/g, "");
  assertPdfSize(getBase64DecodedByteLength(base64));

  return Uint8Array.from(Buffer.from(base64, "base64"));
}

function getBase64DecodedByteLength(base64: string): number {
  const padding = base64.endsWith("==") ? 2 : base64.endsWith("=") ? 1 : 0;
  return Math.floor((base64.length * 3) / 4) - padding;
}

function assertPdfSize(byteLength: number) {
  if (byteLength > PDF_MAX_BYTES) {
    throw new PdfExtractorError(PDF_ERROR_MESSAGES.oversized, "oversized_pdf");
  }
}

function assertPdfPageCount(pageCount: number) {
  if (pageCount > FILE_LIMITS.PDF_MAX_PAGE_COUNT) {
    throw new PdfExtractorError(PDF_ERROR_MESSAGES.tooManyPages, "too_many_pages");
  }
}

function assertExtractedTextLength(characterCount: number) {
  if (characterCount > FILE_LIMITS.PDF_EXTRACTED_TEXT_MAX_LENGTH) {
    throw new PdfExtractorError(PDF_ERROR_MESSAGES.tooMuchText, "too_much_text");
  }
}

async function extractPages(pdf: Awaited<PdfLoadingTask["promise"]>): Promise<string[]> {
  const pages: string[] = [];
  let extractedTextLength = 0;

  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
    const page = await pdf.getPage(pageNumber);
    try {
      const content = await page.getTextContent();
      const pageText = normalizePageText(content.items);
      extractedTextLength += pageText.length;
      assertExtractedTextLength(extractedTextLength);
      pages.push(pageText);
    } finally {
      page.cleanup();
    }
  }

  return pages;
}

function normalizePageText(items: readonly unknown[]): string {
  const lines = items.reduce<string[]>((acc, item) => {
    if (!isPdfTextItem(item)) return acc;

    const text = item.str.trim();
    if (text.length === 0) return acc;

    const previous = acc.at(-1) ?? "";
    const nextLine = previous.length > 0 ? `${previous} ${text}` : text;
    const nextLines = previous.length > 0 ? [...acc.slice(0, -1), nextLine] : [...acc, nextLine];

    return item.hasEOL ? [...nextLines, ""] : nextLines;
  }, []);

  return lines
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter((line) => line.length > 0)
    .join("\n");
}

function withPageSeparators(pages: readonly string[]): string {
  return pages.map((pageText, index) => `--- Página ${index + 1} ---\n${pageText}`).join("\n\n").trim();
}

function isPdfTextItem(item: unknown): item is PdfTextItem {
  return typeof item === "object" && item !== null && "str" in item && typeof item.str === "string";
}

function createPasswordError(reason: number) {
  if (reason === PDF_PASSWORD_RESPONSES.INCORRECT_PASSWORD) {
    return new PdfExtractorError(PDF_ERROR_MESSAGES.invalidPassword, "invalid_password");
  }

  return new PdfExtractorError(PDF_ERROR_MESSAGES.missingPassword, "missing_password");
}

function mapPdfError(error: unknown): Error {
  if (error instanceof PdfExtractorError) return error;

  const pdfError = toNamedPdfError(error);
  if (pdfError.name === "PasswordException") {
    return createPasswordError(pdfError.code ?? PDF_PASSWORD_RESPONSES.NEED_PASSWORD);
  }
  if (pdfError.name === "InvalidPDFException" || pdfError.name === "FormatError") {
    return new PdfExtractorError(PDF_ERROR_MESSAGES.invalidPdf, "invalid_pdf");
  }

  logPdfExtractionFailure(error);
  return new PdfExtractorError(PDF_ERROR_MESSAGES.extractionFailed, "extraction_failed");
}

function configurePdfjsForServer(pdfjs: PdfModule) {
  if (typeof window !== "undefined") return;
  if (!pdfjs.GlobalWorkerOptions) return;

  pdfjs.GlobalWorkerOptions.workerPort = null;
}

function toNamedPdfError(error: unknown): { name?: string; code?: number } {
  if (typeof error !== "object" || error === null) return {};

  const name = "name" in error && typeof error.name === "string" ? error.name : undefined;
  const code = "code" in error && typeof error.code === "number" ? error.code : undefined;
  return { name, code };
}

function logPdfExtractionFailure(error: unknown) {
  if (process.env.NODE_ENV === "test") return;

  const errorDetails = toSafeErrorDetails(error);
  console.error("[pdf-extractor] extraction_failed", errorDetails);
}

function toSafeErrorDetails(error: unknown) {
  if (typeof error !== "object" || error === null) {
    return { valueType: typeof error };
  }

  const details = {
    name: "name" in error && typeof error.name === "string" ? error.name : undefined,
    message: "message" in error && typeof error.message === "string" ? error.message : undefined,
    code: "code" in error && (typeof error.code === "string" || typeof error.code === "number") ? error.code : undefined,
  };

  if (process.env.NODE_ENV === "production") return details;

  return {
    ...details,
    stack: "stack" in error && typeof error.stack === "string" ? error.stack.split("\n").slice(0, 4).join("\n") : undefined,
  };
}

async function destroyLoadingTask(loadingTask: PdfLoadingTask) {
  try {
    await loadingTask.destroy();
  } catch {
    // Best-effort cleanup after parse failures.
  }
}
