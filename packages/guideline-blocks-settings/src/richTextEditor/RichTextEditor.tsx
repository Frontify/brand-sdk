/* (c) Copyright Frontify Ltd., all rights reserved. */

import {
    type RichTextEditorProps as FondueRichTextEditorProps,
    type RtePlugin,
    RichTextEditor as FondueRichTextEditor,
    withLegacyRichTextLimits,
} from '@frontify/fondue/rich-text-editor';
import { columnBreakPlugin, defaultPlugins } from '@frontify/fondue/rich-text-editor/plugins';
import { memo, useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';

import { useIsInViewport } from '../hooks/useIsInViewport';

import {
    type EditableDocument,
    type StoredRichText,
    type WrittenRichText,
    documentForColumns,
    readRichTextValue,
    writeRichTextValue,
} from './richTextValue';
import { SerializedText } from './SerializedText';
import { type RichTextEditorProps } from './types';
import { withViewContent } from './viewPlugins';

const EDITOR_TEST_ID = 'rich-text-editor';
const PLUGIN_ID_SEPARATOR = ',';
// Matches the legacy editor's save delay.
const SAVE_DELAY_MS = 500;
const REMEMBERED_SENT_VALUES = 20;
const UNSAVED_MESSAGE =
    'This text cannot be saved because it is too large or cannot be stored. Shorten it to save your changes.';
const UNSAVEABLE_ON_UNMOUNT_MESSAGE =
    'RichTextEditor: an unsaved edit was dropped because it cannot be stored as legacy rich text.';
const LOSSY_SAVE_MESSAGE = 'Rich text saved to the legacy format with losses';
const NORMALIZED_READ_MESSAGE = 'Rich text was normalized to open in the editor';

const pluginIdsOf = (plugins: readonly RtePlugin[]): string => plugins.map(({ id }) => id).join(PLUGIN_ID_SEPARATOR);

/**
 * Blocks rebuild their plugins every render. Keeps the previous plugin list while its ids hold, so the stored value
 * read with it is not converted again on every render.
 */
const useKeptWhileKeyHolds = <TValue,>(value: TValue, key: string): TValue => {
    const keptRef = useRef({ key, value });
    if (keptRef.current.key !== key) {
        keptRef.current = { key, value };
    }

    return keptRef.current.value;
};

type InternalRichTextEditorProps = Omit<RichTextEditorProps, 'isEditing'> & { isEnabled: boolean };

type EditableRichTextProps = Pick<
    RichTextEditorProps,
    'value' | 'columns' | 'placeholder' | 'onTextChange' | 'aria-label' | 'aria-labelledby'
> & {
    stored: StoredRichText;
    plugins: readonly RtePlugin[];
    showToolbar: boolean;
};

const isSentValue = (sentValues: readonly string[], value: string | undefined): boolean =>
    value !== undefined && sentValues.includes(value);

const getLatestSentOrStoredValue = (sentValues: readonly string[], value: string | undefined): string | undefined => {
    if (sentValues.length > 0) {
        return sentValues[sentValues.length - 1];
    }

    return value;
};

/** Whether the editor's latest edit reached `onTextChange`, is waiting for it, or cannot be stored. */
type SaveState = 'saved' | 'unsaved' | 'unsaveable';

const holdsUnsavedEdit = (saveState: SaveState): boolean => {
    switch (saveState) {
        case 'saved':
            return false;
        case 'unsaved':
        case 'unsaveable':
            return true;
    }
};

const statusOf = (saveState: SaveState): FondueRichTextEditorProps['status'] => {
    switch (saveState) {
        case 'saved':
        case 'unsaved':
            return 'neutral';
        case 'unsaveable':
            return 'error';
    }
};

type PendingFlushState = {
    value: RichTextEditorProps['value'];
    document: EditableDocument;
    stored: StoredRichText;
    columns: RichTextEditorProps['columns'];
    sentValues: string[];
    saveState: SaveState;
    onTextChange: RichTextEditorProps['onTextChange'];
};

type CommittedEdit = Pick<PendingFlushState, 'document' | 'sentValues' | 'saveState'>;

/**
 * The live editor. It holds the editing state, so leaving edit mode unmounts it, flushing any uncommitted edits and clearing the unsaved state.
 */
const EditableRichText = ({
    value,
    stored,
    columns,
    placeholder,
    plugins,
    showToolbar,
    onTextChange,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledby,
}: EditableRichTextProps) => {
    const [editorDocument, setEditorDocument] = useState(stored.document);
    const [renderedValue, setRenderedValue] = useState(value);
    const [renderedColumns, setRenderedColumns] = useState(columns);
    // Values this editor sent, newest last, so a late hand-back is not taken for an outside change.
    const [sentValues, setSentValues] = useState<string[]>([]);
    const [saveState, setSaveState] = useState<SaveState>('saved');
    const editorId = useId();
    const messageId = useId();
    const saveTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    const hasWarnedOfLossRef = useRef(false);
    const initialStoredRef = useRef(stored);
    const pendingFlushRef = useRef<PendingFlushState>({
        value,
        document: editorDocument,
        stored,
        columns,
        sentValues,
        saveState,
        onTextChange,
    });

    useEffect(() => {
        pendingFlushRef.current = {
            value,
            document: editorDocument,
            stored,
            columns,
            sentValues,
            saveState,
            onTextChange,
        };
    }, [value, editorDocument, stored, columns, sentValues, saveState, onTextChange]);

    if (renderedColumns !== columns) {
        setRenderedColumns(columns);
        setEditorDocument(documentForColumns(editorDocument, plugins, renderedColumns, columns));
    }

    if (renderedValue !== value) {
        setRenderedValue(value);

        // A parent may hand any sent value back late or twice, and typed text wins.
        if (!holdsUnsavedEdit(saveState) && !isSentValue(sentValues, value)) {
            setEditorDocument(stored.document);
            setSentValues([]);
        }
    }

    const writeLatest = (editedDocument: EditableDocument): WrittenRichText => {
        const pending = pendingFlushRef.current;
        const previous = getLatestSentOrStoredValue(pending.sentValues, pending.value);

        return writeRichTextValue(editedDocument, pending.columns, previous);
    };

    const warnOnFirstLossySave = () => {
        const { stored: readStored } = pendingFlushRef.current;
        if (readStored.read !== 'lossy' || hasWarnedOfLossRef.current) {
            return;
        }

        hasWarnedOfLossRef.current = true;
        console.warn(LOSSY_SAVE_MESSAGE, { code: readStored.loss.code });
    };

    const commitEdit = (next: CommittedEdit) => {
        pendingFlushRef.current = {
            ...pendingFlushRef.current,
            document: next.document,
            sentValues: next.sentValues,
            saveState: next.saveState,
        };
        setSentValues(next.sentValues);
        setSaveState(next.saveState);
    };

    const saveLatest = (editedDocument: EditableDocument) => {
        if (!holdsUnsavedEdit(pendingFlushRef.current.saveState)) {
            return;
        }

        const pending = pendingFlushRef.current;
        const written = writeLatest(editedDocument);

        switch (written.outcome) {
            case 'written':
                commitEdit({
                    document: editedDocument,
                    sentValues: [...pending.sentValues, written.value].slice(-REMEMBERED_SENT_VALUES),
                    saveState: 'saved',
                });
                warnOnFirstLossySave();
                pending.onTextChange?.(written.value);
                return;
            case 'unchanged':
                commitEdit({ document: editedDocument, sentValues: pending.sentValues, saveState: 'saved' });
                return;
            case 'not-reversible':
                commitEdit({ document: editedDocument, sentValues: pending.sentValues, saveState: 'unsaveable' });
                return;
        }
    };

    const handleBlur = (editedDocument: EditableDocument) => {
        clearTimeout(saveTimerRef.current);

        saveLatest(editedDocument);
    };

    const handleValueChange = (editedDocument: EditableDocument) => {
        commitEdit({
            document: editedDocument,
            sentValues: pendingFlushRef.current.sentValues,
            saveState: 'unsaved',
        });
        setEditorDocument(editedDocument);

        clearTimeout(saveTimerRef.current);
        saveTimerRef.current = setTimeout(() => {
            saveLatest(pendingFlushRef.current.document);
        }, SAVE_DELAY_MS);
    };

    useEffect(() => {
        const initial = initialStoredRef.current;
        if (initial.read === 'normalized') {
            console.warn(NORMALIZED_READ_MESSAGE, { codes: initial.normalized });
        }
    }, []);

    const shouldWarnBeforePageLeave = holdsUnsavedEdit(saveState);

    useEffect(() => {
        const unloadHandler = (event: BeforeUnloadEvent) => {
            event.preventDefault();
            event.returnValue = 'Unprocessed changes';
        };

        if (shouldWarnBeforePageLeave) {
            window.addEventListener('beforeunload', unloadHandler);
        }

        return () => window.removeEventListener('beforeunload', unloadHandler);
    }, [shouldWarnBeforePageLeave]);

    useEffect(
        () => () => {
            clearTimeout(saveTimerRef.current);

            const pending = pendingFlushRef.current;

            if (!holdsUnsavedEdit(pending.saveState)) {
                return;
            }

            pendingFlushRef.current = { ...pending, saveState: 'saved' };

            const written = writeLatest(pending.document);

            switch (written.outcome) {
                case 'written':
                    warnOnFirstLossySave();
                    pending.onTextChange?.(written.value);
                    return;
                case 'unchanged':
                    return;
                case 'not-reversible':
                    console.error(UNSAVEABLE_ON_UNMOUNT_MESSAGE, written.diagnostics);
                    return;
            }
        },
        [],
    );

    const status = statusOf(saveState);

    return (
        <>
            <FondueRichTextEditor
                id={editorId}
                value={editorDocument}
                placeholder={placeholder}
                plugins={plugins}
                toolbarPlacement="floating"
                status={status}
                showEditor={showToolbar}
                onChange={handleValueChange}
                onBlur={handleBlur}
                aria-label={ariaLabel}
                aria-labelledby={ariaLabelledby}
                aria-errormessage={messageId}
                data-test-id={EDITOR_TEST_ID}
            />
            {status === 'error' ? (
                <p id={messageId} className="tw-text-error tw-mt-1 tw-text-small">
                    {UNSAVED_MESSAGE}
                </p>
            ) : null}
        </>
    );
};

const InternalRichTextEditor = memo(
    ({
        isEnabled,
        value,
        columns,
        gap,
        placeholder,
        plugins = defaultPlugins,
        onTextChange,
        showSerializedText,
        showToolbar = true,
        'aria-label': ariaLabel,
        'aria-labelledby': ariaLabelledby,
    }: InternalRichTextEditorProps) => {
        const basePlugins = useMemo(() => {
            if (columns === undefined) {
                return plugins;
            }

            return [...plugins, columnBreakPlugin({ columns, gap, collapse: true })];
        }, [plugins, columns, gap]);

        // Storage is legacy JSON, so only the editor drops what legacy cannot store; view draws all of it.
        const editorPlugins = useMemo(() => withLegacyRichTextLimits(basePlugins), [basePlugins]);
        const viewPlugins = useMemo(() => withViewContent(basePlugins), [basePlugins]);

        const stableEditorPlugins = useKeptWhileKeyHolds(editorPlugins, pluginIdsOf(editorPlugins));
        const stableViewPlugins = useKeptWhileKeyHolds(viewPlugins, pluginIdsOf(viewPlugins));
        const stored = useMemo((): StoredRichText => {
            if (isEnabled) {
                return readRichTextValue(value, stableEditorPlugins, columns);
            }

            return readRichTextValue(value, stableViewPlugins, columns);
        }, [value, isEnabled, stableEditorPlugins, stableViewPlugins, columns]);

        if (isEnabled) {
            return (
                <EditableRichText
                    value={value}
                    stored={stored}
                    columns={columns}
                    placeholder={placeholder}
                    plugins={editorPlugins}
                    showToolbar={showToolbar}
                    onTextChange={onTextChange}
                    aria-label={ariaLabel}
                    aria-labelledby={ariaLabelledby}
                />
            );
        }

        return <SerializedText stored={stored} show={showSerializedText} viewPlugins={viewPlugins} />;
    },
);
InternalRichTextEditor.displayName = 'InternalRichTextEditor';

export const RichTextEditor = (props: RichTextEditorProps) => {
    const ref = useRef<HTMLDivElement>(null);
    const [hasEnteredViewport, setHasEnteredViewport] = useState(false);

    const { isEditing, ...internalRteProps } = props;

    const onViewportVisibilityChange = useCallback((isInViewport: boolean) => {
        if (isInViewport) {
            setHasEnteredViewport(true);
        }
    }, []);

    useIsInViewport({ ref, disabled: !isEditing, onChange: onViewportVisibilityChange });

    useEffect(() => {
        if (!isEditing) {
            // oxlint-disable-next-line @eslint-react/set-state-in-effect
            setHasEnteredViewport(false);
        }
    }, [isEditing]);

    return (
        <div data-test-id="rich-text-editor-container" className="tw-block tw-w-full tw-@container" ref={ref}>
            <InternalRichTextEditor {...internalRteProps} isEnabled={isEditing && hasEnteredViewport} />
        </div>
    );
};
