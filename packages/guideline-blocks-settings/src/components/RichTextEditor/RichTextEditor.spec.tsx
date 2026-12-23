/* (c) Copyright Frontify Ltd., all rights reserved. */

import { getAppBridgeBlockStub } from '@frontify/app-bridge/testing';
import { PluginComposer } from '@frontify/fondue/rte';
import { act, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { convertToRteValue } from '../../helpers';

import { BreakAfterPlugin, RichTextEditor, TextStyles, getDefaultPluginsWithLinkChooser } from '.';

const RTE_HTML_TEST_ID = 'rte-content-html';
const RICH_TEXT_EDITOR_TEST_ID = 'rich-text-editor';
const RICH_TEXT_CONTAINER_TEST_ID = 'rich-text-editor-container';

const appBridge = getAppBridgeBlockStub({ blockId: 1 });

/**
 * happy-dom does not lay elements out, so `IntersectionObserver` never reports anything. This stub
 * lets each test decide when the observed element enters the viewport.
 */
class IntersectionObserverStub {
    static instances: IntersectionObserverStub[] = [];

    constructor(private readonly callback: IntersectionObserverCallback) {
        IntersectionObserverStub.instances.push(this);
    }

    observe() {}
    unobserve() {}
    disconnect() {}

    enterViewport() {
        this.callback([{ isIntersecting: true } as IntersectionObserverEntry], this as unknown as IntersectionObserver);
    }
}

const enterViewport = async () => {
    await act(async () => {
        for (const instance of IntersectionObserverStub.instances) {
            instance.enterViewport();
        }
        await Promise.resolve();
    });
};

describe('RichTextEditor', () => {
    beforeEach(() => {
        IntersectionObserverStub.instances = [];
        vi.stubGlobal('IntersectionObserver', IntersectionObserverStub);
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('should render a rich text editor in edit mode', async () => {
        render(<RichTextEditor isEditing plugins={getDefaultPluginsWithLinkChooser(appBridge)} />);

        await enterViewport();

        expect(await screen.findByTestId(RICH_TEXT_EDITOR_TEST_ID)).toBeInTheDocument();
    });

    it('should only render a rich text editor once it has entered the viewport while editing', async () => {
        render(
            <RichTextEditor
                isEditing
                value={convertToRteValue('p', 'Hello there!')}
                plugins={getDefaultPluginsWithLinkChooser(appBridge)}
            />,
        );

        expect(await screen.findByTestId(RTE_HTML_TEST_ID)).toBeInTheDocument();
        expect(screen.queryByTestId(RICH_TEXT_EDITOR_TEST_ID)).not.toBeInTheDocument();

        await enterViewport();

        expect(await screen.findByTestId(RICH_TEXT_EDITOR_TEST_ID)).toBeInTheDocument();
        expect(screen.queryByTestId(RTE_HTML_TEST_ID)).not.toBeInTheDocument();
    });

    it('should render a rich text html in view mode', async () => {
        render(<RichTextEditor isEditing={false} value="test" />);

        expect(await screen.findByTestId(RTE_HTML_TEST_ID)).toBeInTheDocument();
    });

    it('should render a json value in view mode', async () => {
        render(<RichTextEditor isEditing={false} value={convertToRteValue(TextStyles.heading1, 'Test Heading')} />);

        expect(await screen.findByTestId(RTE_HTML_TEST_ID)).toBeInTheDocument();
        expect(screen.getByTestId(RTE_HTML_TEST_ID)).toHaveTextContent('Test Heading');
    });

    it('should render a html value in view mode', async () => {
        render(<RichTextEditor isEditing={false} value="<p>Test Paragraph</p>" />);

        expect(await screen.findByTestId(RTE_HTML_TEST_ID)).toBeInTheDocument();
        expect(screen.getByTestId(RTE_HTML_TEST_ID)).toHaveTextContent('Test Paragraph');
    });

    it('should not render html output if the value is empty', async () => {
        render(<RichTextEditor isEditing={false} value="" />);

        await waitFor(() => {
            expect(screen.queryByTestId(RTE_HTML_TEST_ID)).not.toBeInTheDocument();
        });
    });

    it('should not render html output if the value is undefined', async () => {
        render(<RichTextEditor isEditing={false} />);

        await waitFor(() => {
            expect(screen.queryByTestId(RTE_HTML_TEST_ID)).not.toBeInTheDocument();
        });
    });

    it('should not render one column as a multi-column container in edit mode', async () => {
        render(
            <RichTextEditor
                isEditing
                plugins={new PluginComposer().setPlugin([new BreakAfterPlugin()])}
                value={convertToRteValue('p', 'Hello there!')}
            />,
        );

        await enterViewport();

        const richTextEditor = await screen.findByTestId(RICH_TEXT_EDITOR_TEST_ID);
        const editable = richTextEditor.querySelector<HTMLElement>('[contenteditable]');

        expect(editable).toHaveClass('tw-columns-auto');
        expect(editable).not.toHaveClass('tw-columns-1');
        expect(editable?.style.columns).toBe('');
    });

    it('should not render one column as a multi-column container in view mode', async () => {
        render(<RichTextEditor isEditing={false} columns={1} value={convertToRteValue('p', 'Hello there!')} />);

        const rteHtml = await screen.findByTestId(RTE_HTML_TEST_ID);
        const serialized = rteHtml.firstElementChild as HTMLElement;

        expect(serialized).toHaveClass('tw-columns-auto');
        expect(serialized).not.toHaveClass('tw-columns-1');
        expect(serialized.getAttribute('style')).not.toContain('columns:');
    });

    it('should render responsive columns in edit mode', async () => {
        render(
            <RichTextEditor
                isEditing
                plugins={new PluginComposer().setPlugin([new BreakAfterPlugin({ columns: 4, gap: 30 })])}
                value={convertToRteValue('p', 'Hello there!')}
            />,
        );

        await enterViewport();

        const richTextEditor = await screen.findByTestId(RICH_TEXT_EDITOR_TEST_ID);
        const editable = richTextEditor.querySelector('[contenteditable]');

        expect(screen.getByTestId(RICH_TEXT_CONTAINER_TEST_ID)).toHaveClass('tw-@container');
        expect(editable).toHaveClass('tw-columns-auto', '@md:!tw-columns-4');
        expect(editable).toHaveStyle({ columnGap: '30px' });
    });

    it('should render responsive columns in view mode', async () => {
        render(
            <RichTextEditor
                isEditing={false}
                columns={4}
                gap="30px"
                plugins={new PluginComposer().setPlugin([new BreakAfterPlugin({ columns: 2, gap: 30 })])}
                value={convertToRteValue('p', 'Hello there!')}
            />,
        );

        const rteHtml = await screen.findByTestId(RTE_HTML_TEST_ID);
        const serialized = rteHtml.firstElementChild;

        expect(screen.getByTestId(RICH_TEXT_CONTAINER_TEST_ID)).toHaveClass('tw-@container');
        expect(serialized).toHaveClass('tw-columns-auto', '@md:!tw-columns-4');
        expect(serialized).toHaveStyle({ columnGap: '30px' });
    });
});
