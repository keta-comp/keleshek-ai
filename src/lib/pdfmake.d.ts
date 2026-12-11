/**
 * pdfmake 0.2 UMD build'ining minimál tip deklaratsiyasi (ofitsial @types
 * paketi haddan tashqari qattiq — hujjat obyektlari loyihada oddiy
 * obyektlar sifatida yig'iladi).
 */
declare module 'pdfmake/build/pdfmake' {
  interface PdfMakeInstance {
    vfs: Record<string, string>;
    fonts: Record<string, { normal: string; bold: string; italics: string; bolditalics: string }>;
    createPdf(doc: unknown): { download(filename?: string): void };
  }
  const pdfMake: PdfMakeInstance;
  export default pdfMake;
}
