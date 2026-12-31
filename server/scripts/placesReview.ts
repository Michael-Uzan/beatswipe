import { writeFileSync } from 'node:fs';

import { loadPlaces } from '../src/config/places/loadPlaces';
import { renderPlacesReview } from '../src/config/places/renderPlacesReview';

const REVIEW_PAGE = new URL('../../docs/places.md', import.meta.url);

writeFileSync(REVIEW_PAGE, renderPlacesReview(loadPlaces({ approvedOnly: false })));
console.log(`wrote ${REVIEW_PAGE.pathname}`);
