const sampleBooks=[
  {id:'fikh-ibn-abbas',title:'Фикх Ибн Аббаса — том первый',arabicTitle:'فقه ابن عباس',author:'Ибн Аббас',category:'fiqh',description:'Двуязычная книга в оригинальном PDF.',fileUrl:'./books/fikh-ibn-abbas.pdf',fileName:'Фикх.pdf'},
  {id:'quran',title:'Коран',arabicTitle:'القرآن الكريم',author:'Арабский текст и русский перевод',description:'Демонстрационный образец чтения.',translation:'Во имя Аллаха, Милостивого, Милосердного.\n\nХвала Аллаху, Господу миров, Милостивому, Милосердному, Властителю Дня воздаяния.\n\nТебе одному мы поклоняемся и Тебя одного просим о помощи.\n\nВеди нас прямым путём — путём тех, кого Ты облагодетельствовал, не тех, на кого пал гнев, и не заблудших.',arabic:'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ\n\nالْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ ۞ الرَّحْمَٰنِ الرَّحِيمِ ۞ مَالِكِ يَوْمِ الدِّينِ\n\nإِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ\n\nاهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ ۞ صِرَاطَ الَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ الْمَغْضُوبِ عَلَيْهِمْ وَلَا الضَّالِّينَ'},
  {id:'riyad',title:'Сады праведных',arabicTitle:'رياض الصالحين',author:'Имам ан-Навави',description:'Демонстрационный образец чтения.',translation:'Здесь будет текст книги на русском языке. В готовом приложении он будет показан рядом с арабским оригиналом.',arabic:'يُضَافُ النَّصُّ الْكَامِلُ لِلْكِتَابِ بَعْدَ تَجْهِيزِ النُّسْخَةِ وَالتَّحَقُّقِ مِنْ حُقُوقِ النَّشْرِ.'},
  {id:'hisn',title:'Крепость мусульманина',arabicTitle:'حصن المسلم',author:'Саид ибн Али аль-Кахтани',description:'Демонстрационный образец чтения.',translation:'Здесь будет русский перевод дуа и азкаров из книги.',arabic:'بِسْمِ اللَّهِ، تَوَكَّلْتُ عَلَى اللَّهِ، وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ'},
  {id:'forty',title:'Сорок хадисов',arabicTitle:'الأربعون النووية',author:'Имам ан-Навави',description:'Демонстрационный образец чтения.',translation:'Здесь будет русский перевод хадисов из книги.',arabic:'نَمُوذَجٌ تَجْرِيبِيٌّ لِتَصْمِيمِ صَفْحَةِ الْقِرَاءَةِ'}
];
const categoryItems=[
  {id:'aqidah',ru:'Акида',en:'Aqidah',ar:'العقيدة'},
  {id:'quran',ru:'Коран и тафсир',en:'Quran and Tafsir',ar:'القرآن والتفسير'},
  {id:'hadith',ru:'Хадисы и сунна',en:'Hadith and Sunnah',ar:'الحديث والسنة'},
  {id:'fiqh',ru:'Фикх',en:'Fiqh',ar:'الفقه'},
  {id:'worship',ru:'Поклонение',en:'Worship',ar:'العبادات'},
  {id:'seerah',ru:'Сира и история',en:'Seerah and History',ar:'السيرة والتاريخ'},
  {id:'dua',ru:'Дуа и азкары',en:'Dua and Adhkar',ar:'الدعاء والأذكار'},
  {id:'akhlaq',ru:'Нравственность',en:'Character',ar:'الأخلاق'},
  {id:'family',ru:'Семья и женщины',en:'Family and Women',ar:'الأسرة والمرأة'},
  {id:'children',ru:'Детям',en:'For Children',ar:'للأطفال'},
  {id:'other',ru:'Другие книги',en:'Other Books',ar:'كتب أخرى'}
];
const storageKey='sumno-user-books-v1';
const themeKey='sumno-theme-v1';
const languageKey='sumno-language-v1';
const overridesKey='sumno-book-overrides-v1';
const deletedKey='sumno-deleted-book-ids-v1';
const sharedApiBase=(window.SUMNO_API_BASE||'').replace(/\/$/,'');
let sharedBooks=[];
let sharedAdminKey=sessionStorage.getItem('sumno-admin-key')||'';
let sharedAdminVerified=false;
let pendingAdminAction=null;
let extraBooks=[];
try{extraBooks=JSON.parse(localStorage.getItem(storageKey))||[]}catch{}
let bookOverrides={};let deletedBookIds=[];
try{bookOverrides=JSON.parse(localStorage.getItem(overridesKey))||{}}catch{}
try{deletedBookIds=JSON.parse(localStorage.getItem(deletedKey))||[]}catch{}
const grid=document.querySelector('#book-grid');
const searchInput=document.querySelector('#search-input');
const toast=document.querySelector('#toast');
let currentBook=null;
let currentLanguage=localStorage.getItem(languageKey)||'ru';
let selectedCategory='all';
let editingBookId=null;
let pdfLoadSequence=0;
let activePdfUrl=null;
let activePdfFile=null;
let pdfjsLibraryPromise=null;
let pageSearchSequence=0;
let pageSearchTimer=null;
let coverLoadSequence=0;
let coverObjectUrls=[];
const pdfPageTextCache=new Map();
const searchLabels={
  ru:{search:'Название книги или автор',searchPages:'Поиск по этой книге',searching:'Ищем в выбранной книге…',page:'Страница',pagesFound:'Найдено страниц: {count}',noPageMatches:'Совпадений в этой книге не найдено.',searchUnavailable:'Не удалось выполнить поиск по PDF. Проверьте интернет-соединение.'},
  en:{search:'Book title or author',searchPages:'Search in this book',searching:'Searching this book…',page:'Page',pagesFound:'Pages found: {count}',noPageMatches:'No matches found in this book.',searchUnavailable:'PDF search failed. Check your internet connection.'},
  ar:{search:'عنوان الكتاب أو المؤلف',searchPages:'ابحث في هذا الكتاب',searching:'جارٍ البحث في هذا الكتاب…',page:'صفحة',pagesFound:'عدد الصفحات المطابقة: {count}',noPageMatches:'لم يتم العثور على تطابق في هذا الكتاب.',searchUnavailable:'تعذر البحث في PDF. تحقق من اتصال الإنترنت.'}
};
const ui={
  ru:{library:'Библиотека',tagline:'Арабский текст и русский перевод.',search:'Поиск книги',addBook:'Добавить книгу',books:'Книги',notFound:'Книг не найдено',back:'Библиотека',sample:'демо-фрагмент',pdfBook:'PDF-книга',russian:'Русский',arabic:'Арабский',title:'Название',arabicTitle:'Название на арабском',author:'Автор или составитель',description:'Описание книги',russianText:'Русский текст',arabicText:'Арабский текст',fileLabel:'Готовая двуязычная книга (PDF)',fileHelp:'Загрузите один PDF, где арабский текст и русский перевод уже есть рядом.',coverLabel:'Обложка книги (необязательно)',coverHelp:'JPG, PNG или WebP, до 5 МБ. При редактировании загрузите новую, чтобы заменить текущую.',adminTitle:'Доступ владельца',adminDescription:'Введите код владельца, чтобы добавлять и изменять книги в общей библиотеке.',adminKey:'Код владельца',verifyOwner:'Продолжить',invalidAdminKey:'Код владельца не подошёл.',sharedLoadFailed:'Не удалось загрузить общую библиотеку.',sharedSaveFailed:'Не удалось сохранить изменения. Проверьте подключение.',rights:'У меня есть право публиковать этот файл или он доступен по открытой лицензии.',cancel:'Отмена',saveBook:'Сохранить книгу',saveChanges:'Сохранить изменения',editBook:'Изменить книгу',close:'Закрыть',interfaceLanguage:'Язык интерфейса',addDescription:'Добавьте готовый PDF и сведения о книге. Переводить текст не нужно.',editDescription:'Измените сведения о книге или замените PDF-файл.',titlePlaceholder:'Например, название книги',arabicTitlePlaceholder:'عنوان الكتاب',authorPlaceholder:'Имя автора',descriptionPlaceholder:'Краткое описание книги',russianPlaceholder:'Текст книги на русском',arabicPlaceholder:'النص العربي',fileRequired:'Выберите двуязычную PDF-книгу.',invalidPdf:'Можно загрузить только PDF-файл.',invalidCover:'Загрузите обложку в формате JPG, PNG или WebP.',coverTooLarge:'Размер обложки не должен превышать 5 МБ.',coverSaveFailed:'Не удалось сохранить обложку.',fileMissing:'Не удалось открыть сохранённый PDF.',themeToggle:'Переключить цветовую тему',edit:'Изменить',delete:'Удалить',deleteAll:'Удалить все',deleteConfirm:'Удалить книгу «{title}»?',deleteAllConfirm:'Удалить все книги из каталога? Это действие нельзя отменить.',deleted:'Книга удалена',allDeleted:'Все книги удалены',added:'Книга добавлена',updated:'Изменения сохранены'},
  en:{library:'Library',tagline:'Arabic text and Russian translation.',search:'Search books',addBook:'Add a book',books:'Books',notFound:'No books found',back:'Library',sample:'sample text',pdfBook:'PDF book',russian:'Russian',arabic:'Arabic',title:'Title',arabicTitle:'Arabic title',author:'Author or editor',description:'Description',russianText:'Russian text',arabicText:'Arabic text',fileLabel:'Ready bilingual book (PDF)',fileHelp:'Upload one PDF that already has Arabic and Russian side by side.',coverLabel:'Book cover (optional)',coverHelp:'JPG, PNG or WebP, up to 5 MB. Upload a replacement while editing.',adminTitle:'Owner access',adminDescription:'Enter the owner code to add and edit books in the shared library.',adminKey:'Owner code',verifyOwner:'Continue',invalidAdminKey:'The owner code was not accepted.',sharedLoadFailed:'Could not load the shared library.',sharedSaveFailed:'Could not save changes. Check your connection.',rights:'I have the right to publish this file, or it is available under an open license.',cancel:'Cancel',saveBook:'Save book',saveChanges:'Save changes',editBook:'Edit book',close:'Close',interfaceLanguage:'Interface language',addDescription:'Add the ready PDF and book details. No translation is needed.',editDescription:'Change book details or replace the PDF file.',titlePlaceholder:'Book title',arabicTitlePlaceholder:'Arabic book title',authorPlaceholder:'Author name',descriptionPlaceholder:'Short book description',russianPlaceholder:'Book text in Russian',arabicPlaceholder:'Arabic book text',fileRequired:'Choose a bilingual PDF book.',invalidPdf:'Only PDF files are accepted.',invalidCover:'Upload a JPG, PNG or WebP cover.',coverTooLarge:'The cover must be 5 MB or smaller.',coverSaveFailed:'Could not save the cover.',fileMissing:'Could not open the saved PDF.',themeToggle:'Switch color theme',edit:'Edit',delete:'Delete',deleteAll:'Delete all',deleteConfirm:'Delete “{title}”?',deleteAllConfirm:'Delete every book in the library? This cannot be undone.',deleted:'Book deleted',allDeleted:'All books deleted',added:'Book added',updated:'Changes saved'},
  ar:{library:'المكتبة',tagline:'النص العربي والترجمة الروسية.',search:'ابحث عن كتاب',addBook:'إضافة كتاب',books:'الكتب',notFound:'لم يتم العثور على كتب',back:'المكتبة',sample:'نص تجريبي',pdfBook:'كتاب PDF',russian:'الروسية',arabic:'العربية',title:'العنوان',arabicTitle:'العنوان بالعربية',author:'المؤلف أو المحقق',description:'وصف الكتاب',russianText:'النص الروسي',arabicText:'النص العربي',fileLabel:'كتاب جاهز باللغتين (PDF)',fileHelp:'ارفع ملف PDF واحداً يحتوي على العربية والترجمة الروسية جنباً إلى جنب.',coverLabel:'غلاف الكتاب (اختياري)',coverHelp:'JPG أو PNG أو WebP، حتى 5 ميغابايت. ارفع غلافاً جديداً لاستبدال الحالي.',adminTitle:'دخول المالك',adminDescription:'أدخل رمز المالك لإضافة الكتب وتعديلها في المكتبة المشتركة.',adminKey:'رمز المالك',verifyOwner:'متابعة',invalidAdminKey:'رمز المالك غير صحيح.',sharedLoadFailed:'تعذر تحميل المكتبة المشتركة.',sharedSaveFailed:'تعذر حفظ التغييرات. تحقق من الاتصال.',rights:'أملك حق نشر هذا الملف أو أنه متاح بترخيص مفتوح.',cancel:'إلغاء',saveBook:'حفظ الكتاب',saveChanges:'حفظ التغييرات',editBook:'تعديل الكتاب',close:'إغلاق',interfaceLanguage:'لغة الواجهة',addDescription:'أضف ملف PDF الجاهز ومعلومات الكتاب. لا حاجة إلى الترجمة.',editDescription:'عدّل معلومات الكتاب أو استبدل ملف PDF.',titlePlaceholder:'عنوان الكتاب',arabicTitlePlaceholder:'عنوان الكتاب بالعربية',authorPlaceholder:'اسم المؤلف',descriptionPlaceholder:'نبذة قصيرة عن الكتاب',russianPlaceholder:'نص الكتاب باللغة الروسية',arabicPlaceholder:'نص الكتاب باللغة العربية',fileRequired:'اختر كتاباً ثنائياً بصيغة PDF.',invalidPdf:'يمكن رفع ملفات PDF فقط.',invalidCover:'ارفع غلافاً بصيغة JPG أو PNG أو WebP.',coverTooLarge:'يجب ألا يتجاوز حجم الغلاف 5 ميغابايت.',coverSaveFailed:'تعذر حفظ الغلاف.',fileMissing:'تعذر فتح ملف PDF المحفوظ.',themeToggle:'تغيير المظهر',edit:'تعديل',delete:'حذف',deleteAll:'حذف الكل',deleteConfirm:'هل تريد حذف «{title}»؟',deleteAllConfirm:'هل تريد حذف جميع الكتب؟ لا يمكن التراجع عن هذا الإجراء.',deleted:'تم حذف الكتاب',allDeleted:'تم حذف جميع الكتب',added:'تمت إضافة الكتاب',updated:'تم حفظ التغييرات'}
};
const metadataLabels={ru:{sourceUrl:'Ссылка на оригинальный PDF (если не загружаете файл)',collectionTitle:'Название сборника (необязательно)',collectionArabicTitle:'Название сборника на арабском',collectionAuthor:'Автор сборника',collectionDescription:'Описание сборника',volumeNumber:'Номер тома',sourcePage:'Страница источника',sourceLink:'Открыть том в оригинале',sourceCitation:'Описание издания',sourceNote:'Оригинал откроется в отдельном онлайн-читателе.'},en:{sourceUrl:'Original PDF link (if you are not uploading a file)',collectionTitle:'Collection title (optional)',collectionArabicTitle:'Collection title in Arabic',collectionAuthor:'Collection author',collectionDescription:'Collection description',volumeNumber:'Volume number',sourcePage:'Source page',sourceLink:'Open the original volume',sourceCitation:'Edition details',sourceNote:'The original opens in the source’s online reader.'},ar:{sourceUrl:'رابط ملف PDF الأصلي (إن لم ترفع ملفاً)',collectionTitle:'عنوان المجموعة (اختياري)',collectionArabicTitle:'عنوان المجموعة بالعربية',collectionAuthor:'مؤلف المجموعة',collectionDescription:'وصف المجموعة',volumeNumber:'رقم المجلد',sourcePage:'صفحة المصدر',sourceLink:'افتح المجلد الأصلي',sourceCitation:'بيانات الطبعة',sourceNote:'سيُفتح الأصل في قارئ المصدر عبر الإنترنت.'}};
const bookCopies={
  quran:{en:['The Quran','Arabic text and Russian translation'],ar:['القرآن الكريم','النص العربي والترجمة الروسية']},
  riyad:{en:['Gardens of the Righteous','Imam an-Nawawi'],ar:['رياض الصالحين','الإمام النووي']},
  hisn:{en:['Fortress of the Muslim','Sa’id ibn Ali al-Qahtani'],ar:['حصن المسلم','سعيد بن علي القحطاني']},
  forty:{en:['Forty Hadith','Imam an-Nawawi'],ar:['الأربعون النووية','الإمام النووي']}
};
function normalizeSharedBook(book){return {...book,category:categoryItems.some(item=>item.id===book.category)?book.category:'other',_shared:true,fileName:book.pdfName||'',coverFileName:book.coverName||'',fileUrl:book.fileUrl?`${sharedApiBase}${book.fileUrl}`:'',coverUrl:book.coverUrl?`${sharedApiBase}${book.coverUrl}`:''}}
function allBooks(){return sharedApiBase?[...sharedBooks]:[...sampleBooks.filter(book=>!deletedBookIds.includes(book.id)).map(book=>({...book,...bookOverrides[book.id]})),...extraBooks]}
function tr(key){return searchLabels[currentLanguage]?.[key]||(ui[currentLanguage]||ui.ru)[key]||ui.ru[key]||key}
function categoryLabel(id){if(id==='all')return ({ru:'Все книги',en:'All books',ar:'كل الكتب'})[currentLanguage];return categoryItems.find(item=>item.id===id)?.[currentLanguage]||categoryItems[categoryItems.length-1][currentLanguage]}
function populateCategorySelect(){const select=document.querySelector('#book-category');if(!select)return;const selected=select.value;select.innerHTML=`<option value="">${({ru:'Выберите раздел',en:'Choose a section',ar:'اختر قسماً'})[currentLanguage]}</option>`+categoryItems.map(item=>`<option value="${item.id}">${item[currentLanguage]}</option>`).join('');if(categoryItems.some(item=>item.id===selected))select.value=selected}
function localized(book,field){if(book._edited)return book[field]||'';return bookCopies[book.id]?.[currentLanguage]?.[field==='title'?0:1]||book[field]||''}
function escapeHTML(value=''){return String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function showToast(message){toast.textContent=message;toast.classList.remove('hidden');clearTimeout(showToast.timer);showToast.timer=setTimeout(()=>toast.classList.add('hidden'),2200)}
function openPdfDatabase(){
  return new Promise((resolve,reject)=>{
    if(!window.indexedDB)return reject(new Error('IndexedDB is unavailable'));
    const request=indexedDB.open('sumno-pdf-files-v1',1);
    request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains('pdfs'))request.result.createObjectStore('pdfs')};
    request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
  });
}
async function savePdfFile(key,file){
  const db=await openPdfDatabase();
  return new Promise((resolve,reject)=>{const tx=db.transaction('pdfs','readwrite');tx.objectStore('pdfs').put(file,key);tx.oncomplete=()=>{db.close();resolve()};tx.onerror=()=>{db.close();reject(tx.error)}});
}
async function loadPdfFile(key){
  const db=await openPdfDatabase();
  return new Promise((resolve,reject)=>{const tx=db.transaction('pdfs','readonly');const request=tx.objectStore('pdfs').get(key);request.onsuccess=()=>resolve(request.result||null);request.onerror=()=>reject(request.error);tx.oncomplete=()=>db.close();tx.onerror=()=>{db.close();reject(tx.error)}});
}
async function removePdfFile(key){try{const db=await openPdfDatabase();await new Promise((resolve,reject)=>{const tx=db.transaction('pdfs','readwrite');tx.objectStore('pdfs').delete(key);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error)});db.close()}catch{}}
async function clearPdfFiles(){try{const db=await openPdfDatabase();await new Promise((resolve,reject)=>{const tx=db.transaction('pdfs','readwrite');tx.objectStore('pdfs').clear();tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error)});db.close()}catch{}}
function releasePdfView(){pdfLoadSequence++;const frame=document.querySelector('#pdf-frame');frame.src='about:blank';if(activePdfUrl){URL.revokeObjectURL(activePdfUrl);activePdfUrl=null}activePdfFile=null}
async function loadPdfBook(book,pageNumber=1){
  const sequence=pdfLoadSequence;
  if(book.sourceUrl){document.querySelector('#pdf-frame').src=`${book.sourceUrl}#page=${Math.max(1,Math.floor(pageNumber))}&view=FitH`;return}
  const file=await getPdfFile(book);
  if(sequence!==pdfLoadSequence||currentBook?.id!==book.id)return;
  if(!file)throw new Error('PDF file is missing');
  activePdfFile=file;activePdfUrl=URL.createObjectURL(file);
  document.querySelector('#pdf-frame').src=`${activePdfUrl}#page=${Math.max(1,Math.floor(pageNumber))}&view=fit&toolbar=0&navpanes=0`;
}
function bookHasPdf(book){return Boolean(book?.fileKey||book?.fileUrl||book?.sourceUrl)}
function pdfCacheKey(book){return book?.fileKey||book?.fileUrl||''}
async function getPdfFile(book){
  if(book?.fileUrl){const response=await fetch(book.fileUrl);if(!response.ok)throw new Error('PDF file is unavailable');return response.blob()}
  if(book?.fileKey)return loadPdfFile(book.fileKey);
  return null;
}
async function getCoverFile(book){
  if(book?.coverUrl){const response=await fetch(book.coverUrl);if(!response.ok)throw new Error('Cover file is unavailable');return response.blob()}
  if(book?.coverKey)return loadPdfFile(book.coverKey);
  return null;
}
async function fetchSharedBooks(){
  if(!sharedApiBase)return;
  try{
    const response=await fetch(`${sharedApiBase}/api/books`);if(!response.ok)throw new Error('Library unavailable');
    sharedBooks=(await response.json()).map(normalizeSharedBook);renderBooks();
    if(sharedAdminKey)await verifyAdmin(sharedAdminKey,false);
  }catch{showToast(tr('sharedLoadFailed'))}
}
async function verifyAdmin(key,showError=true){
  try{
    const response=await fetch(`${sharedApiBase}/api/admin/session`,{headers:{'X-Sumno-Admin-Key':key}});
    if(!response.ok)throw new Error('Owner access denied');
    sharedAdminKey=key;sharedAdminVerified=true;sessionStorage.setItem('sumno-admin-key',key);renderBooks();
    const dialog=document.querySelector('#admin-dialog');if(dialog.open)dialog.close();
    const action=pendingAdminAction;pendingAdminAction=null;if(action)action();return true;
  }catch{sharedAdminKey='';sharedAdminVerified=false;sessionStorage.removeItem('sumno-admin-key');if(showError)showToast(tr('invalidAdminKey'));return false}
}
function requestAdminAccess(action){
  if(!sharedApiBase||sharedAdminVerified){action();return}
  pendingAdminAction=action;document.querySelector('#admin-key-input').value='';document.querySelector('#admin-dialog').showModal();document.querySelector('#admin-key-input').focus();
}
function updateAdminControls(){
  if(!sharedApiBase)return;
  document.querySelector('#add-book').classList.toggle('hidden',!sharedAdminVerified);
  grid.querySelectorAll('[data-edit],[data-delete]').forEach(control=>control.classList.toggle('hidden',!sharedAdminVerified));
  const deleteAll=document.querySelector('#delete-all');deleteAll.classList.toggle('hidden',!sharedAdminVerified);deleteAll.disabled=!sharedAdminVerified||allBooks().length===0;
}
function renderCategoryFilters(){
  const nav=document.querySelector('#category-filters');
  const items=[{id:'all'},...categoryItems];
  nav.setAttribute('aria-label',({ru:'Разделы библиотеки',en:'Library sections',ar:'أقسام المكتبة'})[currentLanguage]);
  nav.innerHTML=items.map(item=>`<button type="button" class="category-chip${item.id===selectedCategory?' active':''}" data-category="${item.id}" aria-pressed="${item.id===selectedCategory}">${escapeHTML(categoryLabel(item.id))}</button>`).join('');
  nav.querySelectorAll('[data-category]').forEach(button=>button.addEventListener('click',()=>{activeCollectionId='';selectedCategory=button.dataset.category;renderBooks()}));
}
function applyLanguage(language){
  currentLanguage=ui[language]?language:'ru';localStorage.setItem(languageKey,currentLanguage);document.documentElement.lang=currentLanguage;document.documentElement.dir=currentLanguage==='ar'?'rtl':'ltr';
  document.querySelectorAll('[data-i18n]').forEach(el=>el.textContent=tr(el.dataset.i18n));
  document.querySelectorAll('[data-i18n-placeholder]').forEach(el=>el.placeholder=tr(el.dataset.i18nPlaceholder));
  document.querySelectorAll('[data-i18n-aria]').forEach(el=>el.setAttribute('aria-label',tr(el.dataset.i18nAria)));
  document.querySelectorAll('[data-meta-label]').forEach(el=>el.textContent=metadataLabels[currentLanguage]?.[el.dataset.metaLabel]||metadataLabels.ru[el.dataset.metaLabel]||'');
  document.querySelector('#category-field-label').textContent=({ru:'Раздел книги',en:'Book section',ar:'قسم الكتاب'})[currentLanguage];populateCategorySelect();
  const themeToggle=document.querySelector('#theme-toggle');themeToggle.setAttribute('aria-label',tr('themeToggle'));themeToggle.title=tr('themeToggle');
  document.querySelector('#language-select').value=currentLanguage;renderBooks();if(currentBook)openBook(currentBook.id);
}
function applyTheme(theme){
  const next=theme==='light'?'light':'dark';document.documentElement.dataset.theme=next;localStorage.setItem(themeKey,next);
  const toggle=document.querySelector('#theme-toggle');toggle.textContent=next==='dark'?'☼':'◐';toggle.setAttribute('aria-label',tr('themeToggle'));toggle.title=tr('themeToggle');
  try{window.Telegram?.WebApp?.setHeaderColor(next==='dark'?'#000000':'#ffffff');window.Telegram?.WebApp?.setBackgroundColor(next==='dark'?'#000000':'#ffffff')}catch{}
}
async function deleteBook(id){
  const book=allBooks().find(item=>item.id===id);if(!book)return;
  if(!window.confirm(tr('deleteConfirm').replace('{title}',localized(book,'title'))))return;
  if(sharedApiBase){
    try{const response=await fetch(`${sharedApiBase}/api/books/${encodeURIComponent(id)}`,{method:'DELETE',headers:{'X-Sumno-Admin-Key':sharedAdminKey}});if(!response.ok)throw new Error();sharedBooks=sharedBooks.filter(item=>item.id!==id);renderBooks();showToast(tr('deleted'))}catch{showToast(tr('sharedSaveFailed'))}return;
  }
  if(book.fileKey){removePdfFile(book.fileKey);pdfPageTextCache.delete(book.fileKey)}
  if(book.coverKey)removePdfFile(book.coverKey);
  if(extraBooks.some(item=>item.id===id)){extraBooks=extraBooks.filter(item=>item.id!==id);localStorage.setItem(storageKey,JSON.stringify(extraBooks))}
  else{deletedBookIds=[...new Set([...deletedBookIds,id])];localStorage.setItem(deletedKey,JSON.stringify(deletedBookIds))}
  delete bookOverrides[id];localStorage.setItem(overridesKey,JSON.stringify(bookOverrides));
  if(currentBook?.id===id){currentBook=null;backToLibrary()}renderBooks();showToast(tr('deleted'));
}
async function deleteAllBooks(){
  if(!allBooks().length)return;
  if(!window.confirm(tr('deleteAllConfirm')))return;
  if(sharedApiBase){
    try{const response=await fetch(`${sharedApiBase}/api/books`,{method:'DELETE',headers:{'X-Sumno-Admin-Key':sharedAdminKey}});if(!response.ok)throw new Error();sharedBooks=[];renderBooks();showToast(tr('allDeleted'))}catch{showToast(tr('sharedSaveFailed'))}return;
  }
  extraBooks=[];bookOverrides={};deletedBookIds=sampleBooks.map(book=>book.id);
  localStorage.setItem(storageKey,JSON.stringify(extraBooks));localStorage.setItem(overridesKey,JSON.stringify(bookOverrides));localStorage.setItem(deletedKey,JSON.stringify(deletedBookIds));
  clearPdfFiles();pdfPageTextCache.clear();releasePdfView();
  if(currentBook){currentBook=null;backToLibrary()}renderBooks();showToast(tr('allDeleted'));
}
function openBookForm(book=null){
  const form=document.querySelector('#add-form');form.reset();editingBookId=book?.id||null;
  form.elements.bookFile.required=false;form.elements.bookFile.setCustomValidity('');
  form.elements.title.value=book?.title||'';form.elements.category.value=book?.category||'';form.elements.arabicTitle.value=book?.arabicTitle||'';form.elements.author.value=book?.author||'';form.elements.description.value=book?.description||'';
  form.elements.sourceUrl.value=book?.sourceUrl||'';form.elements.collectionTitle.value=book?.collectionTitle||'';form.elements.collectionArabicTitle.value=book?.collectionArabicTitle||'';form.elements.collectionAuthor.value=book?.collectionAuthor||'';form.elements.collectionDescription.value=book?.collectionDescription||'';form.elements.volumeNumber.value=book?.volumeNumber||'';form.elements.sourcePage.value=book?.sourcePage||'';
  document.querySelector('#selected-file-name').textContent=book?.fileName?`${currentLanguage==='en'?'Current file':currentLanguage==='ar'?'الملف الحالي':'Текущий файл'}: ${book.fileName}`:'';
  document.querySelector('#selected-cover-name').textContent=book?.coverFileName?`${currentLanguage==='en'?'Current cover':currentLanguage==='ar'?'الغلاف الحالي':'Текущая обложка'}: ${book.coverFileName}`:'';
  document.querySelector('#dialog-title').textContent=tr(editingBookId?'editBook':'addBook');
  document.querySelector('#dialog-description').textContent=tr(editingBookId?'editDescription':'addDescription');
  document.querySelector('#form-submit').textContent=tr(editingBookId?'saveChanges':'saveBook');
  document.querySelector('#add-dialog').showModal();
}
function editBook(id){const book=allBooks().find(item=>item.id===id);if(book)openBookForm(book)}
function normalizeSearchText(value){return String(value||'').normalize('NFKC').toLocaleLowerCase().replace(/[\u064B-\u065F\u0670\u0640]/g,'').replace(/[إأآٱ]/g,'ا').replace(/[^\p{L}\p{N}]+/gu,' ').trim()}
function pdfjsLibrary(){
  if(window.pdfjsLib)return Promise.resolve(window.pdfjsLib);
  if(!pdfjsLibraryPromise)pdfjsLibraryPromise=new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';script.onload=()=>{if(!window.pdfjsLib){reject(new Error('PDF text search is unavailable'));return}window.pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';resolve(window.pdfjsLib)};script.onerror=()=>{pdfjsLibraryPromise=null;reject(new Error('PDF text search is unavailable'))};document.head.append(script)});
  return pdfjsLibraryPromise;
}
async function getPdfPagesText(book){
  const key=pdfCacheKey(book);if(pdfPageTextCache.has(key))return pdfPageTextCache.get(key);
  const file=await getPdfFile(book);if(!file)throw new Error('PDF file is missing');
  const lib=await pdfjsLibrary();const doc=await lib.getDocument({data:new Uint8Array(await file.arrayBuffer())}).promise;const pages=[];
  try{for(let pageNumber=1;pageNumber<=doc.numPages;pageNumber++){const page=await doc.getPage(pageNumber);const content=await page.getTextContent();pages.push({number:pageNumber,text:normalizeSearchText(content.items.map(item=>item.str||'').join(' '))})}}
  finally{await doc.destroy()}
  pdfPageTextCache.set(key,pages);return pages;
}
function renderBooks(){
  const query=normalizeSearchText(searchInput.value);
  renderCategoryFilters();
  const all=allBooks();
  const collectionGroups=[...new Map(all.filter(book=>book.collectionId).map(book=>[book.collectionId,{id:book.collectionId,title:book.collectionTitle||book.title,arabicTitle:book.collectionArabicTitle||'',author:book.collectionAuthor||book.author,category:book.category,description:book.collectionDescription||'',isCollection:true,volumeCount:all.filter(volume=>volume.collectionId===book.collectionId).length}])).values()];
  const collection=collectionGroups.find(book=>book.id===activeCollectionId);
  const childBooks=collection?all.filter(book=>book.collectionId===activeCollectionId).sort((a,b)=>(Number(a.volumeNumber)||0)-(Number(b.volumeNumber)||0)):[];
  let books=collection?childBooks.filter(book=>!query||normalizeSearchText([book.title,book.arabicTitle,book.author].join(' ')).includes(query)):all.filter(book=>!book.collectionId&&(selectedCategory==='all'||(book.category||'other')===selectedCategory)).filter(book=>!query||normalizeSearchText([book.title,book.arabicTitle,book.author,localized(book,'title'),localized(book,'author')].join(' ')).includes(query));
  if(!collection&&(!selectedCategory||selectedCategory==='all'||collectionGroups.some(group=>group.category===selectedCategory)))books=[...collectionGroups.filter(group=>(selectedCategory==='all'||group.category===selectedCategory)&&(!query||normalizeSearchText([group.title,group.arabicTitle,group.author].join(' ')).includes(query)||all.some(child=>child.collectionId===group.id&&normalizeSearchText([child.title,child.arabicTitle,child.author].join(' ')).includes(query)))),...books];
  const heading=document.querySelector('.list-heading');heading.textContent=collection?collection.title:categoryLabel(selectedCategory);
  let back=document.querySelector('#collection-back');
  if(collection){if(!back){back=document.createElement('button');back.id='collection-back';back.type='button';back.className='collection-back';document.querySelector('.list-heading-row').prepend(back);back.addEventListener('click',()=>{activeCollectionId='';searchInput.value='';renderBooks()})}back.textContent=`← ${categoryLabel(collection.category)}`;back.classList.remove('hidden')}
  else if(back)back.classList.add('hidden');
  document.querySelector('#delete-all').classList.toggle('hidden',collection);
  drawBookCards(books);
}
let activeCollectionId='';
function openCollection(id){activeCollectionId=id;selectedCategory='hadith';searchInput.value='';renderBooks();window.scrollTo({top:0,behavior:'smooth'})}
function drawBookCards(books){
  coverLoadSequence++;coverObjectUrls.forEach(url=>URL.revokeObjectURL(url));coverObjectUrls=[];
  grid.innerHTML=books.map(book=>`<article class="book-card"><div class="book-cover" data-open="${escapeHTML(book.id)}" role="button" tabindex="0" aria-label="${escapeHTML(localized(book,'title'))}"><img class="book-cover-image hidden" alt="${escapeHTML(localized(book,'title'))}" /><span class="cover-brand">SUMNO</span><span class="cover-arabic" dir="rtl">${escapeHTML(book.arabicTitle||'')}</span><span class="cover-title">${escapeHTML(localized(book,'title'))}</span><span class="cover-author">${escapeHTML(localized(book,'author'))}</span></div><div class="card-body"><p class="card-category">${escapeHTML(categoryLabel(book.category||'other'))}</p><h3 class="card-title">${escapeHTML(localized(book,'title'))}</h3><p class="card-author">${escapeHTML(localized(book,'author'))}</p>${book.description?`<p class="card-description">${escapeHTML(book.description)}</p>`:''}${book.isCollection?`<div class="card-footer collection-footer">${book.volumeCount||0} томов</div>`:`<div class="card-footer"><button type="button" class="manage-book" data-edit="${escapeHTML(book.id)}" aria-label="${escapeHTML(tr('edit'))}" title="${escapeHTML(tr('edit'))}">${escapeHTML(tr('edit'))}</button><button type="button" class="delete-book" data-delete="${escapeHTML(book.id)}" aria-label="${escapeHTML(tr('delete'))}" title="${escapeHTML(tr('delete'))}">×</button></div>`}</div></article>`).join('');
  const sequence=coverLoadSequence;grid.querySelectorAll('.book-cover').forEach(async cover=>{const book=books.find(item=>item.id===cover.dataset.open);if(!bookHasCover(book))return;try{const file=await getCoverFile(book);if(!file||sequence!==coverLoadSequence)return;const url=URL.createObjectURL(file);coverObjectUrls.push(url);const image=cover.querySelector('.book-cover-image');image.src=url;image.classList.remove('hidden');cover.classList.add('has-cover')}catch{}});
  document.querySelector('#empty-state').classList.toggle('hidden',books.length>0);
  document.querySelector('#delete-all').disabled=books.length===0;
  grid.querySelectorAll('[data-open]').forEach(cover=>{const open=()=>{const book=books.find(item=>item.id===cover.dataset.open);if(book?.isCollection)openCollection(book.id);else openBook(cover.dataset.open)};cover.addEventListener('click',open);cover.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open()}})});
  grid.querySelectorAll('[data-edit]').forEach(button=>button.addEventListener('click',()=>editBook(button.dataset.edit)));
  grid.querySelectorAll('[data-delete]').forEach(button=>button.addEventListener('click',e=>{e.stopPropagation();deleteBook(button.dataset.delete)}));
  updateAdminControls();
}
function bookHasCover(book){return Boolean(book?.coverKey||book?.coverUrl)}
async function searchSelectedBookPages(){
  const sequence=++pageSearchSequence;const query=normalizeSearchText(document.querySelector('#page-search-input').value);const status=document.querySelector('#page-search-status');const results=document.querySelector('#page-search-results');results.innerHTML='';
  if(query.length<2){status.textContent='';return}
  const book=currentBook;if(!bookHasPdf(book)||book?.sourceUrl){status.textContent='';return}
  status.textContent=tr('searching');
  try{
    const pages=await getPdfPagesText(book);if(sequence!==pageSearchSequence||currentBook?.id!==book.id)return;
    const words=query.split(/\s+/).filter(Boolean);const found=pages.filter(page=>words.every(word=>page.text.includes(word))).map(page=>page.number);
    status.textContent=found.length?tr('pagesFound').replace('{count}',String(found.length)):tr('noPageMatches');
    results.innerHTML=found.map(page=>`<button type="button" class="page-hit" data-jump-page="${page}">${escapeHTML(tr('page'))} ${page}</button>`).join('');
    results.querySelectorAll('[data-jump-page]').forEach(button=>button.addEventListener('click',()=>openPdfPage(Number(button.dataset.jumpPage))));
  }catch{if(sequence===pageSearchSequence)status.textContent=tr('searchUnavailable')}
}
function openPdfPage(pageNumber){
  if(!activePdfUrl||!activePdfFile||!bookHasPdf(currentBook))return;
  const previousUrl=activePdfUrl;activePdfUrl=URL.createObjectURL(activePdfFile);
  const page=Math.max(1,Math.floor(pageNumber));document.querySelector('#pdf-frame').src=`${activePdfUrl}#page=${page}&view=fit&toolbar=0&navpanes=0`;
  setTimeout(()=>URL.revokeObjectURL(previousUrl),5000);
}
function openBook(id,pageNumber=1){
  const book=allBooks().find(item=>item.id===id);if(!book)return;currentBook=book;
  pageSearchSequence++;clearTimeout(pageSearchTimer);document.querySelector('#page-search-input').value='';document.querySelector('#page-search-status').textContent='';document.querySelector('#page-search-results').innerHTML='';document.querySelector('#page-search').classList.toggle('hidden',!bookHasPdf(book)||Boolean(book.sourceUrl));
  releasePdfView();
  document.querySelector('.app-shell').classList.add('reading-mode');
  document.querySelector('#reader-title').textContent=localized(book,'title');
  document.querySelector('#reader-author').textContent=localized(book,'author');
  document.querySelector('#reader-file-status').textContent=tr(bookHasPdf(book)?'pdfBook':'sample');
  const description=document.querySelector('#reader-description');description.textContent=book.description||'';description.classList.toggle('hidden',!book.description);
  const sourceLink=document.querySelector('#reader-source');sourceLink.href=book.sourceUrl||'#';sourceLink.classList.toggle('hidden',!book.sourceUrl);
  const sourceCitation=document.querySelector('#reader-source-citation');sourceCitation.href=book.sourcePage||'#';sourceCitation.classList.toggle('hidden',!book.sourcePage||!book.sourceUrl);
  document.querySelector('#reader-source-note').classList.toggle('hidden',!book.sourceUrl);
  const fileViewer=document.querySelector('#file-viewer');const readingLayout=document.querySelector('.reading-layout');
  if(bookHasPdf(book)&&!book.sourceUrl){fileViewer.classList.remove('hidden');readingLayout.classList.add('hidden');loadPdfBook(book,pageNumber).catch(()=>{if(currentBook?.id===book.id){fileViewer.classList.add('hidden');readingLayout.classList.remove('hidden');showToast(tr('fileMissing'))}})}
  else if(book.sourceUrl){fileViewer.classList.add('hidden');readingLayout.classList.add('hidden')}
  else{fileViewer.classList.add('hidden');readingLayout.classList.remove('hidden');document.querySelector('#translation-text').innerHTML=(book.translation||'').split('\n\n').map(p=>`<p>${escapeHTML(p)}</p>`).join('');document.querySelector('#arabic-text').innerHTML=(book.arabic||'').split('\n\n').map(p=>`<p>${escapeHTML(p)}</p>`).join('')}
  document.querySelector('#library-view').classList.add('hidden');
  document.querySelector('#reader-view').classList.remove('hidden');
  history.replaceState(null,'','#read-'+encodeURIComponent(id));window.scrollTo({top:0,behavior:'smooth'});
}
function backToLibrary(){if(currentBook?.collectionId)activeCollectionId=currentBook.collectionId;releasePdfView();document.querySelector('.app-shell').classList.remove('reading-mode');document.querySelector('#reader-view').classList.add('hidden');document.querySelector('#library-view').classList.remove('hidden');renderBooks();history.replaceState(null,'','#library');window.scrollTo({top:0,behavior:'smooth'})}
searchInput.addEventListener('input',renderBooks);
document.querySelector('#page-search-input').addEventListener('input',()=>{clearTimeout(pageSearchTimer);pageSearchTimer=setTimeout(searchSelectedBookPages,250)});
document.querySelector('#language-select').addEventListener('change',e=>applyLanguage(e.target.value));
document.querySelector('#theme-toggle').addEventListener('click',()=>applyTheme(document.documentElement.dataset.theme==='dark'?'light':'dark'));
document.querySelector('#brand-home').addEventListener('click',e=>{e.preventDefault();backToLibrary()});
document.querySelector('#back-to-library').addEventListener('click',backToLibrary);
document.querySelector('#add-book').addEventListener('click',()=>requestAdminAccess(openBookForm));
document.querySelector('#delete-all').addEventListener('click',deleteAllBooks);
document.querySelector('#admin-key-form').addEventListener('submit',async e=>{
  e.preventDefault();const key=document.querySelector('#admin-key-input').value.trim();if(!key)return;
  const submit=document.querySelector('#admin-submit');submit.disabled=true;await verifyAdmin(key);submit.disabled=false;
});
function cancelAdminAccess(){pendingAdminAction=null;document.querySelector('#admin-dialog').close()}
document.querySelector('#admin-cancel').addEventListener('click',cancelAdminAccess);
document.querySelector('#admin-cancel-action').addEventListener('click',cancelAdminAccess);
document.querySelector('[name="bookFile"]').addEventListener('change',e=>{const input=e.currentTarget;input.setCustomValidity('');document.querySelector('#selected-file-name').textContent=input.files[0]?.name||''});
document.querySelector('[name="coverFile"]').addEventListener('change',e=>{document.querySelector('#selected-cover-name').textContent=e.currentTarget.files[0]?.name||''});
document.querySelector('#add-form').addEventListener('submit',async e=>{
  const form=e.currentTarget;
  if(e.submitter?.value==='cancel'){e.preventDefault();document.querySelector('#add-dialog').close();return}
  e.preventDefault();if(!form.reportValidity())return;const data=new FormData(form);
  const selectedFile=form.elements.bookFile.files?.[0]||null;
  const selectedCover=form.elements.coverFile.files?.[0]||null;
  const sourceUrl=String(data.get('sourceUrl')||'').trim();
  if(!selectedFile&&!sourceUrl&&!editingBookId){form.elements.bookFile.setCustomValidity(tr('fileRequired'));form.reportValidity();return}
  if(selectedFile&&!selectedFile.name.toLowerCase().endsWith('.pdf')){form.elements.bookFile.setCustomValidity(tr('invalidPdf'));form.reportValidity();return}
  if(selectedCover&&!/\.(jpe?g|png|webp)$/i.test(selectedCover.name)){showToast(tr('invalidCover'));return}
  if(selectedCover&&selectedCover.size>5*1024*1024){showToast(tr('coverTooLarge'));return}
  const id=editingBookId||'added-'+Date.now();
  const original=editingBookId?allBooks().find(item=>item.id===editingBookId):null;
  if(sharedApiBase){
    const payload=new FormData();['title','category','arabicTitle','author','description','sourceUrl','collectionTitle','collectionArabicTitle','collectionAuthor','collectionDescription','volumeNumber','sourcePage'].forEach(key=>payload.append(key,String(data.get(key)||'').trim()));
    const groupTitle=String(data.get('collectionTitle')||'').trim();payload.append('collectionId',groupTitle?normalizeSearchText(groupTitle).replace(/\s+/g,'-'):'');
    if(selectedFile)payload.append('bookFile',selectedFile);if(selectedCover)payload.append('coverFile',selectedCover);
    const isEditing=Boolean(editingBookId);const url=isEditing?`${sharedApiBase}/api/books/${encodeURIComponent(id)}`:`${sharedApiBase}/api/books`;
    try{
      const response=await fetch(url,{method:isEditing?'PATCH':'POST',headers:{'X-Sumno-Admin-Key':sharedAdminKey},body:payload});if(!response.ok)throw new Error();
      const saved=normalizeSharedBook(await response.json());sharedBooks=isEditing?sharedBooks.map(book=>book.id===saved.id?saved:book):[saved,...sharedBooks];
      editingBookId=null;form.reset();document.querySelector('#add-dialog').close();searchInput.value='';renderBooks();showToast(tr(isEditing?'updated':'added'));
    }catch{showToast(tr('sharedSaveFailed'))}return;
  }
  if(selectedFile){try{await savePdfFile(id,selectedFile);pdfPageTextCache.delete(id)}catch{showToast(tr('fileMissing'));return}}
  const coverKey=selectedCover?`cover-${id}`:original?.coverKey||'';
  if(selectedCover){try{await savePdfFile(coverKey,selectedCover)}catch{showToast(tr('coverSaveFailed'));return}}
  const groupTitle=String(data.get('collectionTitle')||'').trim();
  const book={id,title:String(data.get('title')||'').trim(),category:String(data.get('category')||'other'),arabicTitle:String(data.get('arabicTitle')||'').trim(),author:String(data.get('author')||'').trim(),description:String(data.get('description')||'').trim(),sourceUrl,sourcePage:String(data.get('sourcePage')||'').trim(),collectionId:groupTitle?normalizeSearchText(groupTitle).replace(/\s+/g,'-'):'',collectionTitle:groupTitle,collectionArabicTitle:String(data.get('collectionArabicTitle')||'').trim(),collectionAuthor:String(data.get('collectionAuthor')||'').trim(),collectionDescription:String(data.get('collectionDescription')||'').trim(),volumeNumber:String(data.get('volumeNumber')||'').trim(),fileKey:selectedFile?id:original?.fileKey||'',fileUrl:selectedFile?'':original?.fileUrl||'',fileName:selectedFile?.name||original?.fileName||'',coverKey,coverFileName:selectedCover?.name||original?.coverFileName||'',translation:original?.translation||'',arabic:original?.arabic||'',_edited:true};
  if(!editingBookId)extraBooks=[book,...extraBooks];
  else if(extraBooks.some(item=>item.id===id))extraBooks=extraBooks.map(item=>item.id===id?book:item);
  else bookOverrides[id]=book;
  localStorage.setItem(storageKey,JSON.stringify(extraBooks));localStorage.setItem(overridesKey,JSON.stringify(bookOverrides));
  const wasEditing=Boolean(editingBookId);editingBookId=null;form.reset();document.querySelector('#add-dialog').close();searchInput.value='';renderBooks();showToast(tr(wasEditing?'updated':'added'));
});
if(window.Telegram?.WebApp){const webapp=window.Telegram.WebApp;webapp.ready();webapp.expand();}
applyLanguage(currentLanguage);applyTheme(localStorage.getItem(themeKey)||'dark');
renderBooks();
if(sharedApiBase)fetchSharedBooks().then(()=>{if(new URLSearchParams(location.search).get('admin')==='1'&&!sharedAdminVerified)requestAdminAccess(()=>{})});
if(location.hash.startsWith('#read-'))openBook(decodeURIComponent(location.hash.slice(6)));
