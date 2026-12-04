import {documentPageSVG,PAGE_WIDTH,PAGE_HEIGHT} from './document-pages.js';
import {translate} from './site-locale.js';

const svgNamespace='http://www.w3.org/2000/svg';

export async function downloadDocumentPages(pages,title,filename,doc=document){
  const {documentPDF}=await import('./document-pdf.js');
  const pdf=await documentPDF(pages,title);
  const link=doc.createElement('a');
  const url=doc.defaultView.URL.createObjectURL(pdf);
  link.href=url;
  link.download=filename;
  doc.body.append(link);
  link.click();
  link.remove();
  doc.defaultView.setTimeout(()=>doc.defaultView.URL.revokeObjectURL(url),60000);
}

export function printDocumentSheet(page,options){
  return printDocumentPages(()=>[page],{...options,title:page.title});
}

// Open the window on the click itself, even when preparing QR labels is async.
// All pages in the batch use the same physical paper format.
export async function printDocumentPages(prepare,{title,filename,printLabel}){
  const view=window.open('','_blank');
  if(!view)return downloadDocumentPages(await prepare(),title,filename);
  view.opener=null;
  const doc=view.document;
  doc.title=title;
  doc.documentElement.lang=document.documentElement.lang;

  const viewport=doc.createElement('meta');
  viewport.name='viewport';viewport.content='width=device-width, initial-scale=1';
  doc.head.append(viewport);
  const css=doc.createElement('link');
  css.rel='stylesheet';css.href=new URL('./document-sheet-print.css',import.meta.url).href;
  const loaded=new Promise((resolve,reject)=>{
    css.onload=resolve;
    css.onerror=()=>reject(new Error(translate('Не удалось загрузить стили печати.')));
  });
  doc.head.append(css);

  const toolbar=doc.createElement('nav');
  const print=doc.createElement('button');
  print.textContent=translate(printLabel);print.disabled=true;
  print.hidden=typeof view.print!=='function';
  print.onclick=()=>view.print();
  const save=doc.createElement('button');
  save.textContent=translate('Скачать PDF');
  const status=doc.createElement('span');
  status.setAttribute('role','status');
  save.disabled=true;
  let pages;
  save.onclick=async()=>{
    save.disabled=true;
    try{await downloadDocumentPages(pages,title,filename,doc);}
    catch(error){status.textContent=error.message;}
    finally{save.disabled=false;}
  };
  toolbar.append(print,save,status);
  doc.body.append(toolbar);
  try{
    [pages]=await Promise.all([prepare(),loaded]);
    if(view.closed)return;
    const page=pages[0],width=page.width||PAGE_WIDTH,height=page.height||PAGE_HEIGHT,rotated=page.pdfRotation===90;
    const paperWidth=rotated?height:width,paperHeight=rotated?width:height;
    if(page.labelFormat){
      doc.body.classList.add('thermal-preview');
      css.sheet.insertRule(`@media screen {body.thermal-preview>.print-page {width:${paperWidth}pt}}`);
    }
    // Use the same physical paper dimensions as the PDF. The site CSP allows
    // same-origin stylesheets, including CSSOM updates, but blocks inline CSS.
    css.sheet.insertRule(`@page {size:${paperWidth}pt ${paperHeight}pt;margin:0}`);
    css.sheet.insertRule(`@media print {body>.print-page {width:${paperWidth}pt;height:${paperHeight}pt}}`);
    let yieldAt=performance.now()+30;
    for(const sheet of pages){
      const holder=doc.createElement('div');
      holder.className='print-page';
      holder.innerHTML=documentPageSVG(sheet);
      const svg=holder.firstElementChild;
      if(rotated){
        const group=doc.createElementNS(svgNamespace,'g');
        group.setAttribute('transform',`translate(0 ${width}) rotate(-90)`);
        while(svg.firstChild)group.append(svg.firstChild);
        svg.append(group);
        svg.setAttribute('viewBox',`0 0 ${height} ${width}`);
      }
      doc.body.append(holder);
      if(performance.now()>yieldAt){
        await new Promise(resolve=>setTimeout(resolve,0));
        if(view.closed)return;
        yieldAt=performance.now()+30;
      }
    }
    save.disabled=false;
    await Promise.all([...doc.querySelectorAll('svg image')].map(node=>{
      const img=new view.Image();img.src=node.getAttribute('href');return img.decode?.();
    }));
    if(!view.closed&&!print.hidden){print.disabled=false;view.focus();view.print();}
  }catch(error){if(!view.closed)status.textContent=error.message;throw error;}
}
