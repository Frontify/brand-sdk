/* (c) Copyright Frontify Ltd., all rights reserved. */

import { RichTextRenderer } from '@frontify/fondue/rich-text-editor';

import { type SerializedTextProps } from './types';

export const SerializedText = ({ stored, show = true, viewPlugins }: SerializedTextProps) => {
    if (!show) {
        return null;
    }

    return (
        <div className="tw-w-full tw-whitespace-pre-wrap rich-text-view" data-test-id="rte-content-html">
            <RichTextRenderer plugins={viewPlugins} value={stored.document} />
        </div>
    );
};
