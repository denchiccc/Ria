const positive = value => Number.isFinite(value) && value > 0;

// Gaps are measured between finished part contours, in millimetres.
export function cncPartTooling(part, {toolDiameter, clearance = 0}) {
  const diameter = part.toolDiameter ?? toolDiameter;
  if (!positive(diameter)) throw new RangeError('Укажите положительный диаметр фрезы детали.');
  if (part.partGap != null && !positive(part.partGap)) {
    throw new RangeError('Укажите положительный зазор вокруг детали.');
  }
  const gap = Math.max(diameter, part.partGap ?? toolDiameter + clearance);
  const customized = part.toolDiameter != null || part.partGap != null;
  return {diameter, gap, edgeGap: customized ? gap : 0, alternateTool: diameter !== toolDiameter};
}
