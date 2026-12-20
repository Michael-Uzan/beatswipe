export class GetsongbpmError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'GetsongbpmError';
  }
}
