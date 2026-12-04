import {getLanguage} from './site-locale.js';
import {documentLabel,documentMessage} from './document-locale.js';
import {wrapDocumentText} from './document-pages.js';

const BLACK='#000000',GRAY='#c0c0c0';
// Original static lettering extracted from the supplied production form. Only
// the three field labels are included; customer names and order data are not.
const LABELS=[{"role":"quantity","bbox":[461.2799835,827.8799555,524.5199835,837.2399555000001],"image":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAg8AAABOCAYAAACnvvVCAAAFAUlEQVR4nO3dyY4iORAAUBLV//9yjhipRuqegmKxHYvfu/ShS5DhLSLtBI7zPC83x3Gc53kel8Wi3hcAfspJt3/lpcdumfu/xvq2otEi3hMAHuWin8hP/3d9puFWyHIdAOzh2bxz+zs56k/XSwCdAECkd/KQ3BVYPGh8ACJ9kofksMCdh584UwJgNsl/jK9Lgk5TOAAQ6ac8dC9nHT4luG7nQbUHQKRXb2Dd2CY+ttA5AGTNQXJUYPHguAKAHY40djG9eNi9gQGgm7BjC1tBAFDT1OLBcQUA9DOteHBcAUAH8lmCYwvHFQBUd27+Y45TigfHFQB0YNdhUfGgcACgA4VD4i+JAoBKhcO5+ZHF8OLBrgMA1SkcFhYPCgcAqlM4JPxVTQCo+HyDo4oJOw92HQCoSuEQsPPQrXB49+naSvGOeIJ4dby3a575nt9tIq65usyv0U/hz44v06cGKvZl5eLimDTnbv95ftIQHYqHkRMre9wVY/37mke/7+zX3y2u366j6vyanYBnxZapcIjuy6p9mHHOfXRsoXD4uU2yTtbRVsQZ0ZbiytuWUfOr6pzOfN0d18ojQUyr5tzbxYPC4b32gV10mV/msvatMmaOhXNu2y+J6np3Wel66KvLWOsSR3bauV5Ou+666wDUNnuxXJnQrJ39HM0Lz68dC4cZMdx7zdmfEvjUiIdjYaf5lXk+P2N0P7z6epn6ssv4PALm3LbHFn/7tIOrLygwU7X51eEmKauMbVhtfGaI6brbhJp591ypHWCGzvMr+v076diWZ4OPQr8S09PFQ+ct644Deaf+I7cd5hd1dRyf54KYriMSj8T0uNOytk/HSUNvxmwfldbKncfneaefPPMAlFY94dDb0XR8XncNHACYUDy8UjgoMgBgD28dW3Q81+lMYQfAkuLhnY9lSlJ1KAABGFo8PFMESD4AsKeXji2eKRjsPgBAb9dPCge7DwCwH9/z0JydIABCiodRv5pGDnaMAJhaPPyWaCQiANjLtGMLuw9gzgAbFg/P7irYfYDX3Jszim6gdPEwoiCwEMbS/jXpNyC7r1EvdCs2LHr52SXK49Gc6TSXOsUCPNh5kGAAgLDveXDXAfcp1IHL7sWDhRDMm9WsO9D0GybtPqynzeslQEkQ2O6ByW8enMxLctqrj7IUkMYd9OO3LQCAnMVDlrsgACBh8WCbEgD6WnpsYfdBOwNQ37Tiwe5DLvoDgLIPTNp9AIDaphYP7nYBoB8f1QQA8hcPji60LQB1TS8eHF3E0wcAtDi2sPsAADUtKR7c+QJAHx6YBADqFA+OLrQnQGfnwF/K3bJ46NqAzxREkbHv0u4A0Y6GPwB5L6eFH1t0bGwA6Gxp8ZD1LlgBU4v+qqVLf3WJgzn9eiQaHyuuJXznYXWj3ytgRlxDpsHTxcz+Yrwu/dUlDvr36xmU074uAYFm7ajv63plh+S3WFbttmRt02z9RZwu/dUlDvqs/xExLS8eMvitgOmSiKMH7ii79FcXq/tr1jjvEgf915MzIKYUxxYRHbZioloMtOWujH0y67j+n4tjuu68sMy8jiwxdqJNMeaosJ6cQev/ypiuuy/IM+LfpU0j4ux4x7BKxJ1Qh7bsEkcFHe7Wz+Cxsiqm26T448hgZeBR7zvr6CQ6hhXtmanPZh11Rcc1kv6a26YVxtzoMZD99UZcR5d145gY07/FAwDA5Un/AH6qeeghDxyHAAAAAElFTkSuQmCC"},{"role":"position","bbox":[461.2799835,811.68000725,505.19998200000003,822.48000725],"image":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAW4AAABaCAYAAACYPryAAAAD80lEQVR4nO3d3W6cMBAG0BD1/V/Z1aaKFFX7wxKP7fGcc1H1IlkzBn9rIJijtfZxcxzHv/9M0Fo7ZrUNkM1xC+6Zof2TAAd47XOV0AbgnM+TPwfAIgQ3QDKCGyCZP7NuErq2DnCNGTdAMoIbIBnBDZCM4AZIRnADJCO4AZIR3ADJCG6AZAQ3QDKCGyAZwQ2QjOAGSEZwAyQjuAGSEdwAO6zHXdnVdcKzvOj4nfpWqum23ZHb890vM2oe0XZ0/71j530Z/d6B75pu/7RVXqQwq6N7du4KB0tEfTPr+n/7e29L9OfPbntmfaO35Vig1uiXxNxqKn+ppHcn3z5vlbf79NyWWXXt3OaIdlY5Fnffl6P3aengjuzk2QMmqv3ZdcGqRo6NssG982wnul3hDXPHRNng3tVOp/nAfSX/quRR6PzmRsajz1zpbv6V7XgW0CvVBjvlyavPN+Pu1MkrBNizkL26fSvUBdm04HFTLrgjT/FXDbnILyWXTKjsmHTJsFxwZwrclegjWGesCO4BO23Ut/K9tgUu7KfkzcmdCWrYnxk3QDKCGyAZwQ2QjOAGSEZwAyQjuAGSEdwAyQhugGQEN0AyghsgGcHNKVYBhHXGiuDmVweitVGorD1YCTA6vAU3Kd5YD9kcgWPH6oAF9TqgzLbh42scPHt1YUQfmXEXI7QhP8FdiNCGGKPPPgV3IZFvnYbq2sDwFtxcIrzhfniPCHA3J4s5e1CdCebbz7hBCdffPXtm/Nz7PTNups4coIKj8+VFwc1TwhvWG1uCm18dYK51w3MRY0Rwc4qZN6wzngQ3QBBPTgJsoHW46W/GDRAg8v6P4AZIdq9IcAN0Zj1ugA20jg+0mXEDdOTVZQAbaJ2XjzDjBuhk1JPEVgfc8GDxlCOsI2I8mnF3dnXpxp7tWT8Exhs57gQ3p/gymLdmM3m1oEmb4N50sPSs6dlnzbgss+P+qmqXfXkMrqNccD8Kmh4dP+MgjF5ydfbAitxfq9q1tmr7sgVOatycvHMAvdPhrw662TcKf25fz9eWvfN5K+2v1dy2/dl9isy1vSNzvceEL56Swf1osGSdAbyqJ2tdu+6vd0TUNvOvkKrsyxbcp+UulYw8WEcPiFFtVWivUm2jw3J2vT3N+qIpG9zRB9CMg3PUl9GsgbfTgK9UW7V624DaPnfuwDMi6p/Zp1HBuspb33c7U1qh3Vl23pfhl5taa5duYPUwq92o054VaqhQU/Rp6go1V7t8kXlfHgNy7P82voIbqGP00730V/oaN0BGghsgGcENkIzgBkhGcAMkI7gBkhHcAMkIboBkBDcU5+GbfAQ3FCOo8/PIO0AyZtwAH7n8BZcDMNdqQJgOAAAAAElFTkSuQmCC"},{"role":"order","bbox":[467.16000375,795.35996675,498.72000525,804.71996675],"image":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAQcAAABOCAYAAAAti9O3AAAEAUlEQVR4nO3d3c7bIBBF0WDl/V+ZypVSpYlNDIaZA7PXVXvxOQbMAfybcs6PFiml0z/MOaemjQKQkWrCoRQIJYQFsGg4tIbCJ0ICWCQceoXCOwICmMNmGQwjtwvAIBxGd2ACAphwWXGl415dGvzaFksMYMJlxVlnrunQdH5gkZnD2Ujfo5OP3DYA55nDHWchwPkHQDwcGNkBXJ459J7ys4QA5mG2rChhaQEIh8PnqD5qlGf2AMzh+f4fOi4AqWUFAD2EA4BDhAOAQ4QDgEOEA4BDhAOAQ4QDgN/3OUTX+05N7/tG9vKM3geL32ixWlv2LO/l97G0vpq+d0G8Kn/0rdsq5eq9H6O332LVthxZ3lKZQi8rVn2mw+M1f9516f371mXtVd7StsKGg9XBFOmg9RKpLZPhi5/Nw2HlCo5A7b0fkdoyGc8IJWYOams5HIvUEdV4zI6e0Q6u0SOfQhlHUPw2Km3ZXv+l9nxdgZKYOXhj5jJfMMyyP6r1f+Xvtkhr1VVH9YgdkbZ83K7/0t/v9btFCYYzCvugTLntZtgndW73OfS8Hgt7tJ1uB7YIwqfXwULKa5vpPEME2aHOL88cCIY4CAbszK9WMOpoIxhQFQ6sPUGox7NZHxgEja6ZrkxAaFlBQKyN0MatqxW1AXHlFs2a7WEMzjPA/IQknV8fwQC3qxV7QJyFBFNZXQQ7zC5lEhB6OAGJEp7KDIpZG6TCgamqBs4z4MqxIDFzYBTTqGvCO5b041jg9ulACGHUPC3NR23wD/eezC11emr6NYOUWFZgPGYNa0udg2FHOGDIQYa5g2FHOATGvSdryIPenE44BMWVCUh9twJ6wbD/++zblwTIPC5/OfvCEoTvVgRFh48tF551+sSyApx7CCgrfdQG2gcEM4p4ssJHbeCvtfNzaXNtbh+1wVy4tIl3hAOAQ4QD/sPsAV/hwNoSwFc4vIKBgMCO2QP+hsNnIBAQKAUE4uCcA6oweMRBOOAUs4fYNuvR4WjbHIRzYfYQw0bHRAknJ/3f9Xj1nY9my4oRO7P6iLN6+SJJzm159hi9eThYjA58XWlezB7Wdeu7FT0CwjuFZ903JTMsPyO0ZTIYsL++W/Hr8c3WH1f6iMrIEbC0jZUPWq+yrd6WeUB/rN3Gs3VjdxtHbSR67XfNftU00gqvXTt7pZyaCG2Z3va35yvi3re3l7JpA3coVayH0eUfeblY7dxRxLYc7fSjNqML6x0MCvvgfUDPXHfR2jI7Lr23uy+hbP3hlY2qP2UzB556W2aD3z8q59eywuprOqse1F8V7HBHqMVvXj0HZWnFtrQuY1U43NkphQPGqtJrzi5b1EvLCSvF32ixWltal7E6HAA8QvkDjNjW0c2v81wAAAAASUVORK5CYII="}];
const MODEL_IMAGE='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAXQAAABsCAYAAAB6kUkRAAAEZ0lEQVR4nO3d227bOhAF0NDo//8yC5/TAOkliKzoMrO51lPRAjY5ojanlACPOefb0xjj/z/8Muccb+FWnDO91qY1mW0cfJ3HM9D/DLZ3yYtpxTnTc11ak3nGSfnz2POlyVacM7XXnjWZZZyYMY8VF8uKcwbys+lx9hdUkzYfgM2B/iQEAUICPYWNCUi2OdCFIUBty3ToNiQg3WOFUOw6boBTO3ThCFBT/JGLDQhYxa5AF5IA9UR36DYeYCWP1LCsPj6AUh260ASoI/LIxUYDrOiRFp7VxgNwlcgOHWBFXwb6ll/QqNIVbxmHX38Blu7QO4U6wKpijlx058DqNgd65S5dmAO82KFXDnWA1bU/ctGdA+wM9G5durdagFW07tArbRwALQO9QpfuqAXgoA69QqgD0PzIRXcOcHCg39GlC3OAf/vxyd/T1BXHXKu8OeTIsE8tV1mTpwf6s5BfXaznvx9RcN3592pz9Hel3kSCvF8tP37PDF2Xl3XoV4Y6f9f1rpqkBbsgz6jlCFuXkQ9Fdef7arLSOFafQxVVajmKjKNloJ/5gFSYH1fLVcazytirqVbLUWw8rTp076avvUirjittzFVVreUoOq4lj1x056/X407Vx9d1rNVVr+UoPr6yry1e/YB0xQcfr7jq7aIVnL3W1Jno99At8H31ODp4Pn7eljF0eKPprlomqlDLlHVZ8sjliLN0Ry3n1f470m+IVed6Nuuy+Rm6B6THqrTBdb+2lWrZXaVazubrMvahaKVF0sXV9Uiuf/LcrmZdBgX6nh1TmAMEdej06CgTO9nEOd3FugwM9Fe6dN05QPEO3cMKgPO1OnLx32GAAoH+3TAW5gCFOnShDLD4kYuNAKBgoL8azsIcIKhDB6BooG/tunXnAA06dGENsMiRi8AHaBTon4W2MAdo2KH/Gd7CHKDxT9AJcYCADh2AYwh0gBACHSCEQAcIIdABQgh0gBAlXlsE8mz5jWCOpUMHCCHQAUIIdIAQAh0ghEAHCCHQAUJ4bRFYwnzxB+o7EujAKVYI0GocuQCEEOgAIQQ6QAiBDhBCoAOEEOgAIQQ6QAiBDhBCoAOEEOgAIQQ6QAiBDhBCoAOEEOgAIQQ6QAiBDhBCoAOEEOgAIQQ6QAiBzm5jjKl8UIdADyBY1bIi6/J6Ah0ghEAPcXU3lNx9Jc/tamr5tznneDupZgI9ZBFcefNs+Z4t471LpVp2p5bn2Lv+BHqYs4NopaBbaa5nU8t9G+GrdXt+6Ozaae31VZEqz7nDjVG5ft1q2aWm1Ws5C9bvqJp9nJsOHYg3dnS7XTaZj3MT6M1U7DQ6ja/rWKvrUssRGurvBHpDVW+equNKG3NVanl/py7Qm6p281Qbzypjr0Yt763bwwXoq8q1qzKO1edQhVreV7cx5/z0XCn5wqTN+Y6zwa616nbO2rnW1Wo5m9RxT92ec/sv0P/1IV0m/l2Jcz7zJkqpUadASqn53bWcDeu4tWbvc/st0AF4a+sniIJkGQpPCxQAAAAASUVORK5CYII=';
const clean=value=>String(value??'').replace(/\s+/gu,' ').trim();
function stampReference(book,value,field){
  const page=book.current,records=book.productionStampOverflowRecords??=[];
  let record=records.find(item=>item.field===field&&item.value===String(value??''));
  if(!record){record={id:'Р'+(records.length+1),field,value:String(value??''),references:[]};records.push(record);}
  if(!page.productionStampDetails&&!record.references.some(item=>item.page===page))record.references.push({page,title:page.title,moduleNumber:page.moduleNumber||'',position:page.productionRecord?.number||page.partNumbers?.join(', ')||''});
  page.productionStampReferences??=[];if(!page.productionStampReferences.includes(record.id))page.productionStampReferences.push(record.id);
  return record.id;
}
function centered(book,value,left,right,y,size=9,height=18,field=documentLabel('Реквизит')){
  let lines=wrapDocumentText(clean(value),right-left-8,size);
  const extent=()=>((lines.length-1)*1.15+1.21)*size;
  // Preserve the measured form and its successful wraps. A longer real source
  // name belongs in a readable appendix, never in a 4.5-pt cell or an exception.
  const minimum=Math.min(size,6);
  while(extent()>height&&size>minimum){size=Math.max(minimum,size-.5);lines=wrapDocumentText(clean(value),right-left-8,size);}
  let reference;
  if(extent()>height){reference=stampReference(book,value,field);lines=[documentLabel('См. ')+reference];}
  for(const [i,line]of lines.entries()){
    const width=[...line].reduce((n,c)=>n+(/[ilI.,:;!|1]/u.test(c)?.28:/[MWШЩЮЖФ]/u.test(c)?.88:/\s/u.test(c)?.3:/[A-ZА-ЯЁ]/u.test(c)?.67:.57)*size,0);
    book.text(line,(left+right-width)/2,y+(i-(lines.length-1)/2)*size*1.15+size*.325,size,false,BLACK);
    if(reference)Object.assign(book.current.items.at(-1),{productionStampReference:reference,productionStampField:field});
  }
}
export function productionDrawingColor(value,{text=false}={}){
  const color=String(value).toLowerCase();if(['none','#fff','#ffffff','white'].includes(color))return color;
  return !text&&['#aab3ad','#bcc3bf','#aebbb3','#c0c0c0'].includes(color)?GRAY:BLACK;
}
export function productionDrawingPage(book,title,section='drawings',options={}){
  const portrait=Number(options.width)<Number(options.height),width=portrait?595.32:841.92,height=portrait?841.92:595.32;
  const page={title,section,width,height,moduleNumber:options.moduleNumber||'',quantity:options.quantity??book.stamp.quantity??1,items:[],productionTemplate:'production-bazis',productionRecord:options.record,productionPortrait:portrait};
  page.content=portrait?{x:22.8,y:12,width:549.72,bottom:780.96,height:768.96}:{x:60,y:46,width:770.6,bottom:544.04,height:498.04};
  book.pages.push(page);book.current=page;book.area='content';return page;
}
export function drawProductionPortraitStamp(book,page){
  const frame=(x,y,w,h,weight=.84)=>{book.line(x,y,x+w,y,BLACK,weight);book.line(x+w,y,x+w,y+h,BLACK,weight);book.line(x+w,y+h,x,y+h,BLACK,weight);book.line(x,y+h,x,y,BLACK,weight);};
  frame(8.28,1.32,578.64,839.04);frame(161.64,791.76,425.28,48.6);
  for(const x of [446.04,529.08])book.line(x,791.76,x,840.36,BLACK,.84);
  book.line(161.64,816.12,446.04,816.12,BLACK,.84);
  for(const y of [807.96,824.16])book.line(446.04,y,586.92,y,BLACK,.84);
  if(getLanguage()==='en'){
    const labels=[documentLabel('Заказ'),documentLabel('Позиция'),documentLabel('Количество')];
    labels.forEach((label,i)=>centered(book,label,446.04,529.08,799.86+i*16.2,9,14));
  }else for(const label of LABELS)book.current.items.push({kind:'image',image:label.image,x:label.bbox[0],y:label.bbox[1],w:label.bbox[2]-label.bbox[0],h:label.bbox[3]-label.bbox[1],area:'stamp',productionStampLabel:label.role});
  centered(book,book.stamp.product||book.report.title,161.64,446.04,803.94,14,22,documentLabel('Изделие'));
  const modelName=page.productionModuleStampName||page.productionModuleName||page.productionRecord?.name||page.title;
  if(modelName==='Model')book.current.items.push({kind:'image',image:MODEL_IMAGE,x:288.12,y:824.04,w:44.64,h:12.96,area:'stamp',productionStampLiteral:'Model'});
  else centered(book,modelName,161.64,446.04,828.24,11,22,documentLabel('Модуль / наименование'));
  for(const [i,value]of [book.stamp.order,book.stamp.position||'',page.quantity??1].entries())centered(book,value,529.08,586.92,799.86+i*16.2,10,14,[documentLabel('Заказ'),documentLabel('Позиция'),documentLabel('Количество')][i]);
}
function classicOverviewSideStamp(book){
  // TK-131, sheets 1–2. The long side of the frame is already drawn. The
  // blank and finished size fields apply to parts, so neither has an entry
  // on a whole-product overview.
  const outer=30.12,middle=39.72,frame=49.2,bottom=580.92,sizeRow=466.44,authorRow=376.44,top=287.64;
  for(const [x1,y1,x2,y2] of [[outer,bottom,outer,authorRow],[middle,bottom,middle,top],
    [outer,bottom,frame,bottom],[outer,sizeRow,frame,sizeRow],[outer,authorRow,frame,authorRow],[middle,top,frame,top]]){
    book.line(x1,y1,x2,y2,BLACK,.84);
  }
  const rotated={angle:90};
  for(const [label,x] of [[documentLabel('Габаритный размер заготовки'),37.32],
    [documentLabel('Габаритный размер готовой детали'),46.92]]){
    const size=Math.min(6.8,6.8*(bottom-sizeRow-4)/stampTextWidth(label,6.8));
    book.text(label,x,bottom-1.7,size,false,BLACK,rotated);
  }
  const label=documentLabel('Разраб.'),labelStart=authorRow-3;
  book.text(label,46.92,labelStart,6.2,false,BLACK,rotated);
  const developer=clean(book.stamp.developer);
  if(!developer)return;
  const authorStart=labelStart-stampTextWidth(label,6.2)-5;
  const room=authorStart-top-1.8;
  const size=Math.min(6.8,6.8*room/stampTextWidth(developer,6.8));
  if(size>=5.8){book.text(developer,46.92,authorStart,size,false,BLACK,rotated);return;}
  const field=documentLabel('Разработчик'),ref=stampReference(book,developer,field);
  book.text(documentLabel('См. ')+ref,46.92,authorStart,6.4,false,BLACK,rotated);
  Object.assign(book.current.items.at(-1),{productionStampReference:ref,productionStampField:field});
}

function overviewStamp(book,page){
  const left=49.2,right=831.36,top=14.4,bottom=580.92;
  const record=page.productionRecord||{},material=record.part?.material||record.material||record.frame?.material||'',name=record.name||page.productionModuleName||page.title;
  const numbers=record.numbers||page.partNumbers||[record.number].filter(Boolean),position=numbers.length>1?(record.number||numbers[0])+documentLabel(' и др.'):numbers[0]||'';
  for(const line of [[left,top,right,top],[right,top,right,bottom],[right,bottom,left,bottom],[left,bottom,left,top],
    [58.92,551.28,258.96,551.28],[659.64,551.28,right,551.28],
    [58.92,560.64,right,560.64],[58.92,570.84,right,570.84],
    [58.92,551.28,58.92,bottom],[97.56,551.28,97.56,bottom],[258.96,551.28,258.96,bottom],
    [659.64,551.28,659.64,bottom],[715.44,551.28,715.44,bottom],
    [754.08,top,754.08,42.6],[754.08,42.6,right,42.6]])book.line(...line,BLACK,.84);
  centered(book,documentLabel('№ сборки'),58.92,97.56,555.96,6,8);
  centered(book,page.moduleNumber,97.56,258.96,555.96,6,8,documentLabel('Модуль / позиция'));
  centered(book,documentLabel('Изделие'),659.64,715.44,555.96,6,8);
  centered(book,book.stamp.product||book.report.title,715.44,right,555.96,6,8,documentLabel('Изделие'));
  for(const [label,a,b]of [[documentLabel('№ детали'),58.92,97.56],[documentLabel('Название детали'),97.56,258.96],[documentLabel('Материал детали'),258.96,659.64],[documentLabel('Артикул Изд.'),659.64,715.44]])centered(book,label,a,b,565.74,6,8);
  centered(book,book.stamp.article||'',715.44,right,565.74,6,8,documentLabel('Артикул изделия'));
  centered(book,position,58.92,97.56,575.88,6,8,documentLabel('Номер детали'));
  centered(book,name,97.56,258.96,575.88,6,8,documentLabel('Название детали'));
  centered(book,material||documentLabel('Сборочный чертёж'),258.96,659.64,575.88,6,8,documentLabel('Материал детали'));
  centered(book,documentLabel('Изготовить, шт.'),659.64,715.44,575.88,5.6,8);
  centered(book,record.number?(record.quantity||1)*(Number(book.stamp.quantity)||1):page.quantity??1,715.44,right,575.88,6,8,documentLabel('Количество'));
  centered(book,book.stamp.order||'',754.08,right,28.5,21,27,documentLabel('Заказ'));
  if(page.assemblyClassicOverview)classicOverviewSideStamp(book);
}
function landscapeStamp(book,page){
  const left=49.8,right=840.6,top=11.16,bottom=584.04;
  book.line(left,top,right,top,BLACK,.84);book.line(right,top,right,bottom,BLACK,.84);book.line(right,bottom,left,bottom,BLACK,.84);book.line(left,bottom,left,top,BLACK,.84);
  const strip=[
    [59.52,554.04,261.84,554.04],[666.96,554.04,840.6,554.04],
    [59.52,563.64,840.6,563.64],[59.52,573.84,840.6,573.84],
    [59.52,554.04,59.52,584.04],[98.64,554.04,98.64,584.04],
    [261.84,554.04,261.84,584.04],[666.96,554.04,666.96,584.04],[723.36,554.04,723.36,584.04]
  ];
  for(const [x1,y1,x2,y2]of strip)book.line(x1,y1,x2,y2,BLACK,.84);
  const record=page.productionRecord||{},material=record.part?.material||record.material||record.frame?.material||'',name=record.name||page.productionModuleName||page.title;
  centered(book,documentLabel('№ сборки'),59.52,98.64,558.84,6,8);
  centered(book,page.assemblyDisplayNumber??page.moduleNumber,98.64,261.84,558.84,6,8,documentLabel('Модуль / позиция'));
  centered(book,documentLabel('Изделие'),666.96,723.36,558.84,6,8);
  centered(book,book.stamp.product||book.report.title,723.36,840.6,558.84,6,8,documentLabel('Изделие'));
  for(const [label,left,right]of [[documentLabel('№ детали'),59.52,98.64],[documentLabel('Название детали'),98.64,261.84],[documentLabel('Материал детали'),261.84,666.96],[documentLabel('Артикул Изд.'),666.96,723.36]])centered(book,label,left,right,568.74,6,8);
  centered(book,book.stamp.article||'',723.36,840.6,568.74,6,8,documentLabel('Артикул изделия'));
  const numbers=record.numbers||page.partNumbers||[record.number].filter(Boolean),position=numbers.length>1?(record.number||numbers[0])+documentLabel(' и др.'):numbers[0]||'';
  const values=[position,name,material||documentLabel('Сборочный чертёж'),record.number?(record.quantity||1)*(Number(book.stamp.quantity)||1):page.quantity??1];
  for(const [i,[left,right]]of [[59.52,98.64],[98.64,261.84],[261.84,666.96],[723.36,840.6]].entries())centered(book,values[i],left,right,578.94,6,8,[documentLabel('Номер детали'),documentLabel('Название детали'),documentLabel('Материал детали'),documentLabel('Количество')][i]);
  centered(book,documentLabel('Изготовить, шт.'),666.96,723.36,578.94,5.6,8);
  book.line(763.44,top,763.44,40.08,BLACK,.84);book.line(763.44,40.08,right,40.08,BLACK,.84);
  centered(book,book.stamp.order||'',763.44,right,25.62,21,27,documentLabel('Заказ'));
  if(book.stamp.developer)book.text(documentLabel('Разраб. ')+clean(book.stamp.developer),left+6,bottom+7,6,false,BLACK);
}
const stampTextWidth=(value,size)=>[...String(value)].reduce((sum,c)=>sum+(/[ilI.,:;!|1]/u.test(c)?.28:/[MWШЩЮЖФ]/u.test(c)?.88:/\s/u.test(c)?.3:/[A-ZА-ЯЁ]/u.test(c)?.67:.57)*size,0);
function pageRanges(pages){
  const values=[...new Set(pages)].sort((a,b)=>a-b),ranges=[];
  for(let i=0;i<values.length;i++){let end=i;while(values[end+1]===values[end]+1)end++;ranges.push(end>i?`${values[i]}–${values[end]}`:String(values[i]));i=end;}
  return ranges.join(', ');
}
/** Called after the original stamp loop has finished. Long real requisites are
 * linked once and paginated at 10 pt; appending while stamping a live pages
 * iterator would stamp the appendix again and can grow the document forever. */
export function appendProductionStampDetails(book){
  const records=book.productionStampOverflowRecords||[];
  if(!records.length||book.productionStampDetailsAppended)return book.pages;
  book.productionStampDetailsAppended=true;
  const originals=book.pages.slice(),portrait=!!originals[0]?.productionPortrait||Number(originals[0]?.height)>Number(originals[0]?.width),bodySize=10,leading=14;
  for(const page of originals){
    if(!page.productionStampReferences?.length)continue;
    book.current=page;book.area='stamp';
    const caption=portrait?documentLabel('Р… — реквизиты в конце комплекта'):documentLabel('См. Р… — полный текст в приложении «Реквизиты штампов».');
    const lines=wrapDocumentText(caption,portrait?130:650,6);
    const locator=page.modelLocator?.bounds;
    const besideLocator=portrait&&locator&&locator.x<153&&locator.y<791.76&&locator.y+locator.h>780.96;
    const captionX=portrait?(besideLocator?locator.x+locator.w+8:22.8):60;
    lines.forEach((line,i)=>{book.text(line,captionX,(portrait?787:43)+i*7.2,6,false,BLACK);book.current.items.at(-1).productionStampReferenceCaption=true;});
  }
  let page,y;
  const begin=()=>{
    page=productionDrawingPage(book,documentLabel('Реквизиты штампов'),'production-stamp-details',{width:portrait?595.32:841.92,height:portrait?841.92:595.32,quantity:book.data?.productQuantity??book.data?.quantity??book.stamp.quantity??1});
    page.productionStampDetails=true;page.productionModuleStampName=documentLabel('Реквизиты штампов');page.productionRows=[];page.productionQuantity=book.data?.productQuantity??book.data?.quantity??book.stamp.quantity??1;page.productionStampDetailsRecords=[];
    book.area='stamp';if(portrait)drawProductionPortraitStamp(book,page);else landscapeStamp(book,page);
    book.area='header';book.text(documentLabel('Реквизиты штампов'),page.content.x,29,14,true,BLACK);
    const numberRight=portrait?page.content.x+page.content.width:745;
    book.text('',numberRight-90,27,8,false,BLACK);Object.assign(page.items.at(-1),{area:'footer',productionPageNumber:true,productionPageNumberRight:numberRight});
    y=48;const intro=wrapDocumentText(documentLabel('Ссылки «См. Р…» в штампах ведут к полным исходным названиям ниже. Названия и материалы сохранены без сокращений.'),page.content.width*.86,9);
    intro.forEach(line=>{book.text(line,page.content.x,y,9,false,BLACK);y+=12;});y+=10;page.content.y=y-11;page.content.height=page.content.bottom-page.content.y;book.area='content';
  };
  const markRecord=(record,continued=false)=>{
    if(!page.productionStampDetailsRecords.some(item=>item.id===record.id))page.productionStampDetailsRecords.push({id:record.id,field:record.field,value:record.value,continued,references:record.references.map(ref=>({sheet:originals.indexOf(ref.page)+1,title:ref.title,moduleNumber:ref.moduleNumber,position:ref.position}))});
  };
  const heading=(record,continued=false)=>{
    book.text(`${record.id} · ${record.field}${continued?documentLabel(' · продолжение'):''}`,page.content.x,y,11,true,BLACK);y+=16;markRecord(record,continued);
  };
  const write=(lines,size,step,record,value=false)=>{
    for(const line of lines){
      if(y+size*.28>page.content.bottom){begin();heading(record,true);}
      book.text(line,page.content.x,y,size,false,BLACK);Object.assign(page.items.at(-1),{productionStampDetail:record.id,productionStampDetailField:record.field,productionStampDetailValue:value});y+=step;
    }
  };
  for(const record of records.slice()){
    if(!page||y+55>page.content.bottom)begin();
    heading(record);
    const modules=[...new Set(record.references.map(ref=>ref.moduleNumber).filter(Boolean))],positions=[...new Set(record.references.map(ref=>ref.position).filter(Boolean))];
    const owner=documentMessage`В штампах листов: ${pageRanges(record.references.map(ref=>originals.indexOf(ref.page)+1))}${modules.length?documentLabel(' · Модули: ')+modules.join(', '):''}${positions.length?documentLabel(' · Детали / позиции: ')+positions.join(', '):''}`;
    write(wrapDocumentText(owner,page.content.width*.86,9),9,12,record);y+=3;
    write(wrapDocumentText(record.value,page.content.width*.86,bodySize),bodySize,leading,record,true);y+=14;
  }
  for(const [index,itemPage]of book.pages.entries())for(const item of itemPage.items)if(item.productionPageNumber){item.text=documentMessage`Лист ${index+1} из ${book.pages.length}`;if(Number.isFinite(item.productionPageNumberRight))item.x=item.productionPageNumberRight-stampTextWidth(item.text,item.size);}
  book.area='content';return book.pages;
}
export function finishProductionDrawingPages(book){
  for(const page of book.pages){
    book.current=page;book.area='stamp';
    const start=page.items.length;
    if(book.includeStamp){if(page.productionPortrait)drawProductionPortraitStamp(book,page);else if(page.productionAssemblyOverview||page.productionPartDrawing)overviewStamp(book,page);else landscapeStamp(book,page);}
    // Standard workshop frames are drawn in A4 coordinates. Only the frame
    // and stamp need scaling when all rows of a cabinet require a larger sheet.
    if(page.assemblyPaperScale>1)for(const item of page.items.slice(start)){
      for(const key of ['x','y','w','h','x1','x2','y1','y2','size','width']){
        if(Number.isFinite(item[key]))item[key]*=page.assemblyPaperScale;
      }
    }
  }
  book.area='content';return appendProductionStampDetails(book);
}
