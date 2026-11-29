/**
 * Strategy + DIP: MediaService depends on IStorageProvider, not the filesystem.
 * Polymorphism: LocalStorage and S3Storage are interchangeable.
 * OCP: Adding cloud storage never modifies MediaService.
 */
export interface StorageFile {
  fieldname:    string;
  originalname: string;
  encoding:     string;
  mimetype:     string;
  buffer:       Buffer;
  size:         number;
}

export interface StoredFile {
  filename:     string;
  originalName: string;
  mimeType:     string;
  size:         number;
  path:         string;
  url:          string;
}

export interface IStorageProvider {
  readonly providerName: string;
  save(file: StorageFile, folder?: string): Promise<StoredFile>;
  delete(path: string): Promise<void>;
  getUrl(path: string): string;
}

export const STORAGE_PROVIDER = Symbol('IStorageProvider');
