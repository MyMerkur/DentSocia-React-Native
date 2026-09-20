const screen=document.getElementById('screen');
let current=PAGES[location.hash.slice(1)]?location.hash.slice(1):'B01';
let activeNav='B01';
const roots=['B01','C01','F01','I06','E01'];
const parent={A01:'B01',A02:'A01',A03:'A02',A04:'A03',A05:'E01',A06:'A05',A07:'A05',A08:'E01',B02:'B01',B02D:'B02',B03:'B01',B04:'B01',B05:'B04',B06:'B05',B07:'B04',B07A:'B07',B08:'B07',B09:'B08',C02:'C01',C02B:'C01',C03:'C02',C04:'C01',C05:'C04',C06:'C01',C07:'C06',C08:'C01',C09:'C01',C10:'C04',D01:'D11',D02:'D01',D03:'D02',D04:'D03',D05:'D04',D06:'D01',D07:'D06',D08:'D01',D09:'D11',D10:'D09',D11:'E01',D12:'D11',E02:'E01',E03:'E01',E04:'E03',E05:'E01',E06:'B01',E07:'E01',E08:'E07',E09:'F01',E10:'E09',F02:'F01',F03:'F02',F04:'F03',F05:'F02',F06:'E09',F07:'F06',F08:'E09',F09:'F08',G01:'F01',G02:'G01',G03:'G01',G04:'G01',G05:'G04',G06:'G03',H01:'F01',H02:'H01',H03:'H01',H04:'H01',H05:'H04',I01:'E01',I02:'D11',I03:'I01',I04:'I03',I05:'B01',I07:'I06',I08:'E01',I09:'E06',I10:'E01',I11:'B01'};
const roleLabels={hekim:'Diş hekimi',asistan:'Asistan',teknisyen:'Diş teknisyeni',klinik:'Klinik',firma:'Firma',dernek:'Dernek'};
let uploadImages={};
try{history.replaceState({dsIndex:0},'',location.hash||'#B01');}catch(e){}
function pageRoleNote(p){if(!p.role)return '';const allowed=p.role==='Kurum'?employer():p.role==='Eğitmen'?demo.instructor:p.role==='Yönetici'?demo.admin:demo.role==='dernek';return allowed?'':`<p class="role-note">${p.role} görünümü · Bu ekranı ilgili hesabın tasarımı olarak inceliyorsun.</p>`;}
function determineNav(id){if(roots.includes(id))return id;if(id[0]==='C'||id[0]==='D')return 'C01';if(id[0]==='F'||id[0]==='G'||id[0]==='H')return 'F01';if(id[0]==='E'||id[0]==='A')return 'E01';if(['I06','I07'].includes(id))return 'I06';return activeNav;}
function render(){
 const p=PAGES[current]||PAGES.B01; activeNav=determineNav(current);
 document.getElementById('phone').dataset.section=current[0];
 document.getElementById('phone').dataset.page=current;
 document.title=`DentSocia · ${p.title} — Önizleme`;
 document.getElementById('screen-code').textContent=current;
 document.getElementById('screen-title').textContent=p.title;
 document.getElementById('page-notes').innerHTML=`<b>${esc(p.title)}</b><p>${esc(p.notes||'Tam sayfa tasarımı. Düğmelerle akışa devam edebilir veya soldaki listeden başka bir ekrana geçebilirsin.')}</p>${p.role?`<p>Hedef hesap: ${esc(p.role)}</p>`:''}`;
 const isRoot=roots.includes(current)||current==='D01';
 document.getElementById('apphead').innerHTML=isRoot?`<div class="header-left"><button class="iconbtn" data-do="open-drawer" aria-label="Menü">${icon('menu')}</button>${current==='B01'?'<span class="wordmark">dentsocia<span>.</span></span>':`<span class="page-head-title">${p.title}</span>`}</div><button class="iconbtn" data-go="I05" aria-label="Bildirimler">${icon('bell')}<span class="dot"></span></button>`:`<button class="iconbtn" data-do="back" aria-label="Geri">${icon('back')}</button><span class="page-head-title">${p.title}</span><button class="iconbtn" data-do="open-drawer" aria-label="Menü">${icon('menu')}</button>`;
 let html='';
 if(demo.state==='normal')html=pageRoleNote(p)+p.render();
 else if(demo.state==='loading')html='<div class="content" aria-label="Yükleniyor"><div class="skeleton" style="width:60%"></div><div class="skeleton"></div><div class="skeleton tall"></div><div class="skeleton"></div><div class="skeleton" style="width:75%"></div><p class="small muted">Yükleniyor…</p><button class="textbtn" data-do="reset-state">İçeriği göster</button></div>';
 else {const variants={empty:['Henüz içerik yok.','İlk işleminden sonra bu alan dolacak.','İçerikli görünümü gör'],error:['Bağlantı kurulamadı.','Bilgilerini kaybetmeden yeniden deneyebilirsin.','Tekrar dene'],locked:['Doğrulama gerekli.','Bu işlem hesabının rolüne veya doğrulama düzeyine bağlı.','Doğrulama merkezine git'],disabled:['Bu özellik henüz açık değil.','Modül tasarım kapsamındadır; canlı sürümde erişim kapalı olabilir.','Tasarım örneğini gör']};const [title,body,cta]=variants[demo.state];html=`<div class="emptyview">${icon(demo.state==='locked'?'shield':'compass')}<h2>${title}</h2><p>${body}</p><button class="button" ${demo.state==='locked'?'data-do="go-kyc"':'data-do="reset-state"'}>${cta}</button></div>`;}
 screen.innerHTML=html;
 screen.querySelectorAll('[data-icon]').forEach(e=>e.innerHTML=icon(e.dataset.icon));
 screen.querySelectorAll('[data-upload-preview]').forEach(e=>{const data=uploadImages[e.dataset.uploadPreview];if(data)e.innerHTML=`<img style="max-width:100%;max-height:140px" src="${data}" alt="Seçilen dosya"><button type="button" class="textbtn" data-remove-upload="${e.dataset.uploadPreview}">Kaldır</button>`;});
 if(current==='B06'){const slot=screen.querySelector('.media-placeholder');const images=['before','during','after'].filter(k=>uploadImages[k]);if(images.length&&slot){slot.className='photo-strip';slot.innerHTML=images.map(k=>`<img src="${uploadImages[k]}" alt="${({before:'Önce',during:'Süreç',after:'Sonra'})[k]}">`).join('');}}
 document.getElementById('main-nav').hidden=!!p.auth;
 document.getElementById('main-nav').innerHTML=roots.map((id,i)=>`<button data-go="${id==='C01'&&employer()?'D01':id}" class="${activeNav===id?'active':''}" ${activeNav===id?'aria-current="page"':''}>${icon(['home','briefcase','compass','message','user'][i])}${['Akış','Kariyer','Keşfet','Mesajlar','Profil'][i]}</button>`).join('');
 document.querySelectorAll('[data-catalog]').forEach(b=>{b.classList.toggle('selected',b.dataset.go===current);if(b.dataset.go===current)b.closest('details').open=true;});
 renderDrawer();
}
function go(id,{preserveState=false}={}){if(!PAGES[id])throw new Error('Unknown page '+id);closeDrawer();current=id;if(!preserveState){demo.state='normal';document.getElementById('preview-state').value='normal';}const idx=(history.state?.dsIndex||0)+1;history.pushState({dsIndex:idx},'','#'+id);render();screen.scrollTop=0;screen.focus({preventScroll:true});}
function back(){if((history.state?.dsIndex||0)>0)history.back();else go(parent[current]||'B01');}
window.addEventListener('popstate',()=>{current=PAGES[location.hash.slice(1)]?location.hash.slice(1):'B01';demo.state='normal';document.getElementById('preview-state').value='normal';closeDrawer();render();screen.scrollTop=0;});
window.addEventListener('hashchange',()=>{const id=location.hash.slice(1);if(PAGES[id]&&current!==id){current=id;demo.state='normal';render();screen.scrollTop=0;}});
function renderCatalog(query=''){const q=query.toLocaleLowerCase('tr');document.getElementById('catalog-list').innerHTML=Object.entries(GROUPS).map(([group,title])=>{const items=Object.values(PAGES).filter(p=>p.group===group&&(!q||(p.id+' '+p.title).toLocaleLowerCase('tr').includes(q)));return items.length?`<details ${q||current[0]===group?'open':''}><summary>${group} · ${title}</summary>${items.map(p=>`<button data-catalog data-go="${p.id}" class="${p.id===current?'selected':''}"><span>${p.id}</span>${p.title}</button>`).join('')}</details>`:'';}).join('');document.getElementById('screen-count').textContent=Object.keys(PAGES).length+' ekran';}
function renderDrawer(){const items=[['Kimlik Doğrulama','A05','shield'],['Eşleşmelerim','C09','compass'],['Aboneliğim','I01','card'],['Kurslar','G01','course'],['Etkinlikler','H01','ticket'],...(employer()?[['İşletme','D11','briefcase']]:[]),...(demo.admin?[['Yönetici Paneli','I10','shield']]:[]),['Tasarım Önizleme','I11','compass']];document.getElementById('drawer-content').innerHTML=items.map(([t,id,i])=>`<button class="menuitem" data-go="${id}">${icon(i)}${t}</button>`).join('')+`<hr><button class="menuitem danger" data-go="I08L">${icon('logout')}Çıkış Yap</button><button class="menuitem danger" data-go="I08D">${icon('trash')}Hesabımı Sil</button>`;}
function openDrawer(){demo.drawer=true;document.getElementById('drawer-layer').hidden=false;screen.inert=true;document.getElementById('main-nav').inert=true;document.getElementById('drawer-layer').querySelector('.drawer button').focus();}
function closeDrawer(){demo.drawer=false;document.getElementById('drawer-layer').hidden=true;screen.inert=false;document.getElementById('main-nav').inert=false;}
function result(title,body,next='B01'){demo.result={title,body,next};go('I04R');}
function collect(form){const data=new FormData(form);for(const [name,value] of data.entries()){if(value instanceof File)continue;demo.form[name]=data.getAll(name).length>1?data.getAll(name):value;}form.querySelectorAll('input[type=checkbox]').forEach(i=>{const group=form.querySelectorAll(`input[type=checkbox][name="${i.name}"]`);demo.form[i.name]=group.length>1?Array.from(group).filter(x=>x.checked).map(x=>x.value):i.checked;});return data;}
const actions={
 'open-drawer':openDrawer,'close-drawer':closeDrawer,back,
 'reset-state':()=>{demo.state='normal';document.getElementById('preview-state').value='normal';render();},
 'go-kyc':()=>go('A05'),
 'publish-case':()=>result('Vakan paylaşıldı.','Örnek paylaşım tamamlandı. Canlı akışa veri gönderilmedi.','B01'),
 'publish-job':()=>result('İlanın yayınlandı.','İlanı yönetebilir ve gelen başvuruları inceleyebilirsin.','D01'),
 'delete-search':()=>result('Kayıtlı arama kaldırıldı.','Önizleme işlemi tamamlandı.','C07'),
 'skip-job':()=>{demo.emptyDeck=true;render();},'reset-deck':()=>{demo.emptyDeck=false;render();},
 'like-job':()=>result('Karşılıklı ilgi oluştu.','Örnek eşleşme: Mavi Klinik · Diş Hekimi.','C09'),
 'verify-yes':()=>result('Yanıtın kaydedildi.','İlan koşullarının karşılandığını belirttin.','C04'),
 'verify-no':()=>result('Yanıtın kaydedildi.','İlan koşullarının karşılanmadığını belirttin.','C04'),
 'extend-job':()=>result('İlan süresi uzatıldı.','İlanın örnek bitiş tarihi güncellendi.','D01'),
 'toggle-job':()=>{demo.jobStatus=demo.jobStatus==='Açık'?'Manuel kapatıldı':'Açık';render();},
 'accept-application':()=>{demo.applicationStatus='Onaylandı';render();},'reject-application':()=>{demo.applicationStatus='Reddedildi';render();},
 'fill-job':()=>{demo.jobStatus='Pozisyon doldu';result('Pozisyon doldu.','Onaylanan aday işe alım için işaretlendi.','D01');},
 'unlock':()=>{demo.unlocked=true;render();},
 'approve-affiliation':()=>{demo.affiliated=true;render();},
 'reject-affiliation':()=>result('Bağlantı talebi reddedildi.','Örnek talep güncellendi.','D12'),
 'request-affiliation':()=>result('Talebin gönderildi.','Kurum onayladığında bağlantın profilinde görünür.','E05'),
 'leave-org':()=>{demo.affiliated=false;result('Kurum bağlantın kaldırıldı.','Profilindeki kurum bağlantısı güncellendi.','E05');},
 'remove-experience':()=>result('Deneyim kaldırıldı.','Örnek deneyim kaydı kaldırıldı.','E03'),
 'reference-visibility':()=>{demo.referenceHidden=!demo.referenceHidden;render();},
 'request-reference':()=>result('Referans isteğin gönderildi.','Yanıt geldiğinde referanslarından yönetebilirsin.','E07'),
 'join-hub':()=>{demo.joined=true;render();},'leave-hub':()=>{demo.joined=false;render();},
 'close-vote':()=>result('Oylama kapatıldı.','Yeni oy alınmaz; örnek sonuçlar görüntülenebilir.','F07'),
 'cancel-dues':()=>result('Aidat iptali tamamlandı.','Bu yalnızca iptal sonucu önizlemesidir.','F08'),
 'enroll':()=>{demo.enrolled=true;result('Eğitime kaydoldun.','Katılımını Eğitimlerim bölümünden takip edebilirsin.','G03');},
 'complete-course':()=>result('Eğitim tamamlandı.','Örnek katılımcı sertifikası hazırlandı.','G06'),
 'share-certificate':()=>result('Paylaşım önizlemesi','Sertifika doğrulama bağlantısı sistem paylaşım menüsünde yer alır. Bu taslak bir kişiye gönderim yapmaz.','G06V'),
 'share-ticket':()=>result('Bilet paylaşım önizlemesi','QR bilet ve doğrulama bağlantısı paylaşılabilir. Bu taslak bir kişiye gönderim yapmaz.','H03T'),
 'scan-ticket':()=>{demo.checked=true;go('H05R');},
 'payment-success':()=>go('I04'),
 'cancel-subscription':()=>result('İptal talebi alındı.','Üyelik dönemine ait erişim bilgileri burada gösterilir.','I01'),
 'approve-kyc':()=>result('Belge onaylandı.','Kullanıcının örnek doğrulama düzeyi güncellendi.','I10'),
 'reject-kyc':()=>result('Belge reddedildi.','İnceleme notu kullanıcıya gösterilir.','I10'),
 'resolve-report':()=>result('Şikâyet çözüldü.','İnceleme kuyruğu güncellendi.','I10'),
 'dismiss-report':()=>result('Şikâyet reddedildi.','İnceleme kuyruğu güncellendi.','I10')
};
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
 if(b.dataset.go){go(b.dataset.go);return;}if(b.dataset.do){actions[b.dataset.do]?.();return;}
 if(b.dataset.action){const map={compose:'B04',case:'B03',message:'I07',article:'B02D'};if(b.dataset.action==='message')demo.thread='case';go(map[b.dataset.action]||'B01');return;}
 if(b.dataset.feed){go(b.dataset.feed==='cases'?'B01':'B02');return;}
 if(b.dataset.pay){demo.payment=b.dataset.pay;go('I03');return;}
 if(b.dataset.thread){demo.thread=b.dataset.thread;go('I07');return;}
 if(b.dataset.filterThread){demo.threadFilter=b.dataset.filterThread;render();return;}
 if(b.dataset.removeUpload){delete uploadImages[b.dataset.removeUpload];render();}
});
document.addEventListener('submit',e=>{const f=e.target;if(!f.matches('form'))return;e.preventDefault();const data=collect(f),action=f.dataset.submit;const fail=text=>{let error=f.querySelector('.form-feedback');if(!error){error=document.createElement('div');f.append(error);}error.className='form-feedback form-error';error.setAttribute('role','alert');error.textContent=text;};
 if(action==='register'){const pass=String(data.get('password'));if(pass!==data.get('passwordConfirm'))return fail('Şifreler eşleşmiyor.');if(pass.length<8||!/[A-Z]/.test(pass)||!/[a-z]/.test(pass)||!/[0-9]/.test(pass))return fail('En az 8 karakter, bir büyük harf, bir küçük harf ve bir rakam kullan.');}
 if(action==='invite'){if(data.get('inviteCode')!=='DENT-2026')return fail('Örnek kod geçersiz. DENT-2026 koduyla başarılı durumu görebilirsin.');demo.instructor=true;document.getElementById('instructor').checked=true;}
 if(action==='job-finance'){if(Number(data.get('salaryMin'))>Number(data.get('salaryMax')))return fail('En az maaş, en çok maaştan büyük olamaz.');if(Number(data.get('premiumPercentage'))>100)return fail('Prim yüzdesi 100’den büyük olamaz.');}
 if(action==='apply'){demo.applied=true;return result('Başvurun gönderildi.','Örnek başvurunu Başvurularım bölümünden takip edebilirsin.','C05');}
 if(action==='message'){const text=String(data.get('messageBody')||'').trim();if(!text)return;demo.sentMessages.push({thread:demo.thread,text});render();screen.scrollTop=screen.scrollHeight;return;}
 if(action==='vote'){demo.voted=true;render();return;}
 if(action==='hub-post'){demo.joined=true;go('F03');return;}
 if(action==='delete-account'){if(!demo.form.deleteAcknowledged)return fail('Önce sonuçları anladığını işaretle.');return result('Hesap silme sonucu','Gerçek hesapta hiçbir değişiklik yapılmadı.','A01');}
 if(action==='report')return result('Bildirimin alındı.','Örnek şikâyet incelemeye gönderildi.','B01');
 if(action==='reference')return result('Referans gönderildi.','Örnek referans profil sahibine iletildi.','E07');
 if(action==='review')return result('Değerlendirme kaydedildi.','Örnek kurum değerlendirmesi tamamlandı.','E10');
 if(action==='send-invite')return result('Davet oluşturuldu.','Bu prototip e-posta göndermez. Örnek davet 14 gün geçerlidir.','I10I');
 if(action==='dues-plan')return result('Aidat planı oluşturuldu.','Örnek plan abone görünümünde gösterilebilir.','F09');
 go(f.dataset.next||'B01');
});
document.addEventListener('input',e=>{const t=e.target;if(t.id==='screen-search')renderCatalog(t.value);else if(t.name&&t.type!=='file'&&t.type!=='checkbox'&&t.type!=='radio'&&t.type!=='password')demo.form[t.name]=t.value;});
document.addEventListener('change',e=>{const t=e.target;if(t.id==='preview-role'){demo.role=t.value;render();}else if(t.id==='preview-state'){demo.state=t.value;render();}else if(t.id==='instructor'){demo.instructor=t.checked;render();}else if(t.id==='admin'){demo.admin=t.checked;render();}else if(t.type==='file'&&t.files?.[0]){const file=t.files[0],container=document.querySelector(`[data-upload-preview="${t.name}"]`);if(file.type.startsWith('image/')){const reader=new FileReader();reader.onload=()=>{uploadImages[t.name]=reader.result;if(container)container.innerHTML=`<img style="max-width:100%;max-height:140px" src="${reader.result}" alt="Seçilen görsel"><button type="button" class="textbtn" data-remove-upload="${t.name}">Kaldır</button>`;};reader.readAsDataURL(file);}else if(container){container.textContent=file.name+' seçildi';}}else if(t.closest('form'))collect(t.closest('form'));});
document.getElementById('catalog-toggle').addEventListener('click',()=>document.querySelector('.catalog').classList.toggle('visible'));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&demo.drawer){closeDrawer();document.querySelector('[data-do="open-drawer"]').focus();}if(e.key==='Tab'&&demo.drawer){const buttons=Array.from(document.querySelectorAll('.drawer button'));if(e.shiftKey&&document.activeElement===buttons[0]){e.preventDefault();buttons.at(-1).focus();}else if(!e.shiftKey&&document.activeElement===buttons.at(-1)){e.preventDefault();buttons[0].focus();}}});
renderCatalog();render();
