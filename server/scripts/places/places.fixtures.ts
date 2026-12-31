// Recorded OSRM replies, trimmed to a few steps.
export const HELSINKI_TALLINN = {
  code: 'Ok',
  routes: [
    {
      distance: 87433.9,
      legs: [
        {
          steps: [
            { mode: 'driving', distance: 8.3 },
            { mode: 'driving', distance: 250.7 },
            { mode: 'ferry', distance: 81540.9 },
            { mode: 'driving', distance: 0 },
          ],
        },
      ],
    },
  ],
};

export const BOSTON_PROVIDENCE = {
  code: 'Ok',
  routes: [
    {
      distance: 81118.8,
      legs: [
        {
          steps: [
            { mode: 'driving', distance: 74.3 },
            { mode: 'driving', distance: 76.3 },
            { mode: 'driving', distance: 0 },
          ],
        },
      ],
    },
  ],
};

export const NO_ROUTE = { code: 'NoRoute', message: 'Impossible route between points' };
