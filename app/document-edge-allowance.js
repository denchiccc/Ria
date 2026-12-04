// The BAZIS contour is the reference outline. ClipPanel controls the edge
// thickness deduction; Allowance is the material milled off before banding.
// Both apply to the individual assigned contour element in millimetres.
export function hasNativeBandSettings(band){
  return typeof band?.clip==='boolean'||Number.isFinite(band?.allowance);
}

export function bandBlankAmounts(band,settings){
  const native=settings.edgeSettingsMode==='model'&&hasNativeBandSettings(band);
  const clip=native&&settings.modelSubtractEdges!==false?band.clip===true:settings.subtractEdges===true;
  const deduction=clip?(Number.isFinite(band?.thickness)&&band.thickness>0?band.thickness:NaN):0;
  let allowance=0;
  if(native&&settings.modelJointing!==false){
    const value=band.allowance??0;
    allowance=Number.isFinite(value)&&value>=0?value:NaN;
  }else if(settings.jointing){
    allowance=Number.isFinite(settings.jointingAllowance)&&settings.jointingAllowance>0&&settings.jointingAllowance<=100?settings.jointingAllowance:NaN;
  }
  return {deduction,allowance,delta:allowance-deduction};
}

export function contourBandOffsets(butts,contour,settings){
  const offsets=new Map();
  for(const band of butts){
    if(!Number.isInteger(band?.element)||band.element<0||band.element>=contour.length)return null;
    const {delta}=bandBlankAmounts(band,settings);
    if(!Number.isFinite(delta)||offsets.has(band.element)&&Math.abs(offsets.get(band.element)-delta)>1e-8)return null;
    offsets.set(band.element,delta);
  }
  return offsets;
}
