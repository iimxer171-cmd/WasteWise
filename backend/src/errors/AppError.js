// An error whose message is safe to show the user, with the HTTP status to send.
export class AppError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.name = "AppError";
    this.status = status;
  }
}
