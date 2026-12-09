/**
 * Thin-content rules shared by pages and the sitemap. A page under its
 * threshold still renders (so links work) but is marked noindex and left out
 * of the sitemap; a page with no live tutors returns 404.
 */
export const MIN_TUTORS_FOR_LEVEL_PAGE = 3;
export const MIN_TUTORS_FOR_EXAM_TOWN_PAGE = 2;
export const MIN_TUTORS_FOR_MEDIUM_SUBJECT_PAGE = 2;
