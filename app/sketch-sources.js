// The file picker, account library and editor must agree about eligible sources.
export const sketchFileTypes = '.sto,.~sto,.meb,.b3d,.fr3d';

export function sketchSourceType(filename = '') {
  if (/\.(?:b3d|fr3d)$/i.test(filename)) return 'b3d';
  if (/\.(?:~?sto|meb)$/i.test(filename)) return 'pro100';
  return null;
}

export function isBazisSketchModel(model) {
  if (!model) return false;
  return model.source_format ? model.source_format === 'bazis' : sketchSourceType(model.source_filename) === 'b3d';
}

export function canUseSketchSource(model) {
  return !!sketchSourceType(model.filename) &&
    (model.isOwn || (model.canDownload === true && model.canCreateDrawings !== false));
}
