/* (c) Copyright Frontify Ltd., all rights reserved. */

export type LinkDestination = {
    /** Unique among the destinations of one response, across documents, pages and headings. */
    id: string;
    title: string;
    permanentLink: string;
};
