'use strict';
const xml = s => String(s ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const enc = new TextEncoder();
function join(parts) { const a=new Uint8Array(parts.reduce((n,p)=>n+p.length,0));let i=0;for(const p of parts){a.set(p,i);i+=p.length}return a }
function block(size,write) { const a=new Uint8Array(size);write(new DataView(a.buffer));return a }
const crcTable=Uint32Array.from({length:256},(_,n)=>{for(let i=0;i<8;i++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0});
function zip(entries) {
 const local=[],directory=[];let offset=0;
 for(const [name,value] of Object.entries(entries)) {
  const filename=enc.encode(name),data=typeof value==='string'?enc.encode(value):value;
  let crc=0xffffffff;for(const b of data)crc=crcTable[(crc^b)&255]^(crc>>>8);crc=(~crc)>>>0;
  const common=(d,n)=>{d.setUint16(n,20,true);d.setUint16(n+2,0x800,true);d.setUint16(n+8,0x5c21,true);d.setUint32(n+10,crc,true);d.setUint32(n+14,data.length,true);d.setUint32(n+18,data.length,true);d.setUint16(n+22,filename.length,true)};
  const l=block(30,d=>{d.setUint32(0,0x04034b50,true);common(d,4)});
  local.push(l,filename,data);
  directory.push(block(46,d=>{d.setUint32(0,0x02014b50,true);d.setUint16(4,20,true);common(d,6);d.setUint32(42,offset,true)}),filename);
  offset+=l.length+filename.length+data.length;
 }
 const central=join(directory),count=Object.keys(entries).length;
 return join([...local,central,block(22,d=>{d.setUint32(0,0x06054b50,true);d.setUint16(8,count,true);d.setUint16(10,count,true);d.setUint32(12,central.length,true);d.setUint32(16,offset,true)})]);
}
function hwpx(paragraphs){
 let section=HWP_START, i=0;
 for(const [text,style=0,newPage=false] of paragraphs){
  String(text).split(/\r?\n/).forEach((line,k)=>{
   section+='<hp:p id="'+(++i)+'" paraPrIDRef="0" styleIDRef="0" pageBreak="'+Number(newPage&&k===0)+'" columnBreak="0" merged="0"><hp:run charPrIDRef="'+style+'"><hp:t>'+xml(line)+'</hp:t></hp:run></hp:p>';
  });
 }
 return zip({...HWP_BASE,'Contents/section0.xml':section+'</hs:sec>','Preview/PrvText.txt':['교과학습발달상황',...paragraphs.map(x=>x[0])].join('\r\n')});
}
const DECL='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const SS='http://schemas.openxmlformats.org/spreadsheetml/2006/main',R='http://schemas.openxmlformats.org/officeDocument/2006/relationships',PK='http://schemas.openxmlformats.org/package/2006/relationships';
function xlsx(sheets){
 const e={}, ns=Object.keys(sheets);
 const rel=(id,kind,target)=>'<Relationship Id="rId'+id+'" Type="'+R+'/'+kind+'" Target="'+target+'"/>';
 e['_rels/.rels']=DECL+'<Relationships xmlns="'+PK+'">'+rel(1,'officeDocument','xl/workbook.xml')+'</Relationships>';
 e['xl/workbook.xml']=DECL+'<workbook xmlns="'+SS+'" xmlns:r="'+R+'"><sheets>'+ns.map((n,i)=>'<sheet name="'+xml(n)+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>').join('')+'</sheets></workbook>';
 e['xl/_rels/workbook.xml.rels']=DECL+'<Relationships xmlns="'+PK+'">'+ns.map((_,i)=>rel(i+1,'worksheet','worksheets/sheet'+(i+1)+'.xml')).join('')+rel(ns.length+1,'styles','styles.xml')+'</Relationships>';
 const o=(p,t)=>'<Override PartName="/xl/'+p+'" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.'+t+'+xml"/>';
 e['[Content_Types].xml']=DECL+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'+o('workbook.xml','sheet.main')+o('styles.xml','styles')+ns.map((_,i)=>o('worksheets/sheet'+(i+1)+'.xml','worksheet')).join('')+'</Types>';
 e['xl/styles.xml']=DECL+'<styleSheet xmlns="'+SS+'"><fonts count="2"><font><sz val="11"/><name val="맑은 고딕"/></font><font><b/><color rgb="FFFFFFFF"/><sz val="11"/><name val="맑은 고딕"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF255E50"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFill="1" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
 ns.forEach((name,i)=>{
  const rows=sheets[name],widths=rows[0].map(v=>/특기사항|관찰|선택 문장|예시문|평가 기준/.test(v)?75:/평가 항목/.test(v)?42:/단원/.test(v)?32:/영역|상태/.test(v)?20:13);
  const cols=widths.map((w,j)=>'<col min="'+(j+1)+'" max="'+(j+1)+'" width="'+w+'" customWidth="1"/>').join('');
  const body=rows.map((row,idx)=>'<row r="'+(idx+1)+'">'+row.map((v,k)=>{
   let raw=String(v??'');if(raw.length>32767)throw Error('엑셀 한 셀의 글자 수 한도(32,767자)를 초과했습니다.');
   raw=raw.replace(/_x[0-9a-fA-F]{4}_/g,m=>'_x005F_'+m.slice(1));
   return '<c r="'+String.fromCharCode(65+k)+(idx+1)+'" t="inlineStr" s="'+(idx?0:1)+'"><is><t xml:space="preserve">'+xml(raw)+'</t></is></c>';
  }).join('')+'</row>').join('');
  e['xl/worksheets/sheet'+(i+1)+'.xml']=DECL+'<worksheet xmlns="'+SS+'"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>'+cols+'</cols><sheetData>'+body+'</sheetData><autoFilter ref="A1:'+String.fromCharCode(64+widths.length)+rows.length+'"/></worksheet>';
 });
 return zip(e);
}
// BIFF8 workbook stream and Compound File container for Excel 97–2003.
function u16(n){return block(2,d=>d.setUint16(0,n,true))}
function u32(n){return block(4,d=>d.setUint32(0,n,true))}
function utf16(s){return block(2*s.length,d=>{for(let i=0;i<s.length;i++)d.setUint16(i*2,s.charCodeAt(i),true)})}
function rec(id,p=new Uint8Array()){return join([u16(id),u16(p.length),p])}
function oleWorkbook(data){
 const end=0xfffffffe,free=0xffffffff,streamSize=Math.max(4096,data.length);
 const sectorCount=Math.ceil(streamSize/512);let fatN=1,difN=0;
 while(true){const n=Math.ceil((sectorCount+1+fatN+difN)/128),d=Math.ceil(Math.max(0,n-109)/127);if(n===fatN&&d===difN)break;fatN=n;difN=d}
 const dir=sectorCount,fatStart=dir+1,difStart=fatStart+fatN;
 const file=new Uint8Array((1+difStart+difN)*512);file.set([208,207,17,224,161,177,26,225]);
 const v=new DataView(file.buffer),w16=(p,n)=>v.setUint16(p,n,true),w32=(p,n)=>v.setUint32(p,n,true);
 w16(24,62);w16(26,3);w16(28,65534);w16(30,9);w16(32,6);w32(44,fatN);w32(48,dir);w32(56,4096);w32(60,end);w32(68,difN?difStart:end);w32(72,difN);
 for(let i=0;i<109;i++)w32(76+4*i,i<fatN?fatStart+i:free);
 file.set(data,512);
 function directory(k,name,type,start,size,child){const p=(dir+1)*512+k*128;file.set(utf16(name+'\0'),p);w16(p+64,2*(name.length+1));file[p+66]=type;file[p+67]=1;w32(p+68,free);w32(p+72,free);w32(p+76,child);w32(p+116,start);w32(p+120,size)}
 directory(0,'Root Entry',5,end,0,1);directory(1,'Workbook',2,0,streamSize,free);
 const fatAt=(fatStart+1)*512;file.fill(255,fatAt);
 for(let i=0;i<sectorCount;i++)w32(fatAt+4*i,i+1<sectorCount?i+1:end);
 w32(fatAt+4*dir,end);
 for(let i=0;i<fatN;i++)w32(fatAt+4*(fatStart+i),0xfffffffd);
 for(let i=0;i<difN;i++){w32(fatAt+4*(difStart+i),0xfffffffc);let p=(difStart+i+1)*512;for(let j=0;j<127;j++){const idx=109+127*i+j;w32(p+4*j,idx<fatN?fatStart+idx:free)}w32(p+508,i+1<difN?difStart+i+1:end)}
 return file;
}
function xls(sheets){
 const bof=type=>rec(0x0809,join([u16(0x0600),u16(type),u16(3515),u16(1997),u32(0x41),u32(6)])),end=rec(0x000a);
 const dict=new Map();let total=0;
 const tabs=Object.entries(sheets).map(([name,rows])=>{
  if(rows.length>65536)throw Error('XLS 행 수 한도를 초과했습니다. XLSX를 선택해 주세요.');
  const parts=[bof(0x10),rec(0x200,join([u32(0),u32(rows.length),u16(0),u16(rows[0].length),u16(0)]))];
  rows[0].forEach((label,c)=>parts.push(rec(0x7d,join([u16(c),u16(c),u16((/특기사항|관찰|선택 문장|예시문/.test(label)?75:/평가 항목/.test(label)?42:15)*256),u16(0),u16(0),u16(0)]))));
  rows.forEach((row,r)=>row.forEach((v,c)=>{const s=String(v??'');if(s.length>32767)throw Error('엑셀 한 셀의 글자 수 한도(32,767자)를 초과했습니다.');if(!dict.has(s))dict.set(s,dict.size);total++;parts.push(rec(0xfd,join([u16(r),u16(c),u16(0),u32(dict.get(s))])))}));
  parts.push(end);return {name,stream:join(parts)};
 });
 const records=[];let chunks=[u32(total),u32(dict.size)],size=8;
 const flush=()=>{records.push(rec(records.length?0x3c:0xfc,join(chunks)));chunks=[];size=0};
 for(const s of dict.keys()){
  const b=utf16(s);if(8224-size<5)flush();chunks.push(u16(s.length),Uint8Array.of(1));size+=3;
  for(let pos=0;pos<b.length;){let take=Math.min(b.length-pos,(8224-size)&~1);if(take){chunks.push(b.subarray(pos,pos+take));size+=take;pos+=take}if(pos<b.length){flush();chunks.push(Uint8Array.of(1));size=1}}
 }flush();
 const bounds=(name,pos)=>rec(0x85,join([u32(pos),u16(0),Uint8Array.of(name.length,1),utf16(name)]));
 const font=rec(0x31,join([u16(220),u16(0),u16(0x7fff),u16(400),u16(0),Uint8Array.of(0,0,129,0,5,1),utf16('맑은 고딕')]));
 const xf=rec(0xe0,block(20,d=>{d.setUint8(6,0x28)}));
 const globals=[bof(5),rec(0x42,u16(1200)),rec(0x3d,join([u16(0),u16(0),u16(16000),u16(10000),u16(0x38),u16(0),u16(0),u16(1),u16(600)])),font,xf];
 let offset=[...globals,...tabs.map(t=>bounds(t.name,0)),...records,end].reduce((n,x)=>n+x.length,0);
 const bs=tabs.map(t=>{let b=bounds(t.name,offset);offset+=t.stream.length;return b});
 return oleWorkbook(join([...globals,...bs,...records,end,...tabs.map(t=>t.stream)]));
}
function download(name,bytes,type){
 const url=URL.createObjectURL(new Blob([bytes],{type})),link=document.createElement('a');link.href=url;link.download=name;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
