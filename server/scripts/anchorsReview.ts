import { writeFileSync } from 'node:fs';

import { loadAnchors } from '../src/config/anchors/loadAnchors';
import { renderAnchorsReview } from '../src/config/anchors/renderAnchorsReview';

const REVIEW_PAGE = new URL('../../docs/anchors.md', import.meta.url);

writeFileSync(REVIEW_PAGE, renderAnchorsReview(loadAnchors({ approvedOnly: false })));
console.log(`wrote ${REVIEW_PAGE.pathname}`);
