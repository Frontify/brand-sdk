/* (c) Copyright Frontify Ltd., all rights reserved. */

import { FetchError, TimeoutReachedError } from '../errors';
import { type CrossDocumentMessageResponse } from '../types/CrossDocumentMessageResponse.ts';
import { type Topic } from '../types/Topic.ts';

export type SubscribeOptions = {
    timeout?: number;
};

export const SUBSCRIBE_TIMEOUT = 3 * 1000;

const isResponseFor = <T>(data: unknown, topic: Topic, token: string): data is CrossDocumentMessageResponse<T> =>
    typeof data === 'object' &&
    data !== null &&
    (data as CrossDocumentMessageResponse<T>).topic === topic &&
    (data as CrossDocumentMessageResponse<T>).token === token;

/**
 * Waits for the answer of the host to a message sent with `notify`. Only a message that the embedding window sent
 * for this topic and token is an answer. Every other message on the window (another frame, a browser extension, an
 * answer to another request) is ignored, so it can neither complete the request nor make it fail.
 */
export function subscribe<T>(topic: Topic, token: string, options?: SubscribeOptions): Promise<T> {
    return new Promise<T>((resolve, reject) => {
        const subscribeResponseCallback = (event: MessageEvent) => {
            if (event.source !== window.parent || !isResponseFor<T>(event.data, topic, token)) {
                return;
            }

            stopListening();

            if (event.data.success) {
                resolve(<T>(event.data.data || true));
            } else {
                reject(new FetchError(topic));
            }
        };

        const timeout = setTimeout(() => {
            stopListening();
            reject(new TimeoutReachedError(topic));
        }, options?.timeout || SUBSCRIBE_TIMEOUT);

        const stopListening = () => {
            clearTimeout(timeout);
            window.removeEventListener('message', subscribeResponseCallback);
        };

        window.addEventListener('message', subscribeResponseCallback);
    });
}
