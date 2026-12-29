export const url = process.env.RABBITMQ_URL;
export const queue = 'quickstart.events';
export const retryQueue = {queue: 'quickstart.events.retry', ttlMs: 2000, maxAttempts: 3};
export const deadLetterQueue = {queue: 'quickstart.events.dead'};
