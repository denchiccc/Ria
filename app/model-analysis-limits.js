// The API owns the overall deadline; geometry preparation is followed by a
// separate bounded checking stage. Keep browser cancellation later than API.
export const ANALYSIS_TIMEOUT_MS=300000;
export const ANALYSIS_CLIENT_TIMEOUT_MS=330000;
export const ANALYSIS_CHECKING_MS=180000;
