/* (c) Copyright Frontify Ltd., all rights reserved. */

import { describe, expect, test, vi } from 'vitest';

import { type Bundle } from '../../src/bundle';
import { appendUnit } from '../../src/helpers/appendUnit';

describe('appendUnit', () => {
    test('should set correct value with "px" when entering a number', () => {
        const bundle: Bundle<unknown> = {
            getBlock() {
                return { value: 20 };
            },
            getAppBridge(): void {},
            setBlockValue(): void {},
        };

        const setBlockValueSpy = vi.spyOn(bundle, 'setBlockValue');
        appendUnit(bundle, 'my_setting_id');

        expect(setBlockValueSpy).toHaveBeenCalledWith('my_setting_id', '20px');
    });

    test('should set correct value with "%" when entering a number', () => {
        const bundle: Bundle<unknown> = {
            getBlock() {
                return { value: 40 };
            },
            getAppBridge(): void {},
            setBlockValue(): void {},
        };

        const setBlockValueSpy = vi.spyOn(bundle, 'setBlockValue');
        appendUnit(bundle, 'my_setting_id', '%');

        expect(setBlockValueSpy).toHaveBeenCalledWith('my_setting_id', '40%');
    });

    test('should not call setBlockValue when entering a px-value', () => {
        const bundle: Bundle<unknown> = {
            getBlock() {
                return { value: '20px' };
            },
            getAppBridge(): void {},
            setBlockValue(): void {},
        };
        const setBlockValueSpy = vi.spyOn(bundle, 'setBlockValue');
        appendUnit(bundle, 'my_setting_id');
        expect(setBlockValueSpy).not.toHaveBeenCalledWith('my_setting_id', '20px');
    });

    test('should handle undefined', () => {
        const bundle: Bundle<unknown> = {
            getBlock() {
                return { value: undefined };
            },
            setBlockValue: vi.fn(),
            getAppBridge(): void {},
        };
        appendUnit(bundle, 'my_setting_id');
        expect(bundle.setBlockValue).not.toHaveBeenCalled();
    });

    test('should handle empty string', () => {
        const bundle: Bundle<unknown> = {
            getBlock() {
                return { value: '' };
            },
            setBlockValue: vi.fn(),
            getAppBridge(): void {},
        };
        appendUnit(bundle, 'my_setting_id');
        expect(bundle.setBlockValue).not.toHaveBeenCalled();
    });
});
