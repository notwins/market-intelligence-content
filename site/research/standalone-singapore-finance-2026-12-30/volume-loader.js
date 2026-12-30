'use strict';
(() => {
 const file='Singapore-Finance-Complete.pdf', digest='dbdf249e4c07394cadf963cd0b97a6fcef4580893284520656a452516c72b3e2'
 let pending
 function readBook(){
  if(!pending)pending=Promise.all([1,2,3].map(async i=>{
   const res=await fetch('volume-'+i+'.js')
   if(!res.ok)throw Error('HTTP '+res.status)
   const s=atob(await res.json()),v=new Uint8Array(s.length)
   for(let j=0;j<s.length;j++)v[j]=s.charCodeAt(j)
   return v
  })).then(async chunks=>{
   const pdf=new Blob(chunks,{type:'application/pdf'})
   if(pdf.size!==23452432)throw Error('size')
   if(globalThis.crypto?.subtle){
    const h=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await pdf.arrayBuffer())),b=>b.toString(16).padStart(2,'0')).join('')
    if(h!==digest)throw Error('checksum')
   }
   return URL.createObjectURL(pdf)
  }).catch(e=>{pending=null;throw e})
  return pending
 }
 document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-volume]')
  if(!b)return
  e.preventDefault()
  if(b.getAttribute('aria-busy')==='true')return
  const original=b.textContent,pg=Number(b.dataset.volume),viewer=pg?window.open('about:blank','_blank'):null
  if(viewer){viewer.opener=null;viewer.document.body.textContent='Opening the 72-page Singapore report…'}
  b.setAttribute('aria-busy','true');b.textContent='Preparing 23.5 MB…'
  try{
   const url=await readBook()
   if(viewer)viewer.location.replace(url+'#page='+pg)
   else{
    const a=document.createElement('a');a.href=url;a.download=file;document.body.append(a);a.click();a.remove()
   }
   b.textContent=original
  }catch(err){if(viewer)viewer.close();b.textContent='Retry PDF download'}
  finally{b.removeAttribute('aria-busy')}
 })
})()
