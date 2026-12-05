import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import multer from 'multer';

const root=path.dirname(fileURLToPath(import.meta.url));
const dataRoot=process.env.DATA_DIR||path.join(root,'data');
const booksRoot=path.join(dataRoot,'books');
const tempRoot=path.join(dataRoot,'tmp');
const catalogPath=path.join(dataRoot,'catalog.json');
const app=express();
const port=Number(process.env.PORT)||3000;
const adminKey=process.env.SUMNO_ADMIN_KEY||'';
const allowedOrigins=new Set((process.env.ALLOWED_ORIGINS||'https://adprojectai.github.io').split(',').map(value=>value.trim()).filter(Boolean));
const bookCategories=new Set(['aqidah','quran','hadith','fiqh','worship','seerah','dua','akhlaq','family','children','other']);
const seedBook={id:'fikh-ibn-abbas',title:'Фикх Ибн Аббаса — том первый',arabicTitle:'فقه ابن عباس',author:'Ибн Аббас',category:'fiqh',description:'Двуязычная книга в оригинальном PDF.',pdfName:'fikh-ibn-abbas.pdf',coverName:''};

await fs.mkdir(booksRoot,{recursive:true});
await fs.mkdir(tempRoot,{recursive:true});
try{await fs.access(catalogPath)}catch{
  const seedSource=path.join(root,'books','fikh-ibn-abbas.pdf');
  try{await fs.copyFile(seedSource,path.join(booksRoot,seedBook.pdfName))}catch{}
  await writeBooks([seedBook]);
}

function readBooks(){return fs.readFile(catalogPath,'utf8').then(JSON.parse)}
function writeBooks(books){return fs.writeFile(catalogPath,JSON.stringify(books,null,2),'utf8')}
function publicBook(book){return {...book,fileUrl:book.pdfName?`/api/books/${encodeURIComponent(book.id)}/pdf`:'',coverUrl:book.coverName?`/api/books/${encodeURIComponent(book.id)}/cover`:''}}
function sameSecret(candidate){
  if(!adminKey||typeof candidate!=='string')return false;
  const left=Buffer.from(candidate);const right=Buffer.from(adminKey);
  return left.length===right.length&&crypto.timingSafeEqual(left,right);
}
function requireAdmin(req,res,next){if(!sameSecret(req.get('x-sumno-admin-key')))return res.status(401).json({error:'Owner access required'});next()}
function safeFileName(value){return typeof value==='string'&&path.basename(value)===value&&value.length<180}
function cleanMetadata(body){
  const clean=value=>String(value||'').trim();
  const category=clean(body.category);
  const safeHttps=value=>{try{const url=new URL(clean(value));return url.protocol==='https:'?url.toString():''}catch{return ''}};
  return {title:clean(body.title).slice(0,90),arabicTitle:clean(body.arabicTitle).slice(0,120),author:clean(body.author).slice(0,90),category:bookCategories.has(category)?category:'other',description:clean(body.description).slice(0,1000),collectionId:clean(body.collectionId).slice(0,100),collectionTitle:clean(body.collectionTitle).slice(0,90),collectionArabicTitle:clean(body.collectionArabicTitle).slice(0,120),collectionAuthor:clean(body.collectionAuthor).slice(0,90),collectionDescription:clean(body.collectionDescription).slice(0,500),volumeNumber:clean(body.volumeNumber).slice(0,10),sourceUrl:safeHttps(body.sourceUrl),sourcePage:safeHttps(body.sourcePage)};
}
function fileAllowed(file,kind){
  const extension=path.extname(file.originalname||'').toLowerCase();
  if(kind==='pdf')return extension==='.pdf'&&(!file.mimetype||file.mimetype==='application/pdf');
  const allowed={'.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.webp':'image/webp'};
  return Boolean(allowed[extension]&&(!file.mimetype||file.mimetype===allowed[extension]));
}
async function saveUpload(file,id,suffix){
  if(!file)return '';
  const extension=path.extname(file.originalname).toLowerCase();
  const name=`${id}${suffix}${extension}`;
  const target=path.join(booksRoot,name);
  await fs.rename(file.path,target);
  return name;
}
async function removeUpload(fileName){if(safeFileName(fileName))await fs.rm(path.join(booksRoot,fileName),{force:true})}
async function cleanupTemp(req){for(const file of Object.values(req.files||{}).flat())await fs.rm(file.path,{force:true})}

app.use((req,res,next)=>{
  const origin=req.get('origin');
  if(!origin||allowedOrigins.has(origin)){if(origin)res.set('Access-Control-Allow-Origin',origin);res.set('Vary','Origin');res.set('Access-Control-Allow-Headers','Content-Type, X-Sumno-Admin-Key');res.set('Access-Control-Allow-Methods','GET, POST, PATCH, DELETE, OPTIONS')}
  if(req.method==='OPTIONS')return res.sendStatus(origin&&!allowedOrigins.has(origin)?403:204);
  if(origin&&!allowedOrigins.has(origin))return res.sendStatus(403);
  next();
});

const upload=multer({dest:tempRoot,limits:{fileSize:100*1024*1024,files:2},fileFilter:(req,file,done)=>{
  const kind=file.fieldname==='bookFile'?'pdf':file.fieldname==='coverFile'?'cover':'';
  if(!kind||!fileAllowed(file,kind))return done(new Error(kind==='pdf'?'Only PDF files are accepted':'Use a JPG, PNG or WebP cover'));
  done(null,true);
}});
const receiveFiles=upload.fields([{name:'bookFile',maxCount:1},{name:'coverFile',maxCount:1}]);

app.get('/api/health',(req,res)=>res.json({ok:true}));
app.get('/api/admin/session',(req,res)=>sameSecret(req.get('x-sumno-admin-key'))?res.sendStatus(204):res.sendStatus(401));
app.get('/api/books',async(req,res)=>res.json((await readBooks()).map(publicBook)));
app.get('/api/books/:id/:kind(pdf|cover)',async(req,res)=>{
  const books=await readBooks();const book=books.find(item=>item.id===req.params.id);if(!book)return res.sendStatus(404);
  const name=req.params.kind==='pdf'?book.pdfName:book.coverName;if(!name||!safeFileName(name))return res.sendStatus(404);
  const filePath=path.join(booksRoot,name);res.set('X-Content-Type-Options','nosniff');res.set('Cache-Control','public, max-age=3600');res.type(path.extname(name));res.sendFile(filePath,error=>{if(error&&!res.headersSent)res.sendStatus(404)});
});

app.post('/api/books',requireAdmin,receiveFiles,async(req,res)=>{
  try{
    const details=cleanMetadata(req.body);const pdf=req.files?.bookFile?.[0];const cover=req.files?.coverFile?.[0];
    if(!details.title||(!pdf&&!details.sourceUrl)){await cleanupTemp(req);return res.status(400).json({error:'Title and a PDF or HTTPS source are required'})}
    if(cover&&cover.size>5*1024*1024){await cleanupTemp(req);return res.status(413).json({error:'Cover exceeds 5 MB'})}
    const id=crypto.randomUUID();const pdfName=await saveUpload(pdf,id,'');const coverName=await saveUpload(cover,id,'-cover');
    const book={id,...details,pdfName,coverName,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()};
    const books=await readBooks();books.unshift(book);await writeBooks(books);res.status(201).json(publicBook(book));
  }catch(error){await cleanupTemp(req);res.status(500).json({error:'Could not save the book'})}
});

app.patch('/api/books/:id',requireAdmin,receiveFiles,async(req,res)=>{
  try{
    const books=await readBooks();const index=books.findIndex(item=>item.id===req.params.id);if(index<0){await cleanupTemp(req);return res.sendStatus(404)}
    const previous=books[index];const details=cleanMetadata(req.body);const pdf=req.files?.bookFile?.[0];const cover=req.files?.coverFile?.[0];
    if(!details.title){await cleanupTemp(req);return res.status(400).json({error:'Title is required'})}
    if(cover&&cover.size>5*1024*1024){await cleanupTemp(req);return res.status(413).json({error:'Cover exceeds 5 MB'})}
    const pdfName=pdf?await saveUpload(pdf,previous.id,''):previous.pdfName;
    const coverName=cover?await saveUpload(cover,previous.id,'-cover'):previous.coverName;
    books[index]={...previous,...details,pdfName,coverName,sourceUrl:pdf?'':(details.sourceUrl||previous.sourceUrl||''),updatedAt:new Date().toISOString()};await writeBooks(books);
    if(pdf&&previous.pdfName&&previous.pdfName!==pdfName)await removeUpload(previous.pdfName);
    if(cover&&previous.coverName&&previous.coverName!==coverName)await removeUpload(previous.coverName);
    res.json(publicBook(books[index]));
  }catch(error){await cleanupTemp(req);res.status(500).json({error:'Could not update the book'})}
});

app.delete('/api/books/:id',requireAdmin,async(req,res)=>{
  const books=await readBooks();const book=books.find(item=>item.id===req.params.id);if(!book)return res.sendStatus(404);
  await writeBooks(books.filter(item=>item.id!==book.id));await removeUpload(book.pdfName);await removeUpload(book.coverName);res.sendStatus(204);
});
app.delete('/api/books',requireAdmin,async(req,res)=>{
  const books=await readBooks();await writeBooks([]);await Promise.all(books.flatMap(book=>[removeUpload(book.pdfName),removeUpload(book.coverName)]));res.sendStatus(204);
});

app.get('/',(req,res)=>res.sendFile(path.join(root,'index.html')));
app.get('/:asset',async(req,res)=>{
  if(!['app.js','styles-minimal.css','styles-controls.css'].includes(req.params.asset))return res.sendStatus(404);
  res.sendFile(path.join(root,req.params.asset));
});
app.get('/books/fikh-ibn-abbas.pdf',(req,res)=>res.sendFile(path.join(root,'books','fikh-ibn-abbas.pdf')));
app.use((error,req,res,next)=>{if(res.headersSent)return next(error);const status=error instanceof multer.MulterError?413:400;res.status(status).json({error:error.message||'Upload failed'})});

app.listen(port,'0.0.0.0',()=>console.log(`Sumno API listening on ${port}`));
