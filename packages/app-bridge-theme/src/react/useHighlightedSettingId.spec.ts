/* (c) Copyright Frontify Ltd., all rights reserved. */

import { renderHook } from '@testing-library/react';
import { act } from 'react';
import { describe, expect, it, vi, beforeEach } from 'vitest';

import { type AppBridgeTheme } from '../AppBridgeTheme';

import { useHighlightedSettingId } from './useHighlightedSettingId';

const HIGHLIGHTED_SETTING_ID = 'pageTitleMarginCustomEnabled';

const stubs = vi.hoisted(() => ({
    contextStub: vi.fn(),
    contextGetStub: vi.fn<() => string | null>(),
    subscribeStub: vi.fn<(callback: (nextSettingId: string | null) => void) => () => void>(),
    unsubscribeObserverStub: vi.fn(),
}));

const stubbedAppBridgeTheme = () =>
    ({
        context: stubs.contextStub.mockReturnValue({
            get: stubs.contextGetStub.mockReturnValue(null),
            subscribe: stubs.subscribeStub.mockReturnValue(stubs.unsubscribeObserverStub),
        }),
    }) as unknown as AppBridgeTheme;

describe('useHighlightedSettingId', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('reads the highlightedSettingId context', () => {
        renderHook(() => useHighlightedSettingId(stubbedAppBridgeTheme()));

        expect(stubs.contextStub).toHaveBeenCalledWith('highlightedSettingId');
    });

    it('returns null while no setting is highlighted', () => {
        const { result } = renderHook(() => useHighlightedSettingId(stubbedAppBridgeTheme()));

        expect(result.current).toBeNull();
    });

    it('returns the highlighted setting id once the context changes', () => {
        const appBridgeTheme = stubbedAppBridgeTheme();
        const { result } = renderHook(() => useHighlightedSettingId(appBridgeTheme));

        act(() => {
            stubs.contextGetStub.mockReturnValue(HIGHLIGHTED_SETTING_ID);
            stubs.subscribeStub.mock.calls[0]?.[0](HIGHLIGHTED_SETTING_ID);
        });

        expect(result.current).toBe(HIGHLIGHTED_SETTING_ID);
    });

    it('unsubscribes on unmount', () => {
        const { unmount } = renderHook(() => useHighlightedSettingId(stubbedAppBridgeTheme()));

        unmount();

        expect(stubs.unsubscribeObserverStub).toHaveBeenCalledOnce();
    });
});
