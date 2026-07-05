export class ApplicationError extends Error {
    constructor(message, code = 'APPLICATION_ERROR', details = {}) {
        super(message);
        this.name = 'ApplicationError';
        this.code = code;
        this.details = details;
    }
}
