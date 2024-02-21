export type FieldError = {
  field: string;
  message: string;
};

export class ConnectionError extends Error {
  constructor(public name: string, public message: string) {
    super(name);
    this.name = name;
    this.message = message;
  }
}
