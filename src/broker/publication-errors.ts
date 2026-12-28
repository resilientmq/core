/** Tells whether a publication failed because RabbitMQ returned the message as unroutable. */
export function isUnroutableError(error: unknown): boolean {
    return error instanceof Error && error.message.includes('was returned as unroutable');
}
