import { mock } from 'node:test';
import * as scholarships from '../server/scholarships.js';
import { scholarshipFixtureTime } from './fixture.mjs';

// Set the scholarship clock only. Sessions and MongoDB TTLs still use real time.
mock.module(new URL('../server/scholarships.js', import.meta.url), {
  namedExports: {
    ...scholarships,
    getScholarshipDate: () => scholarships.getScholarshipDate(scholarshipFixtureTime),
  },
});
