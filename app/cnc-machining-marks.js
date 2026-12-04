const marks={
  eccentric:['ЭК','EC','Эксцентрики','Cam locks','#713810',34],
  confirmat:['КФ','CF','Конфирматы','Confirmat screws','#144b97',174],
  hinge:['ПТ','HG','Петли','Hinges','#6d256f',214],
  slide:['НП','DR','Направляющие','Drawer slides','#006443',94],
  support:['ПД','SP','Полкодержатели','Shelf supports','#785500',44],
  dowel:['ШК','DW','Шканты','Dowels','#283d76',194],
  bracket:['УГ','BR','Уголки','Brackets','#851f42',234],
  screw:['СМ','SC','Саморезы и шурупы','Wood screws','#2f5225',104],
  bolt:['ВБ','BL','Винты и болты','Bolts and screws','#4a3e38',8],
  tie:['СТ','CN','Стяжки','Connectors','#004e59',134],
  hole:['ОТ','HO','Отверстия без типа крепежа','Holes without a fastener type','#282828',7],
  groove:['ФР','ML','Фрезеровка','Milling','#714000',44],
};

export function cncMachiningMark(type){
  const [ruCode,enCode,ru,en,color,aci]=Object.hasOwn(marks,type)?marks[type]:marks.hole;
  return {ruCode,enCode,ru,en,color,aci};
}

export function cncMachiningCaption(type,say){
  const {ruCode,enCode,ru,en}=cncMachiningMark(type);
  return say(ruCode,enCode)+' · '+say(ru,en);
}

export const cncFaceSuffix=(topFace,backOperations)=>(topFace==='B'?' · B':'')+(backOperations?' *':'');
