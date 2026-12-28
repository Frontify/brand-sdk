/* (c) Copyright Frontify Ltd., all rights reserved. */

import { type RtePlugin, RichTextRenderer } from '@frontify/fondue/rich-text-editor';

import { type StoredRichText } from '../helpers/richTextValue';

type SerializedTextProps = {
    stored: StoredRichText;
    show: boolean;
    viewPlugins: readonly RtePlugin[];
};

export const SerializedText = ({ stored, show, viewPlugins }: SerializedTextProps) => {
    if (!show) {
        return null;
    }

    return (
        <div className="tw-w-full tw-whitespace-pre-wrap" data-test-id="rte-content-html">
            <RichTextRenderer plugins={viewPlugins} value={stored.document} />
        </div>
    );
};
