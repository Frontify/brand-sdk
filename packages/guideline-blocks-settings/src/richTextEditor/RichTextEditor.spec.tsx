/* (c) Copyright Frontify Ltd., all rights reserved. */

import { getAppBridgeBlockStub } from '@frontify/app-bridge/testing';
import { definePlugin, withLegacyRichTextLimits } from '@frontify/fondue/rich-text-editor';
import {
    alignPlugin,
    bulletListContent,
    bulletListPlugin,
    checkListPlugin,
    defaultPlugins,
    historyPlugin,
    numberedListPlugin,
    subscriptPlugin,
} from '@frontify/fondue/rich-text-editor/plugins';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { getDefaultPluginsWithLinkChooser, getTitlePlugins } from './pluginPresets';
import { RichTextEditor } from './RichTextEditor';

const RTE_HTML_TEST_ID = 'rte-content-html';
const RICH_TEXT_EDITOR_TEST_ID = 'rich-text-editor';
const EDITABLE_SELECTOR = '[contenteditable="true"]';
const TOOLBAR_SELECTOR = '[role="toolbar"]';
const COLUMN_BREAK_SELECTOR = '[data-column-break]';

const UNSAVED_MESSAGE_PART = 'cannot be saved';
const UNSAVEABLE_ON_UNMOUNT_MESSAGE =
    'RichTextEditor: an unsaved edit was dropped because it cannot be stored as legacy rich text.';
const EDIT_SETTLE_MS = 50;
const SAVE_DELAY_MS = 500;
const SAVES_TO_REMEMBER = 20;

const PARAGRAPH = JSON.stringify([{ type: 'p', children: [{ text: 'Hello there!' }] }]);
const EMPTY_PARAGRAPH = JSON.stringify([{ type: 'p', children: [{ text: '' }] }]);
const HEADING = JSON.stringify([{ type: 'heading1', children: [{ text: 'Test Heading' }] }]);
const ACTIVE_COLUMN_BREAK = JSON.stringify([
    {
        type: 'p',
        breakAfterColumn: 'active',
        children: [{ text: 'First column' }],
    },
    { type: 'p', children: [{ text: 'Second column' }] },
]);
const INLINE_BUTTON = JSON.stringify([
    {
        type: 'p',
        children: [
            { text: 'Press ' },
            {
                type: 'button',
                url: 'https://example.com',
                buttonStyle: 'primary',
                children: [{ text: 'Go\nnow' }],
            },
            { text: '' },
        ],
    },
]);
const NESTED_BLOCKS = JSON.stringify([
    {
        type: 'div',
        children: [
            { type: 'p', children: [{ text: 'first block' }] },
            { type: 'p', children: [{ text: 'second block' }] },
        ],
    },
]);
const MARKED_TEXT = JSON.stringify([
    {
        type: 'p',
        children: [
            { text: 'word', color: '#ff0000' },
            { text: 'sub', subscript: true },
            { text: 'sup', superscript: true },
        ],
    },
]);
const BULLETED_ITEMS = JSON.stringify([
    {
        type: 'ul',
        children: [
            { type: 'li', children: [{ type: 'lic', children: [{ text: 'alpha' }] }] },
            { type: 'li', children: [{ type: 'lic', children: [{ text: 'beta' }] }] },
        ],
    },
]);
// The legacy reader's limits, which Fondue does not export.
const MAX_DOCUMENT_BYTES = 5 * 1024 * 1024;
const MAX_TEXT_LENGTH = 1_000_000;
const NEAR_LIMIT_PARAGRAPHS = 8;
const NEAR_LIMIT_HEADROOM_BYTES = 16;
const NEAR_LIMIT_FIRST_TEXT = 'a';
const NEAR_LIMIT_FILLER_UNIT = 'x';
const OVER_LIMIT_TEXT = 'b'.repeat(NEAR_LIMIT_HEADROOM_BYTES * 2);
const UNDER_LIMIT_TEXT = 'c';
const LEAVE_EDIT_BUTTON_NAME = 'Done';
const HTML_VALUE = '<h3><strong>Title</strong></h3><p><em>Body</em></p><ul><li>One</li></ul>';
const UNKNOWN_ELEMENT_VALUE = JSON.stringify([{ type: 'marquee', children: [{ text: 'Marquee text' }] }]);
const OVER_THE_TEXT_LIMIT_VALUE = JSON.stringify([
    { type: 'p', children: [{ text: 'a'.repeat(MAX_TEXT_LENGTH + 1) }] },
]);
const LOSSY_SAVE_MESSAGE = 'Rich text saved to the legacy format with losses';
const NORMALIZED_READ_MESSAGE = 'Rich text was normalized to open in the editor';
const TYPED_TEXT = 'Typed text';
const STYLED_LIST_ITEM_CONTENT = JSON.stringify([
    { type: 'heading2', children: [{ text: 'Brand voice', textStyle: 'heading2' }] },
    {
        type: 'ul',
        children: [
            {
                type: 'li',
                children: [{ type: 'lic', children: [{ text: 'Lead with the outcome' }], textStyle: 'p' }],
            },
            { type: 'li', children: [{ type: 'lic', children: [{ text: 'Use plain words' }] }] },
        ],
    },
]);
const INDENTED_CHECK_ITEMS = JSON.stringify([
    { type: 'checkbox-item', checked: false, children: [{ text: 'Top item' }] },
    { type: 'checkbox-item', checked: false, indent: 1, children: [{ text: 'Second level' }] },
    { type: 'checkbox-item', checked: false, indent: 2, children: [{ text: 'Third level' }] },
]);
const NUMBERED_ITEMS = JSON.stringify([
    { type: 'ol', children: [{ type: 'li', children: [{ type: 'lic', children: [{ text: 'first' }] }] }] },
]);
const ONE_BULLET_ITEM = JSON.stringify([
    {
        type: 'ul',
        children: [{ type: 'li', children: [{ type: 'lic', children: [{ text: 'alpha' }] }] }],
    },
]);
const TICKED_ITEMS = JSON.stringify([{ type: 'checkbox-item', checked: true, children: [{ text: 'Ticked task' }] }]);
const HOST_BULLET_COLOR = 'rgb(1, 2, 3)';
const BULLET_LEVEL_ONE_COLOR_VARIABLE = '--rte-bullet-list1-color';
const NUMBERED_LEVEL_ONE_COLOR_VARIABLE = '--rte-numbered-list1-color';
const LINK_COLOR_VARIABLE = '--rte-link-color';
const COLUMN_GAP_VARIABLE = '--rte-column-gap';
const COLUMNS_VARIABLE = '--rte-columns';
const PACKAGE_BULLET_COLOR = 'var(--f-theme-settings-list-bullet1-color, currentColor)';
const PACKAGE_NUMBERED_COLOR = 'var(--f-theme-settings-list-numbered1-color, currentColor)';
const PACKAGE_LINK_COLOR = 'var(--f-theme-settings-link-color)';
const PRESET_LOOKS_VALUE = JSON.stringify([
    { type: 'ul', children: [{ type: 'li', children: [{ type: 'lic', children: [{ text: 'alpha' }] }] }] },
    { type: 'ol', children: [{ type: 'li', children: [{ type: 'lic', children: [{ text: 'first' }] }] }] },
    { type: 'p', children: [{ type: 'a', url: 'https://example.com', children: [{ text: 'docs' }] }] },
]);
const NESTED_CHECK_LIST_SELECTOR = 'ul[data-check-list] ul[data-check-list]';
const CHECK_ITEM_SELECTOR = 'li.rte-checkList__item';
const UNKNOWN_MARK = JSON.stringify([{ type: 'p', children: [{ text: 'Lossy text', highlight: 'yellow' }] }]);
const DEEP_LIST_LEVELS = 40;
const DEEP_LIST_LINK_LEVEL = 5;

const deepLevelChildren = (level: number): unknown[] => {
    if (level === DEEP_LIST_LINK_LEVEL) {
        return [
            { text: `x${level} ` },
            { type: 'a', url: 'https://example.com', children: [{ text: 'docs' }] },
            { text: '' },
        ];
    }

    return [{ text: `x${level}` }];
};

const deepBulletListValue = (): string => {
    let list: unknown = {
        type: 'ul',
        children: [{ type: 'li', children: [{ type: 'lic', children: [{ text: 'leaf' }] }] }],
    };
    for (let level = DEEP_LIST_LEVELS - 1; level >= 1; level--) {
        list = {
            type: 'ul',
            children: [{ type: 'li', children: [{ type: 'lic', children: deepLevelChildren(level) }, list] }],
        };
    }

    return JSON.stringify([list]);
};

const deepLevelLine = (level: number): string => {
    if (level === DEEP_LIST_LINK_LEVEL) {
        return `x${level} docs`;
    }

    return `x${level}`;
};

const DEEP_LIST_LINES = [
    ...Array.from({ length: DEEP_LIST_LEVELS - 1 }, (_, index) => deepLevelLine(index + 1)),
    'leaf',
];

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

const findEditable = async (): Promise<HTMLElement> => {
    const editor = await screen.findByTestId(RICH_TEXT_EDITOR_TEST_ID);

    return waitFor(() => {
        const editable = editor.querySelector<HTMLElement>(EDITABLE_SELECTOR);
        if (editable === null) {
            throw new Error('The editor is not editable yet');
        }

        return editable;
    });
};

const typeInto = async (editable: HTMLElement, text: string) => {
    await act(async () => {
        editable.focus();
        const paragraph = editable.querySelector('p');
        if (paragraph) {
            paragraph.textContent = text;
        }

        await new Promise((resolve) => setTimeout(resolve, EDIT_SETTLE_MS));
    });
};

const typeIntoWithFakeTimers = async (editable: HTMLElement, text: string) => {
    await act(async () => {
        editable.focus();
        const paragraph = editable.querySelector('p');
        if (paragraph) {
            paragraph.textContent = text;
        }

        await vi.advanceTimersByTimeAsync(0);
    });
};

const blur = async (editable: HTMLElement) => {
    await act(async () => {
        editable.blur();
        await new Promise((resolve) => setTimeout(resolve, EDIT_SETTLE_MS));
    });
};

/**
 * An editable stored value a few bytes under the reader's byte limit, whose first paragraph can grow past it.
 * Several paragraphs keep each text within the single text limit.
 */
const nearLimitValue = (): string => {
    const toParagraph = (text: string) => ({ type: 'p', children: [{ text }] });
    const withFillers = (filler: string) => {
        const blocks = [toParagraph(NEAR_LIMIT_FIRST_TEXT)];
        for (let index = 1; index < NEAR_LIMIT_PARAGRAPHS; index++) {
            blocks.push(toParagraph(filler));
        }

        return JSON.stringify(blocks);
    };

    const fillerBytes = MAX_DOCUMENT_BYTES - NEAR_LIMIT_HEADROOM_BYTES - withFillers('').length;
    const fillerLength = Math.floor(fillerBytes / (NEAR_LIMIT_PARAGRAPHS - 1));
    expect(fillerLength).toBeLessThanOrEqual(MAX_TEXT_LENGTH);

    return withFillers(NEAR_LIMIT_FILLER_UNIT.repeat(fillerLength));
};

type LeaveEditEditorProps = {
    value: string;
    onTextChange: (value: string) => void;
};

const LeaveEditEditor = ({ value, onTextChange }: LeaveEditEditorProps) => {
    const [isEditing, setIsEditing] = useState(true);

    return (
        <>
            <RichTextEditor isEditing={isEditing} value={value} onTextChange={onTextChange} />
            <button type="button" onClick={() => setIsEditing(false)}>
                {LEAVE_EDIT_BUTTON_NAME}
            </button>
        </>
    );
};

describe('RichTextEditor', () => {
    beforeEach(() => {
        IntersectionObserverStub.instances = [];
        vi.stubGlobal('IntersectionObserver', IntersectionObserverStub);
    });

    afterEach(() => {
        vi.useRealTimers();
        vi.unstubAllGlobals();
        vi.restoreAllMocks();
    });

    it('should render an editable rich text editor in edit mode', async () => {
        render(<RichTextEditor isEditing value={PARAGRAPH} />);

        await enterViewport();

        const editor = await screen.findByTestId(RICH_TEXT_EDITOR_TEST_ID);
        await waitFor(() => {
            expect(editor.querySelector(EDITABLE_SELECTOR)).toBeInTheDocument();
        });
        expect(editor).toHaveTextContent('Hello there!');
    });

    it('should only render a rich text editor once it has entered the viewport while editing', async () => {
        render(<RichTextEditor isEditing value={PARAGRAPH} />);

        expect(await screen.findByTestId(RTE_HTML_TEST_ID)).toHaveTextContent('Hello there!');
        expect(screen.queryByTestId(RICH_TEXT_EDITOR_TEST_ID)).not.toBeInTheDocument();

        await enterViewport();

        expect(await screen.findByTestId(RICH_TEXT_EDITOR_TEST_ID)).toBeInTheDocument();
        expect(screen.queryByTestId(RTE_HTML_TEST_ID)).not.toBeInTheDocument();
    });

    it('should render the read only view when not editing', async () => {
        render(<RichTextEditor isEditing={false} value={HEADING} />);

        expect(await screen.findByTestId(RTE_HTML_TEST_ID)).toHaveTextContent('Test Heading');
        expect(screen.queryByTestId(RICH_TEXT_EDITOR_TEST_ID)).not.toBeInTheDocument();
    });

    it('should render stored check items with indent 1 and 2 nested in view mode', async () => {
        render(<RichTextEditor isEditing={false} value={INDENTED_CHECK_ITEMS} />);

        const view = await screen.findByTestId(RTE_HTML_TEST_ID);
        const secondLevel = view.querySelector(NESTED_CHECK_LIST_SELECTOR);
        const thirdLevel = secondLevel?.querySelector(NESTED_CHECK_LIST_SELECTOR);

        expect(secondLevel).toHaveTextContent('Second level');
        expect(thirdLevel).toHaveTextContent('Third level');
        expect(thirdLevel).not.toHaveTextContent('Second level');
    });

    it('should render the read only root as a container block', async () => {
        render(<RichTextEditor isEditing={false} value={PARAGRAPH} />);

        expect(await screen.findByTestId(RTE_HTML_TEST_ID)).toBeInTheDocument();
        expect(screen.getByTestId('rich-text-editor-container')).toHaveClass('tw-block', 'tw-w-full', 'tw-@container');
    });

    it('should render the editing root as a container block', () => {
        render(<RichTextEditor isEditing value={PARAGRAPH} />);

        expect(screen.getByTestId('rich-text-editor-container')).toHaveClass('tw-block', 'tw-w-full', 'tw-@container');
    });

    it('should render a html value in the read only view', async () => {
        render(<RichTextEditor isEditing={false} value="<p>Test Paragraph</p>" />);

        expect(await screen.findByTestId(RTE_HTML_TEST_ID)).toHaveTextContent('Test Paragraph');
    });

    it('should render a plain text value in the read only view', async () => {
        render(<RichTextEditor isEditing={false} value="test" />);

        expect(await screen.findByTestId(RTE_HTML_TEST_ID)).toHaveTextContent('test');
    });

    it.each([
        ['empty', ''],
        ['undefined', undefined],
    ])('should render the read only view when the value is %s', async (_name, value) => {
        render(<RichTextEditor isEditing={false} value={value} />);

        expect(await screen.findByTestId(RTE_HTML_TEST_ID)).toHaveClass('rich-text-view');
    });

    it('should not render the read only view when show serialized text is off', () => {
        render(<RichTextEditor isEditing={false} value={PARAGRAPH} showSerializedText={false} />);

        expect(screen.queryByTestId(RTE_HTML_TEST_ID)).not.toBeInTheDocument();
    });

    it('should draw no toolbar and keep the content editable when the toolbar is off', async () => {
        render(<RichTextEditor isEditing value={PARAGRAPH} showToolbar={false} />);

        await enterViewport();

        const editor = await screen.findByTestId(RICH_TEXT_EDITOR_TEST_ID);
        await waitFor(() => {
            expect(editor.querySelector(EDITABLE_SELECTOR)).toBeInTheDocument();
        });
        expect(editor.querySelector(TOOLBAR_SELECTOR)).not.toBeInTheDocument();
        expect(screen.queryByRole('toolbar')).not.toBeInTheDocument();
    });

    it('should open a value with a mark the editor does not know as an editable field holding its text', async () => {
        render(<RichTextEditor isEditing value={UNKNOWN_MARK} />);

        await enterViewport();
        const editable = await findEditable();

        expect(editable).toHaveAttribute('contenteditable', 'true');
        expect(editable).toHaveTextContent('Lossy text');
        expect(screen.queryByTestId(RTE_HTML_TEST_ID)).not.toBeInTheDocument();
    });

    it.each([
        ['an unparsable string', '{not json'],
        ['a JSON object root', '{"a":1}'],
        ['a JSON number root', '42'],
    ])('should open %s as an editable field holding the raw text', async (_name, value) => {
        render(<RichTextEditor isEditing value={value} />);

        await enterViewport();
        const editable = await findEditable();

        expect(editable).toHaveAttribute('contenteditable', 'true');
        expect(editable).toHaveTextContent(value);
    });

    it.each([
        ['an unparsable string', '{not json'],
        ['a JSON object root', '{"a":1}'],
        ['a JSON number root', '42'],
    ])('should not call onTextChange when %s unmounts without typing', async (_name, value) => {
        const onTextChange = vi.fn();
        const { unmount } = render(<RichTextEditor isEditing value={value} onTextChange={onTextChange} />);
        await enterViewport();
        await findEditable();

        unmount();

        expect(onTextChange).not.toHaveBeenCalled();
    });

    it.each([
        ['an unparsable string', '{not json'],
        ['a JSON object root', '{"a":1}'],
        ['a JSON number root', '42'],
    ])('should save a JSON array holding the typed text on the first edit of %s', async (_name, value) => {
        const onTextChange = vi.fn<(value: string) => void>();
        render(<RichTextEditor isEditing value={value} onTextChange={onTextChange} />);
        await enterViewport();
        const editable = await findEditable();

        await typeInto(editable, TYPED_TEXT);
        await blur(editable);

        expect(onTextChange).toHaveBeenCalledOnce();
        const saved: unknown = JSON.parse(onTextChange.mock.calls[0][0]);
        expect(Array.isArray(saved)).toBe(true);
        expect(JSON.stringify(saved)).toContain(TYPED_TEXT);
    });

    it('should warn once with the limit-exceeded code and no text when the first save follows a lossy read', async () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        const onTextChange = vi.fn();
        render(<RichTextEditor isEditing value={OVER_THE_TEXT_LIMIT_VALUE} onTextChange={onTextChange} />);
        await enterViewport();
        const editable = await findEditable();

        await typeInto(editable, TYPED_TEXT);
        await blur(editable);
        await typeInto(editable, 'Typed again');
        await blur(editable);

        expect(onTextChange).toHaveBeenCalledTimes(2);
        expect(warn).toHaveBeenCalledOnce();
        expect(warn).toHaveBeenCalledWith(LOSSY_SAVE_MESSAGE, { code: 'limit-exceeded' });
    });

    it('should open a normalized value editable and unmount without saving', async () => {
        vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        const onTextChange = vi.fn<(value: string) => void>();
        const { unmount } = render(
            <RichTextEditor isEditing value={UNKNOWN_ELEMENT_VALUE} onTextChange={onTextChange} />,
        );
        await enterViewport();
        const editable = await findEditable();

        expect(editable).toHaveAttribute('contenteditable', 'true');
        expect(editable).toHaveTextContent('Marquee text');

        unmount();

        expect(onTextChange).toHaveBeenCalledTimes(0);
    });

    it('should warn once with the normalized codes and no text when a normalized value opens', async () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        render(<RichTextEditor isEditing value={UNKNOWN_ELEMENT_VALUE} />);
        await enterViewport();
        await findEditable();

        expect(warn).toHaveBeenCalledOnce();
        expect(warn).toHaveBeenCalledWith(NORMALIZED_READ_MESSAGE, { codes: ['unknown-element'] });
    });

    it('should not warn when the first save follows a read without a loss', async () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        render(<RichTextEditor isEditing value={PARAGRAPH} onTextChange={vi.fn()} />);
        await enterViewport();
        const editable = await findEditable();

        await typeInto(editable, TYPED_TEXT);
        await blur(editable);

        expect(warn).not.toHaveBeenCalled();
    });

    it('should render an HTML value as an editable field in edit mode', async () => {
        render(<RichTextEditor isEditing value={HTML_VALUE} />);

        await enterViewport();
        const editable = await findEditable();

        expect(editable).toHaveAttribute('contenteditable', 'true');
        expect(editable).toHaveTextContent('Title');
    });

    it('should not call onTextChange when an HTML value is blurred without typing', async () => {
        const onTextChange = vi.fn();
        render(<RichTextEditor isEditing value={HTML_VALUE} onTextChange={onTextChange} />);
        await enterViewport();
        const editable = await findEditable();

        await blur(editable);

        expect(onTextChange).not.toHaveBeenCalled();
    });

    it('should not call onTextChange when an HTML value unmounts without typing', async () => {
        const onTextChange = vi.fn();
        const { unmount } = render(<RichTextEditor isEditing value={HTML_VALUE} onTextChange={onTextChange} />);
        await enterViewport();
        await findEditable();

        unmount();

        expect(onTextChange).not.toHaveBeenCalled();
    });

    it('should open a list item with a leftover text style editable without saving', async () => {
        const onTextChange = vi.fn<(value: string) => void>();
        const { unmount } = render(
            <RichTextEditor isEditing value={STYLED_LIST_ITEM_CONTENT} onTextChange={onTextChange} />,
        );
        await enterViewport();
        const editable = await findEditable();

        expect(editable).toHaveAttribute('contenteditable', 'true');

        unmount();

        expect(onTextChange).toHaveBeenCalledTimes(0);
    });

    it('should keep a list item content text style when another part is edited', async () => {
        const onTextChange = vi.fn<(value: string) => void>();
        render(<RichTextEditor isEditing value={STYLED_LIST_ITEM_CONTENT} onTextChange={onTextChange} />);
        await enterViewport();
        const editable = await findEditable();
        vi.useFakeTimers();

        await typeIntoWithFakeTimers(editable, TYPED_TEXT);
        await act(async () => {
            await vi.advanceTimersByTimeAsync(SAVE_DELAY_MS);
        });

        expect(onTextChange).toHaveBeenCalledOnce();
        const saved: unknown = JSON.parse(onTextChange.mock.calls[0][0]);
        expect(saved).toMatchObject([
            { type: 'heading2' },
            { type: 'ul', children: [{ type: 'li', children: [{ type: 'lic', textStyle: 'p' }] }, { type: 'li' }] },
        ]);
    });

    it('should save an edited HTML value as legacy JSON holding the typed text', async () => {
        const onTextChange = vi.fn<(value: string) => void>();
        render(<RichTextEditor isEditing value={HTML_VALUE} onTextChange={onTextChange} />);
        await enterViewport();
        const editable = await findEditable();
        vi.useFakeTimers();

        await typeIntoWithFakeTimers(editable, 'Typed text');
        await act(async () => {
            await vi.advanceTimersByTimeAsync(SAVE_DELAY_MS);
        });

        expect(onTextChange).toHaveBeenCalledOnce();
        const saved: unknown = JSON.parse(onTextChange.mock.calls[0][0]);
        expect(Array.isArray(saved)).toBe(true);
        expect(JSON.stringify(saved)).toContain('Typed text');
    });

    it('should render a list nested past the legacy depth as one paragraph per item in the read only view', async () => {
        render(<RichTextEditor isEditing={false} value={deepBulletListValue()} />);

        const view = await screen.findByTestId(RTE_HTML_TEST_ID);

        expect(Array.from(view.querySelectorAll('p'), (paragraph) => paragraph.textContent)).toEqual(DEEP_LIST_LINES);
        expect(view.textContent).not.toContain('"type"');
    });

    it('should open a list nested past the legacy depth as an editable field without saving', async () => {
        const onTextChange = vi.fn<(value: string) => void>();
        render(<RichTextEditor isEditing value={deepBulletListValue()} onTextChange={onTextChange} />);
        await enterViewport();
        const editable = await findEditable();

        expect(Array.from(editable.querySelectorAll('p'), (paragraph) => paragraph.textContent)).toEqual(
            DEEP_LIST_LINES,
        );

        await blur(editable);

        expect(onTextChange).not.toHaveBeenCalled();
    });

    it('should save a typed list nested past the legacy depth as plain paragraphs', async () => {
        const onTextChange = vi.fn<(value: string) => void>();
        render(<RichTextEditor isEditing value={deepBulletListValue()} onTextChange={onTextChange} />);
        await enterViewport();
        const editable = await findEditable();
        vi.useFakeTimers();

        await typeIntoWithFakeTimers(editable, TYPED_TEXT);
        await act(async () => {
            await vi.advanceTimersByTimeAsync(SAVE_DELAY_MS);
        });

        expect(onTextChange).toHaveBeenCalledOnce();
        const [saved] = onTextChange.mock.calls[0];
        const savedLines = [TYPED_TEXT, ...DEEP_LIST_LINES.slice(1)];
        expect(JSON.parse(saved)).toEqual(savedLines.map((text) => ({ type: 'p', children: [{ text }] })));
    });

    it('should save dirty edits on unmount when leaving edit mode without blurring', async () => {
        const onTextChange = vi.fn();
        const { rerender } = render(<RichTextEditor isEditing value={PARAGRAPH} onTextChange={onTextChange} />);
        await enterViewport();
        const editable = await findEditable();

        await typeInto(editable, 'Hello world');
        rerender(<RichTextEditor isEditing={false} value={PARAGRAPH} onTextChange={onTextChange} />);

        expect(onTextChange).toHaveBeenCalledOnce();
        expect(onTextChange).toHaveBeenCalledWith(JSON.stringify([{ type: 'p', children: [{ text: 'Hello world' }] }]));
    });

    it('should save dirty edits when the editor unmounts without blurring', async () => {
        const onTextChange = vi.fn();
        const { unmount } = render(<RichTextEditor isEditing value={PARAGRAPH} onTextChange={onTextChange} />);
        await enterViewport();
        const editable = await findEditable();

        await typeInto(editable, 'Hello world');
        unmount();

        expect(onTextChange).toHaveBeenCalledOnce();
        expect(onTextChange).toHaveBeenCalledWith(JSON.stringify([{ type: 'p', children: [{ text: 'Hello world' }] }]));
    });

    it('should show the error before leaving edit mode by clicking elsewhere and report the dropped edit', async () => {
        const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
        const onTextChange = vi.fn();
        const user = userEvent.setup();
        render(<LeaveEditEditor value={nearLimitValue()} onTextChange={onTextChange} />);
        await enterViewport();
        const editable = await findEditable();
        await typeInto(editable, OVER_LIMIT_TEXT);

        await user.pointer({
            keys: '[MouseLeft>]',
            target: screen.getByRole('button', {
                name: LEAVE_EDIT_BUTTON_NAME,
            }),
        });

        expect(await screen.findByText(new RegExp(UNSAVED_MESSAGE_PART))).toBeInTheDocument();
        expect(editable).toHaveAttribute('aria-invalid', 'true');

        await user.pointer({ keys: '[/MouseLeft]' });

        expect(screen.queryByTestId(RICH_TEXT_EDITOR_TEST_ID)).not.toBeInTheDocument();
        expect(onTextChange).not.toHaveBeenCalled();
        expect(consoleError).toHaveBeenCalledOnce();
        expect(consoleError).toHaveBeenCalledWith(UNSAVEABLE_ON_UNMOUNT_MESSAGE, [
            { code: 'limit-exceeded', path: [] },
        ]);
    });

    it('should stay a no-op when unmounting clean under StrictMode and flush once when dirty', async () => {
        const onTextChange = vi.fn();
        const { unmount } = render(
            <StrictMode>
                <RichTextEditor isEditing value={PARAGRAPH} onTextChange={onTextChange} />
            </StrictMode>,
        );
        await enterViewport();
        const editable = await findEditable();

        expect(onTextChange).not.toHaveBeenCalled();
        await typeInto(editable, 'Hello world');
        unmount();

        expect(onTextChange).toHaveBeenCalledOnce();
        expect(onTextChange).toHaveBeenCalledWith(JSON.stringify([{ type: 'p', children: [{ text: 'Hello world' }] }]));
    });

    it('should not call onTextChange twice when blurred right before unmounting', async () => {
        const onTextChange = vi.fn();
        const { unmount } = render(<RichTextEditor isEditing value={PARAGRAPH} onTextChange={onTextChange} />);
        await enterViewport();
        const editable = await findEditable();

        await typeInto(editable, 'Hello world');
        await blur(editable);
        unmount();

        expect(onTextChange).toHaveBeenCalledOnce();
    });

    it('should call onTextChange once, 500 ms after the last change and without a blur', async () => {
        const onTextChange = vi.fn();
        render(<RichTextEditor isEditing value={PARAGRAPH} onTextChange={onTextChange} />);
        await enterViewport();
        const editable = await findEditable();
        vi.useFakeTimers();

        await typeIntoWithFakeTimers(editable, 'Hello world');

        await act(async () => {
            await vi.advanceTimersByTimeAsync(SAVE_DELAY_MS - 1);
        });
        expect(onTextChange).not.toHaveBeenCalled();

        await act(async () => {
            await vi.advanceTimersByTimeAsync(1);
        });
        expect(onTextChange).toHaveBeenCalledOnce();
        expect(onTextChange).toHaveBeenCalledWith(JSON.stringify([{ type: 'p', children: [{ text: 'Hello world' }] }]));
    });

    it('should not call onTextChange again when leaving edit mode after the delayed save', async () => {
        const onTextChange = vi.fn();
        const { rerender } = render(<RichTextEditor isEditing value={PARAGRAPH} onTextChange={onTextChange} />);
        await enterViewport();
        const editable = await findEditable();
        vi.useFakeTimers();

        await typeIntoWithFakeTimers(editable, 'Hello world');
        await act(async () => {
            await vi.advanceTimersByTimeAsync(SAVE_DELAY_MS);
        });
        rerender(<RichTextEditor isEditing={false} value={PARAGRAPH} onTextChange={onTextChange} />);
        await act(async () => {
            await vi.advanceTimersByTimeAsync(SAVE_DELAY_MS);
        });

        expect(onTextChange).toHaveBeenCalledOnce();
    });

    it('should save the typed text, not the outside value, when the parent replaces it before the pending save fires', async () => {
        const onTextChange = vi.fn<(value: string) => void>();
        const outsideValue = JSON.stringify([{ type: 'paragraph', children: [{ text: 'outside' }] }]);
        const { rerender } = render(<RichTextEditor isEditing value={PARAGRAPH} onTextChange={onTextChange} />);
        await enterViewport();
        const editable = await findEditable();
        vi.useFakeTimers();

        await typeIntoWithFakeTimers(editable, 'Hello world');
        rerender(<RichTextEditor isEditing value={outsideValue} onTextChange={onTextChange} />);
        await act(async () => {
            await vi.advanceTimersByTimeAsync(SAVE_DELAY_MS);
        });

        expect(editable).toHaveTextContent('Hello world');
        expect(onTextChange).toHaveBeenCalledWith(expect.stringContaining('Hello world'));
    });

    it('should not call onTextChange on unmount when a dirty edit matches the stored value', async () => {
        const onTextChange = vi.fn();
        const { unmount } = render(<RichTextEditor isEditing value={PARAGRAPH} onTextChange={onTextChange} />);
        await enterViewport();
        const editable = await findEditable();

        await typeInto(editable, 'Hello world');
        await typeInto(editable, 'Hello there!');
        unmount();

        expect(onTextChange).not.toHaveBeenCalled();
    });

    it('should call onTextChange with the legacy value when the editor loses focus after a change', async () => {
        const onTextChange = vi.fn();
        render(<RichTextEditor isEditing value={PARAGRAPH} onTextChange={onTextChange} />);
        await enterViewport();
        const editable = await findEditable();

        await typeInto(editable, 'Hello world');
        await blur(editable);

        expect(onTextChange).toHaveBeenCalledWith(JSON.stringify([{ type: 'p', children: [{ text: 'Hello world' }] }]));
    });

    it('should edit a paragraph and call onTextChange when plugins are empty and the toolbar is off', async () => {
        const onTextChange = vi.fn();
        render(
            <RichTextEditor isEditing value={PARAGRAPH} plugins={[]} showToolbar={false} onTextChange={onTextChange} />,
        );
        await enterViewport();
        const editable = await findEditable();

        expect(screen.queryByRole('toolbar')).not.toBeInTheDocument();

        await typeInto(editable, 'Button label');
        await blur(editable);

        expect(onTextChange).toHaveBeenCalledWith(
            JSON.stringify([{ type: 'p', children: [{ text: 'Button label' }] }]),
        );
    });

    it('should save a stored active column break as active with one column', async () => {
        const onTextChange = vi.fn();
        render(<RichTextEditor isEditing columns={1} value={ACTIVE_COLUMN_BREAK} onTextChange={onTextChange} />);
        await enterViewport();
        const editable = await findEditable();

        await typeInto(editable, 'First column updated');
        await blur(editable);

        expect(onTextChange).toHaveBeenCalledWith(
            JSON.stringify([
                {
                    type: 'p',
                    breakAfterColumn: 'active',
                    children: [{ text: 'First column updated' }],
                },
                { type: 'p', children: [{ text: 'Second column' }] },
            ]),
        );
        expect(screen.queryByText(new RegExp(UNSAVED_MESSAGE_PART))).not.toBeInTheDocument();
    });

    it('should show an error and not call onTextChange for a document over the limit, then clear it once it can save', async () => {
        const onTextChange = vi.fn();
        render(<RichTextEditor isEditing value={nearLimitValue()} onTextChange={onTextChange} />);
        await enterViewport();
        const editable = await findEditable();

        await typeInto(editable, OVER_LIMIT_TEXT);
        await blur(editable);

        expect(screen.getByText(new RegExp(UNSAVED_MESSAGE_PART))).toBeInTheDocument();
        expect(editable).toHaveAttribute('aria-invalid', 'true');
        expect(onTextChange).not.toHaveBeenCalled();

        await typeInto(editable, UNDER_LIMIT_TEXT);
        await blur(editable);

        expect(screen.queryByText(new RegExp(UNSAVED_MESSAGE_PART))).not.toBeInTheDocument();
        expect(onTextChange).toHaveBeenCalledOnce();
    });

    it('should give each editor its own accessible name', async () => {
        render(
            <>
                <span id="description-label">Description</span>
                <RichTextEditor isEditing value={PARAGRAPH} aria-label="Title" />
                <RichTextEditor isEditing value={HEADING} aria-labelledby="description-label" />
            </>,
        );
        await enterViewport();

        const title = await screen.findByRole('textbox', { name: 'Title' });
        const description = await screen.findByRole('textbox', {
            name: 'Description',
        });

        expect(title).not.toBe(description);
        expect(title).toHaveTextContent('Hello there!');
        expect(description).toHaveTextContent('Test Heading');
    });

    it('should keep what was typed when the parent hands the saved value back late', async () => {
        const onTextChange = vi.fn();
        const { rerender } = render(<RichTextEditor isEditing value={PARAGRAPH} onTextChange={onTextChange} />);
        await enterViewport();
        const editable = await findEditable();
        await typeInto(editable, 'Hello world');
        await blur(editable);
        const [savedValue] = onTextChange.mock.lastCall as [string];

        await typeInto(editable, 'Hello world!');
        rerender(<RichTextEditor isEditing value={savedValue} onTextChange={onTextChange} />);
        await act(async () => {
            await new Promise((resolve) => setTimeout(resolve, EDIT_SETTLE_MS));
        });

        expect(editable).toHaveTextContent('Hello world!');
    });

    it('should send the original value when it is typed back before the first save is handed back', async () => {
        const onTextChange = vi.fn();
        render(<RichTextEditor isEditing value={PARAGRAPH} onTextChange={onTextChange} />);
        await enterViewport();
        const editable = await findEditable();

        await typeInto(editable, 'Hello world');
        await blur(editable);
        await typeInto(editable, 'Hello there!');
        await blur(editable);

        expect(onTextChange).toHaveBeenCalledTimes(2);
        expect(onTextChange).toHaveBeenLastCalledWith(PARAGRAPH);
    });

    it('should keep the text of an inline that no plugin declares in the read only view', async () => {
        const plugins = getDefaultPluginsWithLinkChooser(getAppBridgeBlockStub());
        render(<RichTextEditor isEditing={false} value={INLINE_BUTTON} plugins={plugins} />);

        const content = await screen.findByTestId(RTE_HTML_TEST_ID);

        expect(content).toHaveTextContent('Press Go');
        expect(content).toHaveTextContent('now');
    });

    it('should open an editable field while editing even when the serialized text is off', async () => {
        render(<RichTextEditor isEditing value={UNKNOWN_MARK} showSerializedText={false} />);

        await enterViewport();

        expect(await findEditable()).toHaveTextContent('Lossy text');
    });

    it('should stop warning before the page is left once editing ends', async () => {
        const { rerender } = render(<RichTextEditor isEditing value={PARAGRAPH} />);
        await enterViewport();
        const editable = await findEditable();
        await typeInto(editable, 'Hello world');
        const whileEditing = new Event('beforeunload', { cancelable: true });

        window.dispatchEvent(whileEditing);

        expect(whileEditing.defaultPrevented).toBe(true);

        rerender(<RichTextEditor isEditing={false} value={PARAGRAPH} />);
        const afterEditing = new Event('beforeunload', { cancelable: true });
        window.dispatchEvent(afterEditing);

        expect(afterEditing.defaultPrevented).toBe(false);
    });

    it('should keep the blocks of an undeclared block apart in the read only view', async () => {
        render(<RichTextEditor isEditing={false} value={NESTED_BLOCKS} />);

        const content = await screen.findByTestId(RTE_HTML_TEST_ID);
        const first = screen.getByText('first block');
        const second = screen.getByText('second block');

        expect(content).toContainElement(first);
        expect(first).not.toBe(second);
        expect(first).not.toContainElement(second);
        expect(second).not.toContainElement(first);
    });

    it('should keep its own text while the parent hands the saves back in order', async () => {
        const onTextChange = vi.fn();
        const { rerender } = render(<RichTextEditor isEditing value={PARAGRAPH} onTextChange={onTextChange} />);
        await enterViewport();
        const editable = await findEditable();

        await typeInto(editable, 'Hello world');
        await blur(editable);
        await typeInto(editable, 'Hello again');
        await blur(editable);
        await typeInto(editable, 'Hello world');
        await blur(editable);
        const saved = onTextChange.mock.calls.map((call) => String(call[0]));

        for (const echo of saved) {
            rerender(<RichTextEditor isEditing value={echo} onTextChange={onTextChange} />);
            await act(async () => {
                await new Promise((resolve) => setTimeout(resolve, EDIT_SETTLE_MS));
            });

            expect(editable).toHaveTextContent('Hello world');
        }

        expect(onTextChange).toHaveBeenCalledTimes(3);
    });

    it('should keep typed text when the parent hands back a sent value after a newer one', async () => {
        const onTextChange = vi.fn<(value: string) => void>();
        const { rerender } = render(<RichTextEditor isEditing value={PARAGRAPH} onTextChange={onTextChange} />);
        await enterViewport();
        const editable = await findEditable();
        await typeInto(editable, 'A');
        await blur(editable);
        const [firstSent] = onTextChange.mock.lastCall as [string];
        await typeInto(editable, 'AB');
        await blur(editable);
        const [secondSent] = onTextChange.mock.lastCall as [string];

        rerender(<RichTextEditor isEditing value={secondSent} onTextChange={onTextChange} />);
        rerender(<RichTextEditor isEditing value={firstSent} onTextChange={onTextChange} />);
        await act(async () => {
            await new Promise((resolve) => setTimeout(resolve, EDIT_SETTLE_MS));
        });

        expect(editable).toHaveTextContent(/^AB$/);

        await typeInto(editable, 'ABC');
        await blur(editable);

        expect(onTextChange).toHaveBeenLastCalledWith(expect.stringContaining('ABC'));
    });

    it('should keep typed text when a sent value is handed back again after the text was typed on', async () => {
        const onTextChange = vi.fn<(value: string) => void>();
        const { rerender } = render(<RichTextEditor isEditing value={PARAGRAPH} onTextChange={onTextChange} />);
        await enterViewport();
        const editable = await findEditable();
        await typeInto(editable, 'A');
        await blur(editable);
        const [firstSent] = onTextChange.mock.lastCall as [string];
        await typeInto(editable, 'AB');
        await blur(editable);
        const [secondSent] = onTextChange.mock.lastCall as [string];

        rerender(<RichTextEditor isEditing value={firstSent} onTextChange={onTextChange} />);
        rerender(<RichTextEditor isEditing value={secondSent} onTextChange={onTextChange} />);
        await typeInto(editable, 'ABC');
        rerender(<RichTextEditor isEditing value={firstSent} onTextChange={onTextChange} />);
        await act(async () => {
            await new Promise((resolve) => setTimeout(resolve, EDIT_SETTLE_MS));
        });
        await blur(editable);

        expect(editable).toHaveTextContent('ABC');
        expect(onTextChange).toHaveBeenLastCalledWith(expect.stringContaining('ABC'));
    });

    it('should keep typed text when the parent sets the original value before the pending save', async () => {
        const onTextChange = vi.fn<(value: string) => void>();
        const { rerender } = render(<RichTextEditor isEditing value={PARAGRAPH} onTextChange={onTextChange} />);
        await enterViewport();
        const editable = await findEditable();
        await typeInto(editable, 'A');
        await blur(editable);
        const [sent] = onTextChange.mock.lastCall as [string];

        rerender(<RichTextEditor isEditing value={sent} onTextChange={onTextChange} />);
        await typeInto(editable, 'AB');
        rerender(<RichTextEditor isEditing value={PARAGRAPH} onTextChange={onTextChange} />);
        await act(async () => {
            await new Promise((resolve) => setTimeout(resolve, EDIT_SETTLE_MS));
        });
        await blur(editable);

        expect(editable).toHaveTextContent('AB');
        expect(onTextChange).toHaveBeenLastCalledWith(expect.stringContaining('AB'));
    });

    it('should show the original value again when the parent sets it after the editor sent and got back its own value', async () => {
        const onTextChange = vi.fn<(value: string) => void>();
        const { rerender } = render(<RichTextEditor isEditing value={PARAGRAPH} onTextChange={onTextChange} />);
        await enterViewport();
        const editable = await findEditable();
        await typeInto(editable, 'A');
        await blur(editable);
        const [sent] = onTextChange.mock.lastCall as [string];

        rerender(<RichTextEditor isEditing value={sent} onTextChange={onTextChange} />);
        await act(async () => {
            await new Promise((resolve) => setTimeout(resolve, EDIT_SETTLE_MS));
        });
        rerender(<RichTextEditor isEditing value={PARAGRAPH} onTextChange={onTextChange} />);
        await act(async () => {
            await new Promise((resolve) => setTimeout(resolve, EDIT_SETTLE_MS));
        });

        expect(editable).toHaveTextContent('Hello there!');
    });

    it('should keep typed text when a value sent before an outside value comes back late', async () => {
        const onTextChange = vi.fn<(value: string) => void>();
        const outsideValue = JSON.stringify([{ type: 'p', children: [{ text: 'OUT' }] }]);
        const { rerender } = render(<RichTextEditor isEditing value={PARAGRAPH} onTextChange={onTextChange} />);
        await enterViewport();
        const editable = await findEditable();
        await typeInto(editable, 'A');
        await blur(editable);
        const [sentA] = onTextChange.mock.lastCall as [string];
        await typeInto(editable, 'AB');
        await blur(editable);
        const [sentAB] = onTextChange.mock.lastCall as [string];

        rerender(<RichTextEditor isEditing value={sentAB} onTextChange={onTextChange} />);
        rerender(<RichTextEditor isEditing value={outsideValue} onTextChange={onTextChange} />);
        await act(async () => {
            await new Promise((resolve) => setTimeout(resolve, EDIT_SETTLE_MS));
        });

        expect(editable).toHaveTextContent(/^OUT$/);

        await typeInto(editable, 'OUT mine');
        await blur(editable);
        const [sentOut] = onTextChange.mock.lastCall as [string];

        rerender(<RichTextEditor isEditing value={sentOut} onTextChange={onTextChange} />);
        rerender(<RichTextEditor isEditing value={sentA} onTextChange={onTextChange} />);
        await act(async () => {
            await new Promise((resolve) => setTimeout(resolve, EDIT_SETTLE_MS));
        });

        expect(editable).toHaveTextContent(/^OUT mine$/);
    });

    it('should keep typed text when a value sent before leaving edit mode comes back after re-entering it', async () => {
        const onTextChange = vi.fn<(value: string) => void>();
        const { rerender } = render(<RichTextEditor isEditing value={PARAGRAPH} onTextChange={onTextChange} />);
        await enterViewport();
        const editable = await findEditable();
        await typeInto(editable, 'first');
        rerender(<RichTextEditor isEditing={false} value={PARAGRAPH} onTextChange={onTextChange} />);
        const [sentFirst] = onTextChange.mock.lastCall as [string];

        rerender(<RichTextEditor isEditing value={PARAGRAPH} onTextChange={onTextChange} />);
        await enterViewport();
        const reopened = await findEditable();
        await typeInto(reopened, 'first more');
        await blur(reopened);
        rerender(<RichTextEditor isEditing value={sentFirst} onTextChange={onTextChange} />);
        await act(async () => {
            await new Promise((resolve) => setTimeout(resolve, EDIT_SETTLE_MS));
        });

        expect(reopened).toHaveTextContent(/^first more$/);
    });

    it('should show a sent value the parent hands back without typing after re-entering edit mode', async () => {
        const onTextChange = vi.fn<(value: string) => void>();
        const { rerender } = render(<RichTextEditor isEditing value={PARAGRAPH} onTextChange={onTextChange} />);
        await enterViewport();
        const editable = await findEditable();
        await typeInto(editable, 'first');
        rerender(<RichTextEditor isEditing={false} value={PARAGRAPH} onTextChange={onTextChange} />);
        const [sentFirst] = onTextChange.mock.lastCall as [string];

        rerender(<RichTextEditor isEditing value={PARAGRAPH} onTextChange={onTextChange} />);
        await enterViewport();
        const reopened = await findEditable();

        expect(reopened).toHaveTextContent(/^Hello there!$/);

        rerender(<RichTextEditor isEditing value={sentFirst} onTextChange={onTextChange} />);
        await act(async () => {
            await new Promise((resolve) => setTimeout(resolve, EDIT_SETTLE_MS));
        });

        expect(reopened).toHaveTextContent(/^first$/);

        await typeInto(reopened, 'first more');
        await blur(reopened);

        expect(onTextChange).toHaveBeenLastCalledWith(expect.stringContaining('first more'));
    });

    it('should show an earlier sent value the parent returns to after an outside change when nothing was typed since', async () => {
        const onTextChange = vi.fn<(value: string) => void>();
        const outsideValue = JSON.stringify([{ type: 'p', children: [{ text: 'deutsch' }] }]);
        const { rerender } = render(<RichTextEditor isEditing value={PARAGRAPH} onTextChange={onTextChange} />);
        await enterViewport();
        const editable = await findEditable();
        await typeInto(editable, 'english');
        await blur(editable);
        const [sentEnglish] = onTextChange.mock.lastCall as [string];

        rerender(<RichTextEditor isEditing value={outsideValue} onTextChange={onTextChange} />);
        await act(async () => {
            await new Promise((resolve) => setTimeout(resolve, EDIT_SETTLE_MS));
        });

        expect(editable).toHaveTextContent(/^deutsch$/);

        rerender(<RichTextEditor isEditing value={sentEnglish} onTextChange={onTextChange} />);
        await act(async () => {
            await new Promise((resolve) => setTimeout(resolve, EDIT_SETTLE_MS));
        });

        expect(editable).toHaveTextContent(/^english$/);
    });

    it('should send the last saved text again when it is typed back after an outside value replaced the text', async () => {
        const onTextChange = vi.fn<(value: string) => void>();
        const outsideValue = JSON.stringify([{ type: 'p', children: [{ text: 'OUT' }] }]);
        const { rerender } = render(<RichTextEditor isEditing value={PARAGRAPH} onTextChange={onTextChange} />);
        await enterViewport();
        const editable = await findEditable();
        await typeInto(editable, 'A');
        await blur(editable);
        const [sentA] = onTextChange.mock.lastCall as [string];

        rerender(<RichTextEditor isEditing value={outsideValue} onTextChange={onTextChange} />);
        await typeInto(editable, 'AB');
        await typeInto(editable, 'A');
        await blur(editable);

        expect(onTextChange).toHaveBeenCalledTimes(2);
        expect(onTextChange).toHaveBeenLastCalledWith(sentA);
    });

    it('should keep the first of the last 20 saved values as one the parent may hand back', async () => {
        const onTextChange = vi.fn<(value: string) => void>();
        const { rerender } = render(<RichTextEditor isEditing value={PARAGRAPH} onTextChange={onTextChange} />);
        await enterViewport();
        const editable = await findEditable();
        for (let save = 1; save <= SAVES_TO_REMEMBER; save++) {
            await typeInto(editable, `Save ${save}`);
            await blur(editable);
        }
        const [firstSent] = onTextChange.mock.calls[0];

        rerender(<RichTextEditor isEditing value={firstSent} onTextChange={onTextChange} />);
        await act(async () => {
            await new Promise((resolve) => setTimeout(resolve, EDIT_SETTLE_MS));
        });

        expect(editable).toHaveTextContent(/^Save 20$/);
    });

    it('should send a text again when the parent holds something other than the last save', async () => {
        const onTextChange = vi.fn<(value: string) => void>();
        const outsideValue = JSON.stringify([{ type: 'p', children: [{ text: 'OUT' }] }]);
        const { rerender } = render(<RichTextEditor isEditing value={PARAGRAPH} onTextChange={onTextChange} />);
        await enterViewport();
        const editable = await findEditable();
        await typeInto(editable, 'A');
        await blur(editable);
        const [sentA] = onTextChange.mock.lastCall as [string];
        rerender(<RichTextEditor isEditing value={sentA} onTextChange={onTextChange} />);

        await typeInto(editable, 'AB');
        rerender(<RichTextEditor isEditing value={outsideValue} onTextChange={onTextChange} />);
        await typeInto(editable, 'A');
        await blur(editable);

        expect(onTextChange).toHaveBeenCalledTimes(2);
        expect(onTextChange).toHaveBeenLastCalledWith(sentA);
    });

    it('should send a text again after the parent hands back an earlier save', async () => {
        const onTextChange = vi.fn<(value: string) => void>();
        const { rerender } = render(<RichTextEditor isEditing value={PARAGRAPH} onTextChange={onTextChange} />);
        await enterViewport();
        const editable = await findEditable();
        await typeInto(editable, 'A');
        await blur(editable);
        const [sentA] = onTextChange.mock.lastCall as [string];
        await typeInto(editable, 'AB');
        await blur(editable);
        const [sentAB] = onTextChange.mock.lastCall as [string];

        rerender(<RichTextEditor isEditing value={sentA} onTextChange={onTextChange} />);
        rerender(<RichTextEditor isEditing value={sentAB} onTextChange={onTextChange} />);
        rerender(<RichTextEditor isEditing value={sentA} onTextChange={onTextChange} />);
        await typeInto(editable, 'ABX');
        await typeInto(editable, 'AB');
        await blur(editable);

        expect(onTextChange).toHaveBeenCalledTimes(3);
        expect(onTextChange).toHaveBeenLastCalledWith(sentAB);
    });

    it('should not send when the typed text returns to the value the parent holds', async () => {
        const onTextChange = vi.fn<(value: string) => void>();
        const { rerender } = render(<RichTextEditor isEditing value={PARAGRAPH} onTextChange={onTextChange} />);
        await enterViewport();
        const editable = await findEditable();
        await typeInto(editable, 'A');
        await blur(editable);
        const [sentA] = onTextChange.mock.lastCall as [string];
        rerender(<RichTextEditor isEditing value={sentA} onTextChange={onTextChange} />);

        await typeInto(editable, 'AB');
        await typeInto(editable, 'A');
        await blur(editable);

        expect(onTextChange).toHaveBeenCalledTimes(1);
    });

    it('should render the columns layout with narrow-container collapse in edit mode', async () => {
        render(<RichTextEditor isEditing columns={4} gap="30px" value={PARAGRAPH} />);

        await enterViewport();

        const editor = await screen.findByTestId(RICH_TEXT_EDITOR_TEST_ID);
        await waitFor(() => {
            expect(editor.querySelector(EDITABLE_SELECTOR)).toBeInTheDocument();
        });

        expect(editor.querySelector(EDITABLE_SELECTOR)).toHaveClass('rte-columnBreak__fromMedium');
        expect(editor.querySelector(EDITABLE_SELECTOR)).toHaveStyle({
            '--rte-columns': '4',
            '--rte-column-gap': '30px',
        });
    });

    it('should show the column break when the columns change from one to two', async () => {
        const { rerender } = render(<RichTextEditor isEditing columns={1} value={ACTIVE_COLUMN_BREAK} />);
        await enterViewport();
        await findEditable();

        expect(screen.getByTestId(RICH_TEXT_EDITOR_TEST_ID).querySelector(COLUMN_BREAK_SELECTOR)).toBeNull();

        rerender(<RichTextEditor isEditing columns={2} value={ACTIVE_COLUMN_BREAK} />);
        await findEditable();

        expect(screen.getByTestId(RICH_TEXT_EDITOR_TEST_ID).querySelector(COLUMN_BREAK_SELECTOR)).not.toBeNull();
    });

    it('should remove the column break when the columns change from two to one', async () => {
        const { rerender } = render(<RichTextEditor isEditing columns={2} value={ACTIVE_COLUMN_BREAK} />);
        await enterViewport();
        await findEditable();

        expect(screen.getByTestId(RICH_TEXT_EDITOR_TEST_ID).querySelector(COLUMN_BREAK_SELECTOR)).not.toBeNull();

        rerender(<RichTextEditor isEditing columns={1} value={ACTIVE_COLUMN_BREAK} />);
        await findEditable();

        expect(screen.getByTestId(RICH_TEXT_EDITOR_TEST_ID).querySelector(COLUMN_BREAK_SELECTOR)).toBeNull();
    });

    it('should set the three-column setting on the editable when the columns change from two to three', async () => {
        const { rerender } = render(<RichTextEditor isEditing columns={2} value={ACTIVE_COLUMN_BREAK} />);
        await enterViewport();
        await findEditable();

        rerender(<RichTextEditor isEditing columns={3} value={ACTIVE_COLUMN_BREAK} />);

        await findEditable();

        expect(screen.getByTestId(RICH_TEXT_EDITOR_TEST_ID).style.getPropertyValue('--rte-columns')).toBe('3');
    });

    it('should keep focus in the editable when the columns change from one to two', async () => {
        const { rerender } = render(<RichTextEditor isEditing columns={1} value={ACTIVE_COLUMN_BREAK} />);
        await enterViewport();
        const editable = await findEditable();
        editable.focus();

        rerender(<RichTextEditor isEditing columns={2} value={ACTIVE_COLUMN_BREAK} />);

        expect(editable).toHaveFocus();
    });

    it('should keep a second edit made after a column change when the first save is handed back late', async () => {
        const onTextChange = vi.fn<(value: string) => void>();
        const editableOf = () =>
            screen.getByTestId(RICH_TEXT_EDITOR_TEST_ID).querySelector<HTMLElement>(EDITABLE_SELECTOR);
        const { rerender } = render(
            <RichTextEditor isEditing columns={1} value={PARAGRAPH} onTextChange={onTextChange} />,
        );
        await enterViewport();
        const editable = await findEditable();
        vi.useFakeTimers();

        await typeIntoWithFakeTimers(editable, 'First edit');
        await act(async () => {
            await vi.advanceTimersByTimeAsync(SAVE_DELAY_MS);
        });
        const [firstSave] = onTextChange.mock.lastCall as [string];
        rerender(<RichTextEditor isEditing columns={2} value={PARAGRAPH} onTextChange={onTextChange} />);

        await typeIntoWithFakeTimers(editable, 'Second edit');
        rerender(<RichTextEditor isEditing columns={2} value={firstSave} onTextChange={onTextChange} />);
        await act(async () => {
            await vi.advanceTimersByTimeAsync(SAVE_DELAY_MS);
        });

        expect(onTextChange).toHaveBeenCalledTimes(2);
        expect(onTextChange).toHaveBeenLastCalledWith(
            JSON.stringify([{ type: 'p', children: [{ text: 'Second edit' }] }]),
        );
        expect(editableOf()).toHaveTextContent('Second edit');
    });

    it('should keep the typed text of a document over the limit across a column change', async () => {
        const onTextChange = vi.fn();
        const value = nearLimitValue();
        const { rerender } = render(<RichTextEditor isEditing columns={1} value={value} onTextChange={onTextChange} />);
        await enterViewport();
        const editable = await findEditable();

        await typeInto(editable, OVER_LIMIT_TEXT);
        await blur(editable);
        rerender(<RichTextEditor isEditing columns={2} value={value} onTextChange={onTextChange} />);

        expect(editable).toHaveTextContent(OVER_LIMIT_TEXT);
        expect(screen.getByText(new RegExp(UNSAVED_MESSAGE_PART))).toBeInTheDocument();
        expect(onTextChange).not.toHaveBeenCalled();
    });

    it('should save a pending edit on the timer once when the columns change and not write it back after the value is handed back', async () => {
        const onTextChange = vi.fn<(value: string) => void>();
        const editableOf = () =>
            screen.getByTestId(RICH_TEXT_EDITOR_TEST_ID).querySelector<HTMLElement>(EDITABLE_SELECTOR);
        const { rerender } = render(
            <RichTextEditor isEditing columns={1} value={PARAGRAPH} onTextChange={onTextChange} />,
        );
        await enterViewport();
        const editable = await findEditable();
        vi.useFakeTimers();

        await typeIntoWithFakeTimers(editable, 'Hello world');
        rerender(<RichTextEditor isEditing columns={2} value={PARAGRAPH} onTextChange={onTextChange} />);

        expect(onTextChange).not.toHaveBeenCalled();

        await act(async () => {
            await vi.advanceTimersByTimeAsync(SAVE_DELAY_MS);
            editableOf()?.focus();
            editableOf()?.blur();
            await vi.advanceTimersByTimeAsync(0);
        });

        expect(onTextChange).toHaveBeenCalledOnce();
        expect(onTextChange).toHaveBeenCalledWith(JSON.stringify([{ type: 'p', children: [{ text: 'Hello world' }] }]));

        const [savedValue] = onTextChange.mock.lastCall as [string];
        rerender(<RichTextEditor isEditing columns={2} value={savedValue} onTextChange={onTextChange} />);
        await act(async () => {
            await vi.advanceTimersByTimeAsync(0);
        });

        expect(editableOf()).toHaveTextContent('Hello world');
    });

    it.each([
        ['getTitlePlugins', () => getTitlePlugins()],
        ['getDefaultPluginsWithLinkChooser', () => getDefaultPluginsWithLinkChooser(getAppBridgeBlockStub())],
    ])('should draw stored colour, subscript and superscript in the read only view with %s', (_name, createPlugins) => {
        render(<RichTextEditor isEditing={false} value={MARKED_TEXT} plugins={createPlugins()} />);

        expect(screen.getByText('word').closest('span')).toHaveStyle({ color: '#ff0000' });
        expect(screen.getByText('sub').closest('sub')).not.toBeNull();
        expect(screen.getByText('sup').closest('sup')).not.toBeNull();
    });

    it('should draw a stored subscript in the read only view when the host set already has the subscript plugin', () => {
        const plugins = [...getTitlePlugins(), subscriptPlugin()];
        render(<RichTextEditor isEditing={false} value={MARKED_TEXT} plugins={plugins} />);

        expect(screen.getByText('sub').closest('sub')).not.toBeNull();
    });

    it('should offer no colour, subscript or superscript control in the editor toolbar', async () => {
        const user = userEvent.setup();
        render(
            <RichTextEditor
                isEditing
                value={MARKED_TEXT}
                plugins={getDefaultPluginsWithLinkChooser(getAppBridgeBlockStub())}
            />,
        );
        await enterViewport();
        const editable = await findEditable();

        await user.click(editable);
        await user.keyboard('{Control>}a{/Control}');

        expect(screen.getByRole('toolbar')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /colou?r|subscript|superscript/i })).toBeNull();
    });

    it('should keep a stored colour, subscript and superscript in the saved value after an edit', async () => {
        const user = userEvent.setup();
        const onTextChange = vi.fn<(value: string) => void>();
        render(
            <RichTextEditor
                isEditing
                value={MARKED_TEXT}
                plugins={getDefaultPluginsWithLinkChooser(getAppBridgeBlockStub())}
                onTextChange={onTextChange}
            />,
        );
        await enterViewport();
        const editable = await findEditable();

        await user.click(editable);
        await user.keyboard('!');
        await blur(editable);

        const [savedValue] = onTextChange.mock.lastCall as [string];
        expect(savedValue).toContain('"color":');
        expect(savedValue).toContain('"subscript":true');
        expect(savedValue).toContain('"superscript":true');
    });

    it('should open a list in a title set as one editable paragraph per item without saving', async () => {
        const onTextChange = vi.fn<(value: string) => void>();
        render(
            <RichTextEditor isEditing value={BULLETED_ITEMS} plugins={getTitlePlugins()} onTextChange={onTextChange} />,
        );
        await enterViewport();
        const editable = await findEditable();
        const editor = screen.getByTestId(RICH_TEXT_EDITOR_TEST_ID);

        expect(editor.querySelector('[contenteditable="false"]')).toBeNull();
        expect([...editable.querySelectorAll('p')].map(({ textContent }) => textContent)).toEqual(['alpha', 'beta']);

        await blur(editable);

        expect(onTextChange).not.toHaveBeenCalled();
    });

    it('should keep every list item in the saved value after typing into the first item of a title set', async () => {
        const onTextChange = vi.fn<(value: string) => void>();
        render(
            <RichTextEditor isEditing value={BULLETED_ITEMS} plugins={getTitlePlugins()} onTextChange={onTextChange} />,
        );
        await enterViewport();
        const editable = await findEditable();

        await typeInto(editable, 'alpha edited');
        await blur(editable);

        expect(onTextChange).toHaveBeenCalledWith(
            JSON.stringify([
                { type: 'p', children: [{ text: 'alpha edited' }] },
                { type: 'p', children: [{ text: 'beta' }] },
            ]),
        );
    });

    it('should draw a bulleted list in a title set in the read only view', () => {
        render(<RichTextEditor isEditing={false} value={BULLETED_ITEMS} plugins={getTitlePlugins()} />);

        const items = screen.getByTestId(RTE_HTML_TEST_ID).querySelectorAll('ul li');

        expect([...items].map(({ textContent }) => textContent)).toEqual(['alpha', 'beta']);
    });

    it('should draw a numbered list in a title set in the read only view', () => {
        render(<RichTextEditor isEditing={false} value={NUMBERED_ITEMS} plugins={getTitlePlugins()} />);

        const items = screen.getByTestId(RTE_HTML_TEST_ID).querySelectorAll('ol li');

        expect([...items].map(({ textContent }) => textContent)).toEqual(['first']);
    });

    it('should draw a ticked to-do item in a title set as a checked checkbox in the read only view', () => {
        render(<RichTextEditor isEditing={false} value={TICKED_ITEMS} plugins={getTitlePlugins()} />);

        const view = screen.getByTestId(RTE_HTML_TEST_ID);

        expect(view.querySelector('.rte-checkList__item')).toHaveTextContent('Ticked task');
        expect(view.querySelector('input[type="checkbox"]')).toBeChecked();
    });

    it.each([
        ['bulleted', BULLETED_ITEMS, ['alpha', 'beta']],
        ['numbered', NUMBERED_ITEMS, ['first']],
        ['to-do', TICKED_ITEMS, ['Ticked task']],
    ])('should open a %s list in a title set as paragraphs in edit mode', async (_name, value, texts) => {
        render(<RichTextEditor isEditing value={value} plugins={getTitlePlugins()} />);
        await enterViewport();
        const editable = await findEditable();

        expect(editable.querySelector('ul, ol, input[type="checkbox"]')).toBeNull();
        expect([...editable.querySelectorAll('p')].map(({ textContent }) => textContent)).toEqual(texts);
    });

    it('should draw the host bulleted list look in the read only view instead of the package look', () => {
        const plugins = [...getTitlePlugins(), bulletListPlugin({ look: [{ color: HOST_BULLET_COLOR }] })];
        render(<RichTextEditor isEditing={false} value={BULLETED_ITEMS} plugins={plugins} />);

        const root = screen.getByTestId(RTE_HTML_TEST_ID).querySelector<HTMLElement>('.rte-document__document');

        expect(root?.style.getPropertyValue(BULLET_LEVEL_ONE_COLOR_VARIABLE)).toBe(HOST_BULLET_COLOR);
    });

    describe('typed text rewrites', () => {
        it.each([
            ['a — b', 'a -- b'],
            ['a —- b', 'a --- b'],
            ['wait…', 'wait...'],
            ['a ⇒ b', 'a => b'],
            ['a ⇐ b', 'a <= b'],
            ['a → b', 'a -> b'],
            ['x²', 'x^2'],
            ['H₂O', 'H~2O'],
            ['© ½', '(c) 1/2'],
            ['"quoted" it\'s', '"quoted" it\'s'],
            ['a != b', 'a != b'],
            ['a ←> b', 'a <-> b'],
            ['3x4', '3x4'],
            ['(sm) +/-', '(sm) +/-'],
            ['⅒', '1/10'],
            ['5°', '5^o'],
            ['x₊ y⁻', 'x~+ y^-'],
            ['⅞', '7/8'],
            ['a ⁹', 'a ^9'],
            ['a ₀', 'a ~0'],
            ['a » b', 'a >> b'],
            ['a « b', 'a << b'],
            ['™ ®', '(tm) (R)'],
        ])('should show %j after typing %j with getDefaultPluginsWithLinkChooser', async (expected, typed) => {
            const user = userEvent.setup();
            render(
                <RichTextEditor
                    isEditing
                    value={EMPTY_PARAGRAPH}
                    onTextChange={() => {}}
                    plugins={getDefaultPluginsWithLinkChooser(getAppBridgeBlockStub())}
                />,
            );

            await enterViewport();
            const editable = await findEditable();

            await user.click(editable);
            await user.keyboard(typed);

            expect(editable.textContent).toBe(expected);
        });
    });

    describe('default plugins', () => {
        it('should not make an in-progress to-do item with the default plugins', async () => {
            const user = userEvent.setup();
            render(<RichTextEditor isEditing value={EMPTY_PARAGRAPH} />);

            await enterViewport();
            const editable = await findEditable();

            await user.click(editable);
            await user.keyboard('[[~] ');

            expect(editable.querySelector(CHECK_ITEM_SELECTOR)).toBeNull();
            expect(editable.textContent).toBe('[~] ');
        });

        it('should not make an in-progress to-do item with the default link chooser plugins', async () => {
            const user = userEvent.setup();
            render(
                <RichTextEditor
                    isEditing
                    value={EMPTY_PARAGRAPH}
                    plugins={getDefaultPluginsWithLinkChooser(getAppBridgeBlockStub())}
                />,
            );

            await enterViewport();
            const editable = await findEditable();

            await user.click(editable);
            await user.keyboard('[[~] ');

            expect(editable.querySelector(CHECK_ITEM_SELECTOR)).toBeNull();
            expect(editable.textContent).toBe('[~] ');
        });

        it('should save a typed in-progress marker as text with the unwrapped default plugins', async () => {
            const user = userEvent.setup();
            const onTextChange = vi.fn<(value: string) => void>();
            render(
                <RichTextEditor
                    isEditing
                    value={EMPTY_PARAGRAPH}
                    plugins={defaultPlugins}
                    onTextChange={onTextChange}
                />,
            );

            await enterViewport();
            const editable = await findEditable();

            await user.click(editable);
            await user.keyboard('[[~] ');
            await blur(editable);

            expect(onTextChange).toHaveBeenCalledOnce();
            expect(onTextChange.mock.lastCall?.[0]).toContain('"text":"[~] "');
            expect(screen.queryByText(UNSAVED_MESSAGE_PART, { exact: false })).toBeNull();
        });

        it('should make a check item from "[] " with the default plugins', async () => {
            const user = userEvent.setup();
            render(<RichTextEditor isEditing value={EMPTY_PARAGRAPH} />);

            await enterViewport();
            const editable = await findEditable();

            await user.click(editable);
            await user.keyboard('[[] ');

            expect(editable.querySelector(CHECK_ITEM_SELECTOR)).not.toBeNull();
        });
    });

    it('should render the columns layout with narrow-container collapse in the read only view', async () => {
        render(<RichTextEditor isEditing={false} columns={2} gap="24px" value={PARAGRAPH} />);

        const content = await screen.findByTestId(RTE_HTML_TEST_ID);

        expect(content.firstElementChild).toHaveClass('rte-columnBreak__fromSmall');
        expect(content.firstElementChild).toHaveStyle({
            '--rte-columns': '2',
            '--rte-column-gap': '24px',
        });
    });

    it('should set the three-column setting in the read only view when the columns change from one to three', async () => {
        const { rerender } = render(<RichTextEditor isEditing={false} columns={1} value={ACTIVE_COLUMN_BREAK} />);

        rerender(<RichTextEditor isEditing={false} columns={3} value={ACTIVE_COLUMN_BREAK} />);

        const content = await screen.findByTestId(RTE_HTML_TEST_ID);
        const layout = content.querySelector<HTMLElement>(':scope > *');

        expect(layout?.style.getPropertyValue('--rte-columns')).toBe('3');
    });

    it('should draw a stored bulleted list in the read only view when the host set is wrapped by the legacy limits', () => {
        const plugins = withLegacyRichTextLimits([historyPlugin(), bulletListPlugin()]);
        render(<RichTextEditor isEditing={false} value={ONE_BULLET_ITEM} plugins={plugins} />);

        const items = screen.getByTestId(RTE_HTML_TEST_ID).querySelectorAll('ul li');

        expect([...items].map(({ textContent }) => textContent)).toEqual(['alpha']);
    });

    it('should draw a stored numbered list in the read only view when the host set is wrapped by the legacy limits', () => {
        const plugins = withLegacyRichTextLimits([historyPlugin(), numberedListPlugin()]);
        render(<RichTextEditor isEditing={false} value={NUMBERED_ITEMS} plugins={plugins} />);

        const items = screen.getByTestId(RTE_HTML_TEST_ID).querySelectorAll('ol li');

        expect([...items].map(({ textContent }) => textContent)).toEqual(['first']);
    });

    it('should draw a stored bulleted list in the read only view when the host set is wrapped by the legacy limits with a check list', () => {
        const plugins = withLegacyRichTextLimits([historyPlugin(), checkListPlugin()]);
        render(<RichTextEditor isEditing={false} value={BULLETED_ITEMS} plugins={plugins} />);

        const items = screen.getByTestId(RTE_HTML_TEST_ID).querySelectorAll('ul li');

        expect([...items].map(({ textContent }) => textContent)).toEqual(['alpha', 'beta']);
    });

    it('should draw the host bulleted list look declared under another plugin id in the read only view', () => {
        const plugins = [
            definePlugin({ id: 'my-bullets', content: bulletListContent({ look: [{ color: HOST_BULLET_COLOR }] }) }),
        ];
        render(<RichTextEditor isEditing={false} value={BULLETED_ITEMS} plugins={plugins} />);

        const root = screen.getByTestId(RTE_HTML_TEST_ID).querySelector<HTMLElement>('.rte-document__document');

        expect(root?.style.getPropertyValue(BULLET_LEVEL_ONE_COLOR_VARIABLE)).toBe(HOST_BULLET_COLOR);
    });

    it('should draw a stored centred paragraph in the read only view when the plugin set has no alignment', () => {
        const plugins = getTitlePlugins().filter(({ id }) => id !== alignPlugin().id);
        const value = JSON.stringify([{ type: 'p', align: 'center', children: [{ text: 'Centred text' }] }]);
        render(<RichTextEditor isEditing={false} value={value} plugins={plugins} />);

        expect(screen.getByText('Centred text').closest('p')).toHaveStyle({ textAlign: 'center' });
    });

    it('should draw a stored code mark as code in the read only view when the plugin set has no code', () => {
        const value = JSON.stringify([{ type: 'p', children: [{ text: 'Run ' }, { text: 'npm', code: true }] }]);
        render(<RichTextEditor isEditing={false} value={value} plugins={getTitlePlugins()} />);

        expect(screen.getByTestId(RTE_HTML_TEST_ID).querySelector('code')).toHaveTextContent('npm');
    });

    it('should pass the column gap to the column layout as a custom property in the read only view', async () => {
        render(<RichTextEditor isEditing={false} columns={2} gap="24px" value={PARAGRAPH} />);

        const content = await screen.findByTestId(RTE_HTML_TEST_ID);
        const layout = content.querySelector<HTMLElement>(':scope > *');

        expect(layout?.style.getPropertyValue(COLUMN_GAP_VARIABLE)).toBe('24px');
    });

    it('should draw the package link, bullet list and numbered list looks in the read only view of the guideline preset', () => {
        const plugins = getDefaultPluginsWithLinkChooser(getAppBridgeBlockStub());
        render(<RichTextEditor isEditing={false} value={PRESET_LOOKS_VALUE} plugins={plugins} />);

        const root = screen.getByTestId(RTE_HTML_TEST_ID).querySelector<HTMLElement>('.rte-document__document');

        expect(root?.style.getPropertyValue(LINK_COLOR_VARIABLE)).toBe(PACKAGE_LINK_COLOR);
        expect(root?.style.getPropertyValue(BULLET_LEVEL_ONE_COLOR_VARIABLE)).toBe(PACKAGE_BULLET_COLOR);
        expect(root?.style.getPropertyValue(NUMBERED_LEVEL_ONE_COLOR_VARIABLE)).toBe(PACKAGE_NUMBERED_COLOR);
    });

    it('should draw a stored centred paragraph in the read only view when the plugin set declares its own alignment attribute', () => {
        const ownAlignment = definePlugin({
            id: 'own-alignment',
            content: { kind: 'content', blockAttributes: { align: { style: (value) => ({ textAlign: value }) } } },
        });
        const plugins = [...getTitlePlugins().filter(({ id }) => id !== alignPlugin().id), ownAlignment];
        const value = JSON.stringify([{ type: 'p', align: 'center', children: [{ text: 'Centred text' }] }]);
        render(<RichTextEditor isEditing={false} value={value} plugins={plugins} />);

        expect(screen.getByText('Centred text').closest('p')).toHaveStyle({ textAlign: 'center' });
    });

    describe('column counts the legacy editor does not lay out', () => {
        it.each([Number.NaN, 0, -1, 2.5, 6])(
            'should render the stored text in edit mode when columns is %s',
            async (columns) => {
                render(<RichTextEditor isEditing columns={columns} value={PARAGRAPH} />);

                await enterViewport();

                const editable = await findEditable();

                expect(editable).toHaveTextContent('Hello there!');
            },
        );

        it.each([Number.NaN, 0, -1, 2.5, 6])(
            'should lay out one column in edit mode when columns is %s',
            async (columns) => {
                render(<RichTextEditor isEditing columns={columns} value={PARAGRAPH} />);

                await enterViewport();

                await findEditable();

                expect(screen.getByTestId(RICH_TEXT_EDITOR_TEST_ID).style.getPropertyValue(COLUMNS_VARIABLE)).toBe('1');
            },
        );

        it.each([Number.NaN, 0, -1, 2.5, 6])(
            'should lay out one column in view mode when columns is %s',
            async (columns) => {
                render(<RichTextEditor isEditing={false} columns={columns} value={PARAGRAPH} />);

                const content = await screen.findByTestId(RTE_HTML_TEST_ID);
                const layout = content.querySelector<HTMLElement>(':scope > *');

                expect(layout?.style.getPropertyValue(COLUMNS_VARIABLE)).toBe('1');
            },
        );

        it('should keep an active column break after typing and saving when columns is NaN', async () => {
            const onTextChange = vi.fn();
            render(
                <RichTextEditor
                    isEditing
                    columns={Number.NaN}
                    value={ACTIVE_COLUMN_BREAK}
                    onTextChange={onTextChange}
                />,
            );
            await enterViewport();
            const editable = await findEditable();

            await typeInto(editable, 'First column updated');
            await blur(editable);

            expect(onTextChange).toHaveBeenCalledWith(
                JSON.stringify([
                    {
                        type: 'p',
                        breakAfterColumn: 'active',
                        children: [{ text: 'First column updated' }],
                    },
                    { type: 'p', children: [{ text: 'Second column' }] },
                ]),
            );
        });
    });
});
