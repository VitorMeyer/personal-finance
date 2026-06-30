import test from "node:test";
import assert from "node:assert/strict";
import { FILE_LIMITS } from "../validations/limits.ts";
import { extractPdfTextWithGetDocument, PDF_MAX_BYTES, PDF_PASSWORD_RESPONSES } from "./pdf-extractor.ts";

type PdfGetDocument = Parameters<typeof extractPdfTextWithGetDocument>[1];

function fakeGetDocument(task: unknown): PdfGetDocument {
  return (() => task) as PdfGetDocument;
}

async function getExtractorError(action: () => Promise<unknown>) {
  try {
    await action();
  } catch (error) {
    assert.ok(error instanceof Error);
    return error;
  }

  assert.fail("Expected extractPdfText to reject");
}

test("extractPdfText extracts normalized page text from pdfjs text items", async () => {
  // Arrange
  const cleanupCalls: number[] = [];
  const getDocumentImpl = fakeGetDocument({
    promise: Promise.resolve({
      numPages: 2,
      getPage: async (pageNumber: number) => ({
        getTextContent: async () => ({
          items:
            pageNumber === 1
              ? [{ str: "Linha" }, { str: "um", hasEOL: true }, { str: "Valor R$ 10,00" }]
              : [{ str: "Segunda página" }],
        }),
        cleanup: () => cleanupCalls.push(pageNumber),
      }),
    }),
    destroy: async () => undefined,
  });

  // Act
  const result = await extractPdfTextWithGetDocument({ content: new Uint8Array([1, 2, 3]) }, getDocumentImpl);

  // Assert
  assert.equal(result.pageCount, 2);
  assert.deepEqual(result.pages, ["Linha um\nValor R$ 10,00", "Segunda página"]);
  assert.match(result.text, /--- Página 1 ---\nLinha um/);
  assert.deepEqual(cleanupCalls, [1, 2]);
});

test("extractPdfText rejects PDFs above 5 MB before pdfjs parsing", async () => {
  // Arrange
  let pdfjsWasCalled = false;
  const getDocumentImpl = (() => {
    pdfjsWasCalled = true;
    throw new Error("pdfjs should not be called for oversized PDFs");
  }) as PdfGetDocument;
  const oversizedPdf = new Uint8Array(PDF_MAX_BYTES + 1);

  // Act
  const error = await getExtractorError(() => extractPdfTextWithGetDocument({ content: oversizedPdf }, getDocumentImpl));

  // Assert
  assert.equal(error instanceof Error ? error.message : "", "PDF deve ter no máximo 5 MB");
  assert.equal(pdfjsWasCalled, false);
});

test("extractPdfText reports missing password when pdfjs requires one", async () => {
  // Arrange
  const getDocumentImpl = fakeGetDocument({
    promise: Promise.reject({ name: "PasswordException", code: PDF_PASSWORD_RESPONSES.NEED_PASSWORD }),
    destroy: async () => undefined,
  });

  // Act
  const error = await getExtractorError(() =>
    extractPdfTextWithGetDocument({ content: new Uint8Array([1]) }, getDocumentImpl),
  );

  // Assert
  assert.equal(error instanceof Error ? error.message : "", "PDF protegido por senha. Informe a senha para continuar.");
  assert.equal("code" in error ? error.code : undefined, "missing_password");
});

test("extractPdfText rejects PDFs with too many pages before page iteration", async () => {
  // Arrange
  let getPageWasCalled = false;
  const getDocumentImpl = fakeGetDocument({
    promise: Promise.resolve({
      numPages: FILE_LIMITS.PDF_MAX_PAGE_COUNT + 1,
      getPage: async () => {
        getPageWasCalled = true;
        throw new Error("getPage should not be called for excessive page count");
      },
    }),
    destroy: async () => undefined,
  });

  // Act
  const error = await getExtractorError(() =>
    extractPdfTextWithGetDocument({ content: new Uint8Array([1]) }, getDocumentImpl),
  );

  // Assert
  assert.equal(error instanceof Error ? error.message : "", "PDF deve ter no máximo 50 páginas");
  assert.equal("code" in error ? error.code : undefined, "too_many_pages");
  assert.equal(getPageWasCalled, false);
});

test("extractPdfText rejects PDFs with excessive extracted text", async () => {
  // Arrange
  const getDocumentImpl = fakeGetDocument({
    promise: Promise.resolve({
      numPages: 1,
      getPage: async () => ({
        getTextContent: async () => ({ items: [{ str: "x".repeat(FILE_LIMITS.PDF_EXTRACTED_TEXT_MAX_LENGTH + 1) }] }),
        cleanup: () => undefined,
      }),
    }),
    destroy: async () => undefined,
  });

  // Act
  const error = await getExtractorError(() =>
    extractPdfTextWithGetDocument({ content: new Uint8Array([1]) }, getDocumentImpl),
  );

  // Assert
  assert.equal(error instanceof Error ? error.message : "", "Texto extraído do PDF deve ter no máximo 200000 caracteres");
  assert.equal("code" in error ? error.code : undefined, "too_much_text");
});

test("extractPdfText maps invalid or corrupted PDFs to safe error", async () => {
  // Arrange
  const getDocumentImpl = fakeGetDocument({
    promise: Promise.reject({ name: "InvalidPDFException", message: "internal parse detail" }),
    destroy: async () => undefined,
  });

  // Act
  const error = await getExtractorError(() =>
    extractPdfTextWithGetDocument({ content: new Uint8Array([1]) }, getDocumentImpl),
  );

  // Assert
  assert.equal(error instanceof Error ? error.message : "", "Arquivo PDF inválido ou corrompido.");
  assert.equal("code" in error ? error.code : undefined, "invalid_pdf");
});

test("extractPdfText reports invalid password when pdfjs rejects provided password", async () => {
  // Arrange
  const getDocumentImpl = fakeGetDocument({
    promise: Promise.reject({ name: "PasswordException", code: PDF_PASSWORD_RESPONSES.INCORRECT_PASSWORD }),
    destroy: async () => undefined,
  });

  // Act
  const error = await getExtractorError(() =>
    extractPdfTextWithGetDocument({ content: new Uint8Array([1]), password: "wrong" }, getDocumentImpl),
  );

  // Assert
  assert.equal(error instanceof Error ? error.message : "", "Senha inválida para este PDF.");
  assert.equal("code" in error ? error.code : undefined, "invalid_password");
});

test("extractPdfText rejects PDFs with no extractable text", async () => {
  // Arrange
  const getDocumentImpl = fakeGetDocument({
    promise: Promise.resolve({
      numPages: 1,
      getPage: async () => ({
        getTextContent: async () => ({ items: [{ str: "   " }] }),
        cleanup: () => undefined,
      }),
    }),
    destroy: async () => undefined,
  });

  // Act
  const error = await getExtractorError(() =>
    extractPdfTextWithGetDocument({ content: new Uint8Array([1]) }, getDocumentImpl),
  );

  // Assert
  assert.equal(
    error instanceof Error ? error.message : "",
    "Não foi possível extrair texto do PDF. OCR não está disponível para PDFs escaneados.",
  );
  assert.equal("code" in error ? error.code : undefined, "empty_text");
});
