import {documentLabel} from './document-locale.js';
import {mm} from './drawing-svg.js';

export function cuttingEdgeModeLabel(adjustment){
  const fromModel=adjustment.edgeSettingsMode==='model';
  const modelClip=fromModel&&adjustment.modelSubtractEdges;
  const modelJointing=fromModel&&adjustment.modelJointing;
  if(modelClip&&modelJointing)return documentLabel('Подрезка и прифуговка по торцам из БАЗИС');
  const clip=modelClip?documentLabel('Подрезка по торцам из БАЗИС'):
    adjustment.subtractEdges?documentLabel('Вычет кромки включён'):documentLabel('Вычет кромки выключен');
  const jointing=modelJointing?documentLabel('Прифуговка по торцам из БАЗИС'):
    adjustment.jointing?documentLabel('Прифуговка +')+mm(adjustment.jointingAllowance)+documentLabel(' мм на кромимую сторону'):documentLabel('Прифуговка выключена');
  return clip+' · '+jointing;
}
