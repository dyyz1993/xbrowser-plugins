// The maintained fork ships the original ambient module name, 'domino'.
declare module '@mixmark-io/domino' {
  export function createDocument(html?: string, force?: boolean): Document;
  export function createWindow(html?: string, address?: string): Window;
}
