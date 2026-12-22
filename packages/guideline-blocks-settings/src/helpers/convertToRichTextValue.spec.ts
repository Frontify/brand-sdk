/* (c) Copyright Frontify Ltd., all rights reserved. */

import { describe, expect, it } from 'vitest';

import { convertToRteValue } from './convertToRichTextValue';

describe('String converted to Richtext value', () => {
    it('should return rich text value with correct textStyle', () => {
        const text = 'with text';
        const result = convertToRteValue('p', text);
        expect(result).toBe('[{"type":"p","children":[{"text":"with text","textStyle":"p"}]}]');
    });

    it('should return rich text value with correct heading textStyle', () => {
        const text = 'Heading 1';
        const result = convertToRteValue('heading1', text);
        expect(result).toBe('[{"type":"heading1","children":[{"text":"Heading 1","textStyle":"heading1"}]}]');
    });

    it('should return rich text value with correct alignment', () => {
        const text = 'text';
        const result = convertToRteValue('p', text, 'center');
        expect(result).toBe('[{"type":"p","children":[{"text":"text","textStyle":"p"}],"align":"center"}]');
    });

    it('should return the value unchanged if it is already a rich text value', () => {
        const text =
            '[{"type":"heading1","children":[{"text":"Hoi","bold":true,"underline":true}]},{"type":"heading1","children":[{"bold":true,"underline":true,"text":" "}]},{"type":"heading1","children":[{"text":"With Text"}]},{"type":"custom2","children":[{"text":""}]}]';
        const result = convertToRteValue('p', text);
        expect(result).toBe(text);
    });
});
