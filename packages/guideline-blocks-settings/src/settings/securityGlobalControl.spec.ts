/* (c) Copyright Frontify Ltd., all rights reserved. */

import { describe, expect, it } from 'vitest';

import { getSecurityGlobalControlSetting } from './securityGlobalControl';
import { Security } from './types';

describe('getSecurityGlobalControlSetting', () => {
    it.each([
        { name: 'the default id', id: undefined, expectedId: 'security' },
        { name: 'a custom id', id: 'customId', expectedId: 'customId' },
    ])('should return the global control with $name', ({ id, expectedId }) => {
        const [globalControl] = getSecurityGlobalControlSetting(id);

        expect(globalControl).toEqual({
            id: expectedId,
            type: 'segmentedControls',
            defaultValue: Security.Global,
            choices: [
                { value: Security.Global, label: 'Global Settings' },
                { value: Security.Custom, label: 'Custom' },
            ],
        });
    });

    it('should return a notification that links to the global settings', () => {
        const [, notification] = getSecurityGlobalControlSetting();

        expect(notification).toMatchObject({ id: 'globalSettingsInfo', type: 'notification' });
    });
});
