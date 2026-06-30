declare module "pdfjs-dist/legacy/build/pdf.mjs" {
  export const PasswordResponses: {
    NEED_PASSWORD: number;
    INCORRECT_PASSWORD: number;
  };

  export type PDFTextContent = {
    items: readonly unknown[];
  };

  export type PDFPageProxy = {
    getTextContent(): Promise<PDFTextContent>;
    cleanup(): void;
  };

  export type PDFDocumentProxy = {
    numPages: number;
    getPage(pageNumber: number): Promise<PDFPageProxy>;
  };

  export type DocumentInitParameters = {
    data: Uint8Array;
    password?: string;
    stopAtErrors?: boolean;
  };

  export const GlobalWorkerOptions: {
    workerPort?: unknown;
  };

  export type PDFDocumentLoadingTask = {
    promise: Promise<PDFDocumentProxy>;
    onPassword?: (updatePassword: (password: string) => void, reason: number) => void;
    destroy(): Promise<void>;
  };

  export function getDocument(src: DocumentInitParameters): PDFDocumentLoadingTask;
}
