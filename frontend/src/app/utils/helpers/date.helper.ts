export class DateHelper {
  static formatDate(date: string | Date, format: string = 'dd/MM/yyyy'): string {
    const d = new Date(date);
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();

    return format
      .replace('dd', day)
      .replace('MM', month)
      .replace('yyyy', year.toString());
  }

  static formatDateTime(date: string | Date, format: string = 'dd/MM/yyyy HH:mm'): string {
    const d = new Date(date);
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    const hours = String(d.getHours()).padStart(2, '0');
    const minutes = String(d.getMinutes()).padStart(2, '0');

    return format
      .replace('dd', day)
      .replace('MM', month)
      .replace('yyyy', year.toString())
      .replace('HH', hours)
      .replace('mm', minutes);
  }

  static isToday(date: string | Date): boolean {
    const today = new Date();
    const d = new Date(date);
    return d.toDateString() === today.toDateString();
  }

  static isPastDate(date: string | Date): boolean {
    return new Date(date) < new Date();
  }

  static isFutureDate(date: string | Date): boolean {
    return new Date(date) > new Date();
  }

  static daysUntil(date: string | Date): number {
    const today = new Date();
    const d = new Date(date);
    const diff = d.getTime() - today.getTime();
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  }
}
