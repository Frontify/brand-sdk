/* (c) Copyright Frontify Ltd., all rights reserved. */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { FetchError, TimeoutReachedError } from '../errors';
import { Topic } from '../types/Topic';

import { SUBSCRIBE_TIMEOUT, subscribe } from './subscribe';

const TOKEN = 'some-checksum';
const RESPONSE = { success: true, topic: Topic.Init, token: TOKEN, data: { connected: true } };

const postMessage = (data: unknown, source: MessageEventSource | null = window.parent) => {
    window.dispatchEvent(new MessageEvent('message', { data, source }));
};

describe('subscribe', () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('should resolve with the data of the answer from the embedding window', async () => {
        const subscription = subscribe(Topic.Init, TOKEN);

        postMessage(RESPONSE);

        await expect(subscription).resolves.toStrictEqual({ connected: true });
    });

    it('should resolve with true when the answer has no data', async () => {
        const subscription = subscribe(Topic.Init, TOKEN);

        postMessage({ success: true, topic: Topic.Init, token: TOKEN });

        await expect(subscription).resolves.toBe(true);
    });

    it('should reject when the embedding window answers with a failure', async () => {
        const subscription = subscribe(Topic.Init, TOKEN);

        postMessage({ ...RESPONSE, success: false });

        await expect(subscription).rejects.toThrow(new FetchError(Topic.Init));
    });

    it('should not accept an answer from another window', async () => {
        const otherWindow = new MessageChannel().port1;
        const subscription = subscribe(Topic.Init, TOKEN);

        postMessage(RESPONSE, otherWindow);
        postMessage(RESPONSE, null);
        vi.advanceTimersByTime(SUBSCRIBE_TIMEOUT);

        await expect(subscription).rejects.toThrow(new TimeoutReachedError(Topic.Init));
    });

    it.each([
        ['a message without data', undefined],
        ['a message that is not an object', 'some message'],
        ['null', null],
        ['an answer for another token', { ...RESPONSE, token: 'another-checksum' }],
        ['a failure for another token', { ...RESPONSE, token: 'another-checksum', success: false }],
        ['an answer for another topic', { ...RESPONSE, topic: 'AnotherTopic' }],
        ['a failure for another topic', { ...RESPONSE, topic: 'AnotherTopic', success: false }],
    ])('should ignore %s and still accept the answer that follows', async (_description, data) => {
        const subscription = subscribe(Topic.Init, TOKEN);

        postMessage(data);
        postMessage(data, new MessageChannel().port1);
        postMessage(RESPONSE);

        await expect(subscription).resolves.toStrictEqual({ connected: true });
    });

    it('should reject and stop listening when no answer arrives in time', async () => {
        const removeEventListener = vi.spyOn(window, 'removeEventListener');
        const subscription = subscribe(Topic.Init, TOKEN, { timeout: 100 });

        vi.advanceTimersByTime(100);

        await expect(subscription).rejects.toThrow(new TimeoutReachedError(Topic.Init));
        expect(removeEventListener).toHaveBeenCalledWith('message', expect.any(Function));

        removeEventListener.mockRestore();
    });
});
