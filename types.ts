export enum AppState {
  UPLOADING,
  PROCESSING,
  RESULT,
  ERROR,
}

export interface ImageData {
  base64: string;
  mimeType: string;
  name: string;
}
