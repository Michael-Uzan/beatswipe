export class EnvError extends Error {
  readonly fields: string[];

  constructor(fields: string[]) {
    super(`Invalid environment variables: ${fields.join(', ')}`);
    this.name = 'EnvError';
    this.fields = fields;
  }
}
