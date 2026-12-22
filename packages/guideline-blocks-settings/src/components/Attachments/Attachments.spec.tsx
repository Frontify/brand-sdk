/* (c) Copyright Frontify Ltd., all rights reserved. */

import { type AppBridgeBlock, type Asset } from '@frontify/app-bridge';
import { AssetDummy, emitAppBridgeBlockStubEvent, getAppBridgeBlockStub } from '@frontify/app-bridge/testing';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, describe, expect, it, vi } from 'vitest';

import { Attachments } from './Attachments';
import { type AttachmentsProps } from './types';

const FLYOUT_TRIGGER_TEST_ID = 'attachments-button-trigger';
const ASSET_INPUT_TEST_ID = 'asset-input-placeholder';
const ACTION_BAR_TEST_ID = 'attachments-actionbar';
const ACTION_BAR_FLYOUT_TEST_ID = 'attachments-actionbar-flyout';
const ATTACHMENT_ITEM_TEST_ID = 'attachments-item';
const LOADING_CIRCLE_TEST_ID = 'fondue-loading-circle-content';

const renderAttachments = ({
    appBridge = getAppBridgeBlockStub(),
    onDelete = vi.fn(),
    items,
    onReplaceWithBrowse = vi.fn(),
    onReplaceWithUpload = vi.fn(),
    onSorted = vi.fn(),
    onBrowse = vi.fn(),
    onUpload = vi.fn(),
}: Partial<AttachmentsProps> = {}) =>
    render(
        <Attachments
            appBridge={appBridge}
            onDelete={onDelete}
            items={items}
            onReplaceWithBrowse={onReplaceWithBrowse}
            onReplaceWithUpload={onReplaceWithUpload}
            onSorted={onSorted}
            onBrowse={onBrowse}
            onUpload={onUpload}
        />,
    );

const ITEMS = [AssetDummy.with(1), AssetDummy.with(2), AssetDummy.with(3)];

const openFlyout = async () => {
    await userEvent.click(screen.getAllByTestId(FLYOUT_TRIGGER_TEST_ID)[0]);
};

const openReplaceWithAssetChooser = async () => {
    await openFlyout();
    const actionBarFlyouts = await screen.findAllByTestId(ACTION_BAR_FLYOUT_TEST_ID);
    await userEvent.click(within(actionBarFlyouts[0]).getByRole('button'));
    await userEvent.click(await screen.findByText('Replace with asset'));
};

const chooseAssets = async (appBridge: AppBridgeBlock, assets: Asset[]) => {
    await act(async () => {
        emitAppBridgeBlockStubEvent(appBridge, 'assetsChosen', { assets });
        await Promise.resolve();
    });
};

const createPendingCall = () => {
    let resolvePending: () => void = () => {};
    let rejectPending: (error: Error) => void = () => {};
    const promise = new Promise<void>((resolve, reject) => {
        resolvePending = resolve;
        rejectPending = reject;
    });

    return { promise, resolve: () => resolvePending(), reject: (error: Error) => rejectPending(error) };
};

describe('Attachments', () => {
    beforeAll(() => {
        vi.stubGlobal(
            'Worker',
            class Worker {
                addEventListener() {}
                terminate() {}
            },
        );
    });

    it('should render the attachments flyout if it is in edit mode', () => {
        renderAttachments({ appBridge: getAppBridgeBlockStub({ editorState: true }) });

        expect(screen.getAllByTestId(FLYOUT_TRIGGER_TEST_ID)[0]).toBeInTheDocument();
    });

    it('should render the attachments flyout if it has attachments', () => {
        renderAttachments({ items: [AssetDummy.with(1)] });

        expect(screen.getAllByTestId(FLYOUT_TRIGGER_TEST_ID)[0]).toBeInTheDocument();
    });

    it('should not render the attachments flyout if there are no attachments', () => {
        renderAttachments({ items: [] });

        expect(screen.queryByTestId(FLYOUT_TRIGGER_TEST_ID)).not.toBeInTheDocument();
    });

    it('should announce the action and the number of attachments on the trigger', () => {
        renderAttachments({ items: [AssetDummy.with(1)] });

        expect(screen.getAllByTestId(FLYOUT_TRIGGER_TEST_ID)[0]).toHaveAccessibleName('Open attachments, 1 attachment');
    });

    it('should pluralize the number of attachments on the trigger', () => {
        renderAttachments({ items: [AssetDummy.with(1), AssetDummy.with(2)] });

        expect(screen.getAllByTestId(FLYOUT_TRIGGER_TEST_ID)[0]).toHaveAccessibleName(
            'Open attachments, 2 attachments',
        );
    });

    it('should announce the add action on the trigger if there are no attachments', () => {
        renderAttachments({ appBridge: getAppBridgeBlockStub({ editorState: true }), items: [] });

        expect(screen.getAllByTestId(FLYOUT_TRIGGER_TEST_ID)[0]).toHaveAccessibleName('Add attachments');
    });

    it('should mark the trigger as having a menu popup', () => {
        renderAttachments({ items: [AssetDummy.with(1)] });

        expect(screen.getAllByTestId(FLYOUT_TRIGGER_TEST_ID)[0]).toHaveAttribute('aria-haspopup', 'menu');
    });

    it('should render the asset input if it is in edit mode', async () => {
        renderAttachments({ appBridge: getAppBridgeBlockStub({ editorState: true }), items: [AssetDummy.with(1)] });

        await openFlyout();

        expect(await screen.findByTestId(ASSET_INPUT_TEST_ID)).toBeInTheDocument();
    });

    it('should not render the asset input if it is in view mode', async () => {
        renderAttachments({ items: [AssetDummy.with(1)] });

        await openFlyout();

        await screen.findAllByTestId(ATTACHMENT_ITEM_TEST_ID);
        expect(screen.queryByTestId(ASSET_INPUT_TEST_ID)).not.toBeInTheDocument();
    });

    it('should render the asset action buttons if it is in edit mode', async () => {
        renderAttachments({ appBridge: getAppBridgeBlockStub({ editorState: true }), items: [AssetDummy.with(1)] });

        await openFlyout();

        expect(await screen.findByTestId(ACTION_BAR_TEST_ID)).toBeInTheDocument();
    });

    it('should not render the asset action buttons if it is in view mode', async () => {
        renderAttachments({ items: [AssetDummy.with(1)] });

        await openFlyout();

        await screen.findAllByTestId(ATTACHMENT_ITEM_TEST_ID);
        expect(screen.queryByTestId(ACTION_BAR_TEST_ID)).not.toBeInTheDocument();
    });

    it('should render an attachment item for each asset', async () => {
        renderAttachments({ items: [AssetDummy.with(1), AssetDummy.with(2), AssetDummy.with(3)] });

        await openFlyout();

        expect(await screen.findAllByTestId(ATTACHMENT_ITEM_TEST_ID)).toHaveLength(3);
    });

    it('should announce the download action and the attachment name on the attachment item', async () => {
        renderAttachments({ items: [{ ...AssetDummy.with(1), title: 'Monobrand main logo black small' }] });

        await openFlyout();

        const attachmentItems = await screen.findAllByTestId(ATTACHMENT_ITEM_TEST_ID);

        expect(attachmentItems[0]).toHaveAccessibleName(
            'Download attachment Monobrand main logo black small 123.45 MB - png',
        );
    });

    it('should render a loading circle for an attachment item while it is being replaced', async () => {
        const appBridge = getAppBridgeBlockStub({ editorState: true, emitChosenEventsOnSubscribe: false });
        const replace = createPendingCall();
        const onReplaceWithBrowse = vi.fn(() => replace.promise);

        renderAttachments({ onReplaceWithBrowse, items: ITEMS, appBridge });
        await openReplaceWithAssetChooser();
        await chooseAssets(appBridge, [AssetDummy.with(4)]);

        expect(onReplaceWithBrowse).toHaveBeenCalledTimes(1);
        expect(await screen.findByTestId(LOADING_CIRCLE_TEST_ID)).toBeInTheDocument();

        await act(async () => {
            replace.resolve();
            await replace.promise;
        });

        await waitFor(() => {
            expect(screen.queryByTestId(LOADING_CIRCLE_TEST_ID)).not.toBeInTheDocument();
        });
    });

    it('should stop showing the loading circle for an attachment item if replacing it fails', async () => {
        const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
        const appBridge = getAppBridgeBlockStub({ editorState: true, emitChosenEventsOnSubscribe: false });
        const replaceError = new Error('Replace failed');
        const replace = createPendingCall();

        renderAttachments({ onReplaceWithBrowse: () => replace.promise, items: ITEMS, appBridge });
        await openReplaceWithAssetChooser();
        await chooseAssets(appBridge, [AssetDummy.with(4)]);

        expect(await screen.findByTestId(LOADING_CIRCLE_TEST_ID)).toBeInTheDocument();

        act(() => replace.reject(replaceError));

        await waitFor(() => {
            expect(screen.queryByTestId(LOADING_CIRCLE_TEST_ID)).not.toBeInTheDocument();
        });
        expect(consoleError).toHaveBeenCalledWith(replaceError);

        consoleError.mockRestore();
    });

    it('should show the asset input again if adding the browsed assets fails', async () => {
        const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
        const appBridge = getAppBridgeBlockStub({ editorState: true, emitChosenEventsOnSubscribe: false });
        const browseError = new Error('Browse failed');
        const browse = createPendingCall();

        renderAttachments({ onBrowse: () => browse.promise, items: [AssetDummy.with(1)], appBridge });
        await openFlyout();
        await userEvent.click(await screen.findByRole('button', { name: /browse/i }));
        await chooseAssets(appBridge, [AssetDummy.with(4)]);

        expect(await screen.findByText('Loading')).toBeInTheDocument();

        act(() => browse.reject(browseError));

        expect(await screen.findByRole('button', { name: /browse/i })).toBeInTheDocument();
        expect(screen.queryByText('Loading')).not.toBeInTheDocument();
        expect(consoleError).toHaveBeenCalledWith(browseError);

        consoleError.mockRestore();
    });

    it('should stop showing the loading circle for an attachment item if the replacement upload fails', async () => {
        const appBridge = getAppBridgeBlockStub({ editorState: true });
        const upload = createPendingCall();
        appBridge.api.returns(upload.promise);
        const dispatchEvent = vi.spyOn(HTMLInputElement.prototype, 'dispatchEvent');

        renderAttachments({ items: ITEMS, appBridge });
        await openFlyout();
        const actionBarFlyouts = await screen.findAllByTestId(ACTION_BAR_FLYOUT_TEST_ID);
        await userEvent.click(within(actionBarFlyouts[0]).getByRole('button'));
        await userEvent.click(await screen.findByText('Replace with upload'));

        // The file dialog input is never attached to the document, so it is taken from the click it receives.
        const fileInput = dispatchEvent.mock.contexts.find(
            (input): input is HTMLInputElement => input instanceof HTMLInputElement && input.type === 'file',
        );
        dispatchEvent.mockRestore();
        expect(fileInput).toBeDefined();
        Object.defineProperty(fileInput, 'files', { value: [new File(['content'], 'logo.png')] });
        act(() => {
            fileInput?.dispatchEvent(new Event('change'));
        });

        expect(await screen.findByTestId(LOADING_CIRCLE_TEST_ID)).toBeInTheDocument();

        act(() => upload.reject(new Error('Upload failed')));

        await waitFor(() => {
            expect(screen.queryByTestId(LOADING_CIRCLE_TEST_ID)).not.toBeInTheDocument();
        });
    });

    it('should reorder the items using only keyboard events', async () => {
        const ITEM_HEIGHT = 50;
        const ITEM_WIDTH = 300;
        const rectOf = (top: number, height: number) =>
            ({
                x: 0,
                y: top,
                top,
                left: 0,
                bottom: top + height,
                right: ITEM_WIDTH,
                width: height === 0 ? 0 : ITEM_WIDTH,
                height,
                toJSON: () => ({}),
            }) as DOMRect;

        vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
            const items = [...document.querySelectorAll(`[data-test-id="${ATTACHMENT_ITEM_TEST_ID}"]`)];
            const index = items.indexOf(this);

            if (index !== -1) {
                return rectOf(index * ITEM_HEIGHT, ITEM_HEIGHT);
            }
            if (this.querySelector(`[data-test-id="${ATTACHMENT_ITEM_TEST_ID}"]`) !== null) {
                return rectOf(0, items.length * ITEM_HEIGHT);
            }
            return rectOf(0, 0);
        });

        const onSorted = vi.fn<(sortedAttachments: Asset[]) => void>();
        renderAttachments({
            appBridge: getAppBridgeBlockStub({ editorState: true }),
            items: [{ ...AssetDummy.with(1), title: 'Moved item' }, AssetDummy.with(2), AssetDummy.with(3)],
            onSorted,
        });

        await openFlyout();
        await screen.findAllByTestId(ATTACHMENT_ITEM_TEST_ID);

        const user = userEvent.setup();
        const dragHandle = screen.getAllByLabelText('Drag attachment')[0];
        dragHandle.focus();

        // The block wires up a bare `KeyboardSensor`, so arrow keys translate by dnd-kit's default
        // 25px step — two presses are one item height.
        await user.keyboard(' ');
        await user.keyboard('{ArrowDown}');
        await user.keyboard('{ArrowDown}');
        await user.keyboard(' ');

        await waitFor(() => {
            expect(onSorted).toHaveBeenCalledTimes(1);
        });
        expect(onSorted.mock.lastCall?.[0].map((item) => item.title)).toEqual([
            AssetDummy.with(2).title,
            'Moved item',
            AssetDummy.with(3).title,
        ]);
        expect(screen.getAllByTestId(ATTACHMENT_ITEM_TEST_ID)[1]).toHaveTextContent('Moved item');
    });

    it('should open the attachment action menu with the keyboard', async () => {
        renderAttachments({
            appBridge: getAppBridgeBlockStub({ editorState: true }),
            items: [AssetDummy.with(1), AssetDummy.with(2), AssetDummy.with(3)],
        });

        await openFlyout();
        await screen.findAllByTestId(ATTACHMENT_ITEM_TEST_ID);

        const user = userEvent.setup();
        await user.tab();
        await user.tab();
        await user.keyboard('{Enter}');

        expect(await screen.findByText('Replace with upload')).toBeInTheDocument();
    });
});
