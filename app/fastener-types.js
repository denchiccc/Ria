// BAZIS TParamFastType: 5 = pftHole, 6 = pftBlindHole.
// A record can carry a screw's name/article for the bill of materials while
// storing only its drilling. Type 7 is pftLCorner, not a drilling operation.
export const isDrillingType = type => type === 5 || type === 6;
