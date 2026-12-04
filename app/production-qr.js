import {labelName} from './label-match.js';

export const defaultProductionQr={enabled:false,print:true,method:'separator',separator:'|',length:4,orderFirst:true,partField:'position'};

export function validProductionQr(value){
  return value&&typeof value.enabled==='boolean'&&typeof value.print==='boolean'&&
    ['separator','fixed'].includes(value.method)&&typeof value.separator==='string'&&
    [...value.separator].length>=1&&[...value.separator].length<=8&&
    !/[\p{L}\p{N}\p{C}]/u.test(value.separator)&&!!value.separator.trim()&&
    Number.isInteger(value.length)&&value.length>=1&&value.length<=160&&
    typeof value.orderFirst==='boolean'&&['position','designation'].includes(value.partField);
}

export function productionOrder(value){
  if(typeof value!=='string'||value.length>80||/\p{C}/u.test(value))return null;
  return value.normalize('NFC').trim();
}

export function parseProductionQr(text,format){
  if(!format?.enabled||typeof text!=='string'||text.length>512||/\p{C}/u.test(text))return null;
  const value=text.normalize('NFC');
  const points=format.method==='fixed'?[...value]:null;
  const fields=points
    ?[points.slice(0,format.length).join(''),points.slice(format.length).join('')]
    :value.split(format.separator);
  if(fields.length!==2)return null;
  const [order,part]=format.orderFirst?fields:[fields[1],fields[0]];
  const orderNumber=productionOrder(order),partValue=part.trim();
  if(!orderNumber||partValue.length>160||!labelName(partValue))return null;
  return {order:orderNumber,part:partValue,field:format.partField};
}

const bazisField=field=>field==='designation'?'bazisDesignation':'bazisPosition';

export function productionQrMatches(target,parts){
  const value=labelName(target.part);
  return value?parts.filter(node=>labelName(node.userData?.[bazisField(target.field)])===value):[];
}

export function encodeProductionQr(node,{order,format}={}){
  if(!format?.enabled||!format.print)return null;
  const value=node?.userData?.[bazisField(format.partField)];
  const part=typeof value==='string'?value.normalize('NFC').trim():'';
  if(!part||!order)return null;
  const fields=format.orderFirst?[order,part]:[part,order];
  if(format.method==='fixed'&&[...fields[0]].length!==format.length)return null;
  const text=fields.join(format.method==='fixed'?'':format.separator);
  // Reserve the built-in prefix and require the saved template to read its own output.
  if(text.startsWith('MV1:'))return null;
  const parsed=parseProductionQr(text,format);
  return parsed?.order===order&&parsed.part===part?text:null;
}
