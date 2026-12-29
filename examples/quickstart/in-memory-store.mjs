import {EventConsumeStatus} from '@resilientmq/core';

/**
 * Inbox held in process memory, only for this example. It forgets everything on restart and is not
 * shared between replicas, so it cannot deduplicate in production: use a store backed by a database.
 */
export class InMemoryStore {
    #events = new Map();
    #lastToken = 0;

    async saveEvent(event) {
        this.#events.set(event.messageId, {event});
    }

    async getEvent(event) {
        return this.#events.get(event.messageId)?.event ?? null;
    }

    async updateEventStatus(event, status) {
        const entry = this.#events.get(event.messageId);
        if (entry) entry.event = {...entry.event, status};
    }

    async deleteEvent(event) {
        this.#events.delete(event.messageId);
    }

    async claimConsumeEvent({event, now, leaseDurationMs}) {
        const entry = this.#events.get(event.messageId);
        const status = entry?.event.status;
        if (status === EventConsumeStatus.DONE || status === EventConsumeStatus.ERROR) {
            return {outcome: 'completed'};
        }
        if (status === EventConsumeStatus.PROCESSING && entry.leaseExpiresAt > now) {
            return {outcome: 'busy', leaseExpiresAt: entry.leaseExpiresAt};
        }

        const fencingToken = ++this.#lastToken;
        const leaseExpiresAt = now + leaseDurationMs;
        this.#events.set(event.messageId, {
            event: {...event, status: EventConsumeStatus.PROCESSING},
            fencingToken,
            leaseExpiresAt
        });
        return {outcome: 'acquired', fencingToken, leaseExpiresAt};
    }

    async transitionConsumeEvent({event, fencingToken, status}) {
        const entry = this.#events.get(event.messageId);
        if (entry?.fencingToken !== fencingToken) return false;
        entry.event = {...entry.event, status};
        return true;
    }
}
