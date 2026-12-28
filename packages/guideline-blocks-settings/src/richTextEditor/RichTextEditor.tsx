/* (c) Copyright Frontify Ltd., all rights reserved. */

import { type RtePlugin, withLegacyRichTextLimits } from '@frontify/fondue/rich-text-editor';
import { columnBreakPlugin, defaultPlugins } from '@frontify/fondue/rich-text-editor/plugins';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { useIsInViewport } from '../hooks/useIsInViewport';

import { EditableRichText, type RememberSentValue } from './components/EditableRichText';
import { SerializedText } from './components/SerializedText';
import { type StoredRichText, readRichTextValue } from './helpers/richTextValue';
import { withViewContent } from './plugins/viewPlugins';
import { type RichTextEditorProps } from './types';

const PLUGIN_ID_SEPARATOR = ',';
const REMEMBERED_SENT_VALUES = 20;
const LEGACY_MAX_COLUMNS = 5;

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

/** The legacy editor lays out one to five columns and draws any other count as one. */
const toColumnCount = (columns: number | undefined): number | undefined => {
    if (columns === undefined) {
        return undefined;
    }

    if (Number.isInteger(columns) && columns >= 1 && columns <= LEGACY_MAX_COLUMNS) {
        return columns;
    }

    return 1;
};

type InternalRichTextEditorProps = Omit<RichTextEditorProps, 'isEditing'> & {
    isEnabled: boolean;
    sentValues: readonly string[];
    rememberSentValue: RememberSentValue;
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
        sentValues,
        rememberSentValue,
        showSerializedText = true,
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
                    sentValues={sentValues}
                    rememberSentValue={rememberSentValue}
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
    // Kept above the live editor, so a value sent before edit mode closed is still recognised when it comes back.
    const [sentValues, setSentValues] = useState<string[]>([]);

    const { isEditing, ...rawInternalRteProps } = props;
    const internalRteProps = { ...rawInternalRteProps, columns: toColumnCount(rawInternalRteProps.columns) };

    const rememberSentValue = useCallback((sent: string) => {
        setSentValues((previous) => [...previous, sent].slice(-REMEMBERED_SENT_VALUES));
    }, []);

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
            <InternalRichTextEditor
                {...internalRteProps}
                isEnabled={isEditing && hasEnteredViewport}
                sentValues={sentValues}
                rememberSentValue={rememberSentValue}
            />
        </div>
    );
};
