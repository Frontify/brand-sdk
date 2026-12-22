/* (c) Copyright Frontify Ltd., all rights reserved. */

import { createStore } from '@frontify/fondue/rte';

import { type RichTextButtonStyle } from '../../types';

export type FloatingButtonMode = '' | 'insert' | 'edit';

type FloatingButtonState = {
    openEditorId: null | string;
    mouseDown: boolean;
    updated: boolean;
    url: string;
    text: string;
    buttonStyle: RichTextButtonStyle;
    newTab: boolean;
    mode: FloatingButtonMode;
    isEditing: boolean;
};

// Plate types an editor id as `any`, so the store takes any value and compares ids as strings.
type FloatingButtonActions = {
    [Key in keyof FloatingButtonState]: (value: FloatingButtonState[Key]) => void;
} & {
    reset: () => void;
    show: (mode: FloatingButtonMode, editorId: unknown) => void;
    hide: () => void;
};

type FloatingButtonSelectors = {
    [Key in keyof FloatingButtonState]: () => FloatingButtonState[Key];
} & {
    isOpen: (editorId: unknown) => boolean;
};

const initialState: FloatingButtonState = {
    openEditorId: null,
    mouseDown: false,
    updated: false,
    url: '',
    text: '',
    buttonStyle: 'primary',
    newTab: false,
    mode: '',
    isEditing: false,
};

const floatingButtonStore = createStore('floatingButton')(initialState)
    .extendActions((set) => ({
        reset: () => {
            set.url('');
            set.text('');
            set.buttonStyle('primary');
            set.newTab(false);
            set.mode('');
            set.isEditing(false);
        },
    }))
    .extendActions((set): Pick<FloatingButtonActions, 'show' | 'hide'> => ({
        show: (mode, editorId) => {
            set.mode(mode);
            set.isEditing(false);
            set.openEditorId(String(editorId));
        },
        hide: () => {
            set.reset();
            set.openEditorId(null);
        },
    }))
    .extendSelectors((state): Pick<FloatingButtonSelectors, 'isOpen'> => ({
        isOpen: (editorId) => state.openEditorId === String(editorId),
    }));

// The explicit types keep the declaration build from referencing the store library's internal types.
export const floatingButtonActions: FloatingButtonActions = floatingButtonStore.set;
export const floatingButtonSelectors: FloatingButtonSelectors = floatingButtonStore.get;

// Unlike the selectors, these subscribe the calling component to the store.
export const useFloatingButtonMode = (): FloatingButtonMode => floatingButtonStore.useStore((state) => state.mode);
export const useIsFloatingButtonEditing = (): boolean => floatingButtonStore.useStore((state) => state.isEditing);
export const useIsFloatingButtonOpen = (editorId: unknown): boolean =>
    floatingButtonStore.useStore((state) => state.openEditorId === String(editorId));
