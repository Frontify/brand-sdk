/* (c) Copyright Frontify Ltd., all rights reserved. */

import { IconAdobeCreativeCloud } from '@frontify/fondue/icons';
import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { MultiFlyoutContextProvider, type MultiFlyoutContextType } from '../context/MultiFlyoutContext';
import { applyStateUpdate } from '../specHelpers';

import { MenuToolbarButton } from '.';

const BUTTON_ID = 'block-item-wrapper-toolbar-flyout';
const MENU_ITEM_ID = 'menu-item';

const TEST_FLYOUT_ID = 'test';
/**
 * @vitest-environment happy-dom
 */

describe('MenuToolbarButton', () => {
    it('should log error if not inside a flyout provider when opening', async () => {
        vi.spyOn(console, 'error');
        const { getByTestId } = render(<MenuToolbarButton items={[]} />);

        await userEvent.click(getByTestId(BUTTON_ID));
        expect(console.error).toHaveBeenCalled();
    });

    it('should use flyout Id in flyout context', async () => {
        const setOpenFlyoutIdsStub = vi.fn<MultiFlyoutContextType['setOpenFlyoutIds']>();

        const { getByTestId } = render(
            <MultiFlyoutContextProvider openFlyoutIds={[]} setOpenFlyoutIds={setOpenFlyoutIdsStub}>
                <MenuToolbarButton items={[]} flyoutId={TEST_FLYOUT_ID} />
            </MultiFlyoutContextProvider>,
        );

        await userEvent.click(getByTestId(BUTTON_ID));

        expect(setOpenFlyoutIdsStub).toHaveBeenCalled();
        const update = setOpenFlyoutIdsStub.mock.lastCall?.[0];
        const dispatchedStateResult = applyStateUpdate(update, []);
        expect(dispatchedStateResult).toEqual([TEST_FLYOUT_ID]);
    });

    it('should display menu items', () => {
        const setOpenFlyoutIdsStub = vi.fn<MultiFlyoutContextType['setOpenFlyoutIds']>();

        const { getAllByTestId } = render(
            <MultiFlyoutContextProvider openFlyoutIds={[TEST_FLYOUT_ID]} setOpenFlyoutIds={setOpenFlyoutIdsStub}>
                <MenuToolbarButton
                    items={[
                        [{ title: 'item-1', onClick: vi.fn(), icon: <IconAdobeCreativeCloud /> }],
                        [{ title: 'item-2', onClick: vi.fn(), icon: <IconAdobeCreativeCloud /> }],
                    ]}
                    flyoutId={TEST_FLYOUT_ID}
                />
            </MultiFlyoutContextProvider>,
        );

        expect(getAllByTestId(MENU_ITEM_ID)).toHaveLength(2);
    });
});
