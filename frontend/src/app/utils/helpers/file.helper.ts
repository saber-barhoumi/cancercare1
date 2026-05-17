export class FileHelper {
  static formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';

    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));

    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
  }

  static getFileExtension(filename: string): string {
    return filename.split('.').pop() || '';
  }

  static getFileType(filename: string): string {
    const ext = this.getFileExtension(filename).toLowerCase();
    const types: Record<string, string> = {
      pdf: 'PDF',
      doc: 'Word',
      docx: 'Word',
      xls: 'Excel',
      xlsx: 'Excel',
      jpg: 'Image',
      jpeg: 'Image',
      png: 'Image',
      gif: 'Image',
      txt: 'Text',
      zip: 'Archive',
      rar: 'Archive'
    };
    return types[ext] || 'File';
  }

  static isValidFileSize(bytes: number, maxMB: number): boolean {
    return bytes <= maxMB * 1024 * 1024;
  }

  static isValidFileType(filename: string, allowedTypes: string[]): boolean {
    const ext = this.getFileExtension(filename).toLowerCase();
    return allowedTypes.includes(ext);
  }

  static downloadFile(blob: Blob, filename: string): void {
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  }
}
