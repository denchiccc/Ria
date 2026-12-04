export const partLabelFormats = {
  full: {width:70, height:50, minWidth:40, minHeight:30},
  qr: {width:30, height:30, minWidth:20, minHeight:20},
};

export const DEFAULT_CUTTING_LABEL_FORMAT=Object.freeze({width:70,height:50,gap:3,media:'gapped',content:'info'});
export const CUTTING_LABEL_LIMITS=Object.freeze({width:[40,150],height:[30,150],gap:[0,20]});
