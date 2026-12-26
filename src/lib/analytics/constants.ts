/** Thresholds shared by the dashboard analytics builders and their (client) charts. */

/** DepEd's passing mark: a topic whose latest score is below it is listed as one to review. */
export const WEAK_SCORE_THRESHOLD = 75;

/**
 * Fewest data points a tutor aggregate is shown for. Below this an "average" is one or two
 * learners' scores, which is noise rather than a trend, so the chart says "not enough data".
 */
export const MIN_SAMPLE = 3;
