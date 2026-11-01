/* TAM Real Estate Admin - Sample data: seedDB() builds the demo database (staff, clients, inquiries, chats, downloads...) from SITE. */
"use strict";
/* ================= sample data =================
   Listings, articles, the About text, services, gallery captions, documents and contact details come from the
   website file (3rd draft). Staff, clients, requests, chats and downloads are invented examples so every screen
   shows how it works. Each copy of the dashboard gets sample people and messages in its own language. */
function rng(seed){ return function(){ seed |= 0; seed = seed + 0x6D2B79F5 | 0; var x = Math.imul(seed ^ seed >>> 15, 1 | seed); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; }; }
function TX(k){ var v = SITE.text[k]; return {en:v.en, ar:v.ar}; }
function W2(k){ return {en:W[k][0], ar:W[k][1]}; }

function seedDB(){
  var R = rng(20261029), now = new Date(), nowMs = now.getTime(), LG = UI, li = LG==='ar' ? 1 : 0;
  function rint(a, b){ return a + Math.floor(R()*(b-a+1)); }
  function stampAt(daysAgo, h, m){
    var d;
    if(h==null) d = new Date(nowMs - daysAgo*DAY);
    else { d = new Date(nowMs - Math.round(daysAgo)*DAY); d.setHours(h, m||0, rint(0,59), 0); }
    if(d.getTime() > nowMs) d = new Date(nowMs - rint(5,40)*60e3);
    return d.toISOString();
  }
  function minsAgo(m){ return new Date(nowMs - m*60e3).toISOString(); }
  function plus(iso, hours){ var x = new Date(new Date(iso).getTime() + hours*36e5); if(x.getTime() > nowMs) x = new Date(nowMs - rint(3,30)*60e3); return x.toISOString(); }
  function workday(iso){ while(toDate(iso).getDay()===5) iso = addDays(iso, 1); return iso; }

  /* staff: only Super Admin and Admin accounts */
  var admins = [
    {id:'a1', name:'Khalid Al-Mansoori', nameAr:'خالد المنصوري', email:'superadmin@tam.com.qa', phone:'+974 5501 2201', title:'General Manager', titleAr:'المدير العام', role:'superadmin'},
    {id:'a2', name:'Nour Haddad', nameAr:'نور حداد', email:'admin@tam.com.qa', phone:'+974 5502 4410', title:'Operations Administrator', titleAr:'مسؤولة العمليات', role:'admin'},
    {id:'a3', name:'Hamad Al-Naimi', nameAr:'حمد النعيمي', email:'hamad.n@tam.com.qa', phone:'+974 5503 7782', title:'Leasing Manager', titleAr:'مدير التأجير', role:'admin'},
    {id:'a4', name:'Lina Farah', nameAr:'لينا فرح', email:'lina.f@tam.com.qa', phone:'+974 5506 8890', title:'Marketing Specialist', titleAr:'أخصائية تسويق', role:'admin'},
    {id:'a5', name:'Omar Benali', nameAr:'عمر بن علي', email:'omar.b@tam.com.qa', phone:'+974 5504 1196', title:'Leasing Consultant', titleAr:'مستشار تأجير', role:'admin', status:'disabled'}
  ];
  admins.forEach(function(a, i){
    a.password = DEMO_PASSWORD; a.status = a.status || 'active';
    a.createdAt = stampAt(210 - i*14, 10, 15); a.createdBy = i ? 'a1' : null;
    a.lastLogin = i===4 ? stampAt(41, 9, 5) : stampAt(i<2 ? 1 : rint(0,3), rint(8,10), rint(0,59));
    a.seenAt = stampAt(1.6);
  });

  /* clients: accounts created on the website (name, email, phone, password, consent) */
  var C = [
    ['Fatima Al-Kuwari','فاطمة الكواري','fatima.alkuwari@gmail.com','+974 5512 3381'],
    ['Mohammed Al-Marri','محمد المري','m.almarri@outlook.com','+974 6630 1147'],
    ['Sarah Thompson','سارة تومسون','sarah.thompson@brewlab.qa','+974 3304 7712'],
    ['Ahmed Hassan','أحمد حسن','ahmed.hassan85@yahoo.com','+974 5588 2093'],
    ['Priya Nair','بريا ناير','priya.nair@outlook.com','+974 7071 4456'],
    ['Abdulrahman Al-Sulaiti','عبدالرحمن السليطي','a.alsulaiti@gmail.com','+974 5003 9921'],
    ['Layla Mansour','ليلى منصور','layla.mansour@hotmail.com','+974 3361 5528'],
    ['James O’Connor','جيمس أوكونور','james.oconnor@gmail.com','+974 3390 1184'],
    ['Hessa Al-Mohannadi','حصة المهندي','hessa.m@outlook.com','+974 6655 0472'],
    ['Omar Farouk','عمر فاروق','omar.farouk@gmail.com','+974 5547 6610'],
    ['Rajesh Kumar','راجيش كومار','rajesh.kumar@yahoo.com','+974 7712 3309'],
    ['Maryam Al-Hajri','مريم الهاجري','maryam.alhajri@gmail.com','+974 5070 8845'],
    ['Youssef Amrani','يوسف العمراني','y.amrani@outlook.com','+974 3318 2276'],
    ['Elena Petrova','إيلينا بتروفا','elena.petrova@gmail.com','+974 3009 6651'],
    ['Khalifa Al-Emadi','خليفة العمادي','khalifa.emadi@gmail.com','+974 5566 1203'],
    ['Dana Haddad','دانة حداد','dana.haddad@hotmail.com','+974 6610 9937'],
    ['Tariq Mahmoud','طارق محمود','tariq.mahmoud@gmail.com','+974 5521 4480'],
    ['Aisha Al-Naimi','عائشة النعيمي','aisha.alnaimi@outlook.com','+974 3377 0815'],
    ['Daniel Weber','دانيال فيبر','daniel.weber@gmail.com','+974 3325 6672'],
    ['Reem Al-Khater','ريم الخاطر','reem.alkhater@gmail.com','+974 5530 2219'],
    ['Hassan El-Sayed','حسن السيد','hassan.elsayed@yahoo.com','+974 6602 7734'],
    ['Grace Mensah','غريس منسا','grace.mensah@gmail.com','+974 7005 3398'],
    ['Saad Al-Dosari','سعد الدوسري','saad.aldosari@gmail.com','+974 5591 6627'],
    ['Mona Khalil','منى خليل','mona.khalil@outlook.com','+974 3346 8851'],
    ['Bilal Qureshi','بلال قريشي','bilal.qureshi@gmail.com','+974 7730 2264'],
    ['Noor Al-Ansari','نور الأنصاري','noor.alansari@gmail.com','+974 5014 7790'],
    /* signed up but haven't sent a request yet */
    ['Marco Bianchi','ماركو بيانكي','marco.bianchi@gmail.com','+974 3367 2210'],
    ['Lulwa Al-Kuwari','لولوة الكواري','lulwa.alkuwari@gmail.com','+974 5546 7781'],
    ['Sophie Laurent','صوفي لوران','sophie.laurent@outlook.com','+974 3392 4471'],
    ['Abdullah Al-Marzouqi','عبدالله المرزوقي','a.almarzouqi@gmail.com','+974 5528 0094'],
    ['Reem Al-Shammari','ريم الشمري','reem.alshammari@hotmail.com','+974 6618 3350'],
    ['Kwame Asante','كوامي أسانتي','kwame.asante@gmail.com','+974 7015 8862']
  ];
  var NOREQ = {26:[38,36], 27:[47,12], 28:[63,60], 29:[76,41], 30:[92,90], 31:[108,105]};   /* [joined, last sign-in] days ago */
  var clients = C.map(function(c, i){
    return {id:'c'+(i+1), name:c[li], email:c[2], phone:c[3], lang:LG, password:'client-'+(i+1)+'-pass', consent:true, status:'active', failed:0, lockedUntil:null, createdAt:null, lastLogin:null, createdBy:null};
  });

  /* requests sent from property pages: [client, property, kind, days ago, status, extra] */
  var Q = [
    [0,'ww-villas','viewing',0.13,'new',{m:0}],
    [14,'ww-villas','enquiry',0.46,'new',{m:0}],
    [9,'ww-retail','enquiry',0.92,'new',{m:0, asg:'a1'}],
    [12,'vb26','viewing',1.37,'new',{m:0}],
    [17,'ww-apts','enquiry',2.15,'new',{m:0}],
    [25,'ww-villas','viewing',1.82,'contacted',{m:1, asg:'a3', notes:[1]}],
    [3,'ww-villas','viewing',2.6,'scheduled',{m:2, asg:'a3', ahead:2, slot:'afternoon', at:'16:00'}],
    [21,'ww-apts','viewing',3.05,'scheduled',{m:0, asg:'a2', ahead:1, slot:'evening', at:'17:30'}],
    [6,'vb26','viewing',3.4,'scheduled',{m:1, asg:'a2', ahead:3, slot:'morning', at:'10:00'}],
    [11,'ww-villas','viewing',4.1,'scheduled',{m:0, asg:'a3', ahead:5, slot:'morning', at:'09:30', notes:[8]}],
    [2,'ww-retail','viewing',4.6,'scheduled',{m:0, asg:'a1', ahead:6, slot:'afternoon', at:'13:00', notes:[4]}],
    [16,'ww-retail','enquiry',5.2,'contacted',{m:1, asg:'a1', notes:[3]}],
    [19,'ww-villas','enquiry',5.9,'contacted',{m:1, asg:'a4', notes:[2]}],
    [8,'ww-villas','viewing',6.3,'scheduled',{m:1, asg:'a3', ahead:8, slot:'evening', at:'16:30'}],
    [13,'vb26','enquiry',6.8,'closed',{m:1, asg:'a2', oc:'answered'}],
    [22,'ww-apts','viewing',7.5,'scheduled',{m:0, asg:'a2', ahead:10, slot:'morning', at:'11:00', notes:[9]}],
    [4,'ww-apts','enquiry',8.1,'contacted',{m:0, asg:'a2'}],
    [10,'ww-retail','viewing',8.9,'scheduled',{m:1, asg:'a1', ahead:12, slot:'afternoon', at:'14:00'}],
    [1,'ww-villas','viewing',9.6,'closed',{m:0, asg:'a3', oc:'done', pastView:4}],
    [7,'vb26','viewing',11.2,'closed',{m:0, asg:'a2', oc:'done', pastView:7}],
    [15,'ww-villas','enquiry',12.4,'closed',{m:2, asg:'a4', oc:'answered', notes:[5]}],
    [23,'ww-apts','viewing',13.7,'closed',{m:2, asg:'a2', oc:'noresp', notes:[0]}],
    [5,'ww-retail','viewing',14.9,'closed',{m:0, asg:'a1', oc:'deal', pastView:11, notes:[4]}],
    [20,'vb26','enquiry',16.3,'closed',{m:0, asg:'a2', oc:'answered'}],
    [0,'ww-apts','enquiry',17.8,'closed',{m:1, asg:'a2', oc:'notint'}],
    [18,'ww-villas','viewing',19.2,'closed',{m:1, asg:'a3', oc:'cancel'}],
    [3,'ww-villas','enquiry',20.5,'contacted',{m:0, asg:'a3', notes:[3]}],
    [24,'vb26','enquiry',21.9,'closed',{m:1, asg:'a2', oc:'noresp', notes:[0]}],
    [9,'ww-retail','viewing',23.4,'closed',{m:1, asg:'a1', oc:'done', pastView:20}],
    [11,'ww-apts','enquiry',25.1,'closed',{m:0, asg:'a2', oc:'answered'}],
    [6,'ww-villas','viewing',27.6,'closed',{m:1, asg:'a3', oc:'deal', pastView:24, notes:[6]}],
    [2,'ww-retail','enquiry',29.3,'closed',{m:2, asg:'a1', oc:'answered', notes:[7]}],
    [16,'ww-retail','viewing',32.0,'closed',{m:0, asg:'a1', oc:'done', pastView:29}],
    [13,'vb26','viewing',34.6,'closed',{m:1, asg:'a2', oc:'notint', pastView:31}],
    [14,'ww-villas','viewing',37.2,'closed',{m:1, asg:'a3', oc:'done', pastView:34}],
    [19,'ww-villas','viewing',40.8,'closed',{m:3, asg:'a3', oc:'deal', pastView:37}],
    [21,'ww-apts','enquiry',43.5,'closed',{m:1, asg:'a2', oc:'answered'}],
    [7,'ww-retail','enquiry',46.1,'closed',{m:2, asg:'a1', oc:'notint'}],
    [22,'vb26','viewing',49.7,'closed',{m:0, asg:'a2', oc:'done', pastView:46}],
    [15,'ww-apts','viewing',52.3,'closed',{m:2, asg:'a5', oc:'noresp'}],
    [4,'ww-villas','enquiry',55.0,'closed',{m:2, asg:'a5', oc:'answered'}],
    [10,'vb26','enquiry',58.6,'closed',{m:1, asg:'a2', oc:'answered'}]
  ];
  /* what clients wrote, in English and Arabic */
  var MSG = {
    'ww-villas':{viewing:[['We’re a family of six moving from Al Sadd in January. We’d like to see a 6-bedroom villa, ideally close to the residents’ club.','نحن عائلة من ستة أفراد ننتقل من السد في يناير. نرغب في معاينة فيلا من 6 غرف نوم، ويُفضّل أن تكون قريبة من نادي السكان.'],
                         ['Interested in renting a 5-bedroom villa. A weekday afternoon works best for us.','مهتمون باستئجار فيلا من 5 غرف نوم، ويناسبنا موعد بعد الظهر في أحد أيام الأسبوع.'],
                         ['We’re looking to buy. Please show us a corner villa if one is available.','نرغب في الشراء. نرجو أن ترونا فيلا على زاوية إن كانت متاحة.'],
                         ['','']],
                 enquiry:[['Is the QAR 20,000 rent for the 5-bedroom villa? What does it include: maintenance, internet, club membership?','هل إيجار 20,000 ريال للفيلا ذات 5 غرف؟ وماذا يشمل: الصيانة والإنترنت وعضوية النادي؟'],
                          ['Do you offer a payment plan for buying a villa?','هل لديكم خطة سداد لشراء فيلا؟'],
                          ['Are pets allowed in the villas? We have a small dog.','هل يُسمح بالحيوانات الأليفة في الفلل؟ لدينا كلب صغير.']]},
    'ww-apts':{viewing:[['Two adults, no children. We’d like to view a furnished apartment if possible.','شخصان بالغان دون أطفال، ونرغب في معاينة شقة مفروشة إن أمكن.'],
                        ['Can I see a 2-bedroom apartment this week? I work in Mesaieed, so Al Wukair suits me.','هل يمكنني معاينة شقة بغرفتين هذا الأسبوع؟ أعمل في مسيعيد، والوكير مناسب لي.'],
                        ['','']],
               enquiry:[['How many bedrooms do the apartments have, and are any furnished?','كم عدد غرف الشقق؟ وهل يوجد منها مفروش؟'],
                        ['Can apartment tenants use the resident app and the private club too?','هل يمكن لمستأجري الشقق استخدام تطبيق السكان والنادي الخاص أيضًا؟'],
                        ['Is there covered parking for two cars?','هل يوجد موقف مظلل لسيارتين؟']]},
    'ww-retail':{viewing:[['We run a specialty coffee brand and want to see two combined units with outdoor seating.','نملك علامة قهوة مختصة ونرغب في معاينة وحدتين متصلتين مع جلسات خارجية.'],
                          ['Looking at a unit for a pharmacy. Can we visit the medical district side of the promenade?','نبحث عن وحدة لصيدلية. هل يمكننا زيارة الجهة الطبية من الممشى؟']],
                 enquiry:[['What is the rent for 100 sqm (two standard units)? Do you offer a fit-out period?','كم إيجار 100 م² (وحدتين قياسيتين)؟ وهل تمنحون فترة تجهيز؟'],
                          ['Is the mezzanine counted in the 50 sqm? We are a burger concept looking for about 150 sqm.','هل الميزانين محسوب ضمن الـ50 م²؟ نحن مطعم برغر ونبحث عن نحو 150 م².'],
                          ['Can restaurants on the promenade install kitchen extraction?','هل يمكن للمطاعم على الممشى تركيب نظام شفط للمطبخ؟']]},
    'vb26':{viewing:[['I’d like to view a 1-bedroom at Viva Bahriya. I’m free after 5pm.','أرغب في معاينة شقة بغرفة واحدة في فيفا بحرية، وأكون متاحًا بعد الخامسة مساءً.'],
                     ['Could we see a sea-view unit at Regency Pearl 6?','هل يمكننا معاينة وحدة بإطلالة بحرية في ريجنسي بيرل 6؟']],
            enquiry:[['Is the QAR 9,000 for a 1-bedroom? Are bills included?','هل سعر 9,000 ريال لشقة بغرفة واحدة؟ وهل الفواتير مشمولة؟'],
                     ['What is the service charge if we buy a unit at Viva Bahriya 26?','كم رسوم الخدمات إذا اشترينا وحدة في فيفا بحرية 26؟']]}
  };
  var NOTES = [
    ['Called, no answer. Sent a WhatsApp message.','اتصلت ولم يرد، فأرسلت رسالة عبر واتساب.'],
    ['Prefers Saturday mornings.','يفضّل صباح السبت.'],
    ['Sent the price list and floor plans on WhatsApp.','أرسلت قائمة الأسعار والمخططات عبر واتساب.'],
    ['Wants a 3-year lease. Checking a discount with management.','يرغب في عقد لمدة 3 سنوات، ونتحقق من إمكانية الخصم مع الإدارة.'],
    ['Discussed a 3-month fit-out period for the café.','ناقشنا فترة تجهيز مدتها 3 أشهر للمقهى.'],
    ['Sent the company profile PDF by email.','أرسلت الملف التعريفي بصيغة PDF عبر البريد.'],
    ['Lease signed through the office. Keys handed over.','وُقّع عقد الإيجار في المكتب وسُلّمت المفاتيح.'],
    ['Shared photos of the mezzanine level.','شاركت صور طابق الميزانين.'],
    ['Called and confirmed the appointment with the family.','تم الاتصال وتأكيد الموعد مع العائلة.'],
    ['The client prefers to be contacted on WhatsApp.','العميل يفضّل التواصل عبر واتساب.']
  ];
  var NOTE_BY = {0:'a2',1:'a3',2:'a4',3:'a1',4:'a1',5:'a4',6:'a3',7:'a1',8:'a3',9:'a2'};

  var listings = SITE.listings.map(function(l, i){ var x = clone(l); x.status = 'published'; x.order = i; x.updatedAt = stampAt(30 + i*4, 11, 20); x.updatedBy = 'a4'; return x; });
  function pName(id, lang){ var l = null; listings.forEach(function(x){ if(x.id===id) l = x; }); return l ? fullName(l, lang) : id; }

  var inquiries = [], activity = [];
  function act(byId, iso, area, key, v){ activity.push({id:uid('ev'), at:iso, by:byId, area:area, key:key, v:v||{}}); }
  var ordered = Q.slice().sort(function(a,b){ return b[3]-a[3]; });
  ordered.forEach(function(row, i){
    var c = clients[row[0]], p = row[1], kind = row[2], dAgo = row[3], st = row[4], x = row[5];
    var sentAt = new Date(nowMs - dAgo*DAY);
    if(sentAt.getHours() < 7) sentAt.setHours(sentAt.getHours()+9);
    if(sentAt.getTime() > nowMs) sentAt = new Date(nowMs - 30*60e3);
    sentAt = sentAt.toISOString();
    var pool = MSG[p][kind], msg = pool[(x.m||0) % pool.length][li];
    var pref = '', slot = '';
    if(kind==='viewing'){ pref = workday(addDays(isoDay(sentAt), rint(2,5))); slot = ['morning','afternoon','evening'][rint(0,2)]; }
    var q = {id:'q'+(i+1), ref:'TRE-'+(1001+i), clientId:c.id, kind:kind, property:p, propertyName:pName(p, LG), date:pref, time:slot, message:msg, lang:LG,
             sentAt:sentAt, status:st, outcome:x.oc||null, assignee:x.asg||null, schedule:null, notes:[], history:[{at:sentAt, by:null, type:'received'}], closedAt:null};
    var tcur = sentAt;
    if(q.assignee){ tcur = plus(tcur, rint(1,4)); q.history.push({at:tcur, by:'a1', type:'assigned', who:q.assignee}); act('a1', tcur, 'inquiries', 'a.inq.assigned', {ref:q.ref, who:q.assignee}); }
    var actor = q.assignee || 'a2';
    if(st!=='new'){ tcur = plus(tcur, rint(1,6)); q.history.push({at:tcur, by:actor, type:'contacted'}); act(actor, tcur, 'inquiries', 'a.inq.contacted', {ref:q.ref}); }
    if(st==='scheduled'){
      var bd = workday(addDays(today(), x.ahead));
      tcur = plus(tcur, rint(2,10));
      q.schedule = {date:bd, slot:x.slot, at:x.at, with:actor, note:''};
      q.history.push({at:tcur, by:actor, type:'scheduled', when:{date:bd, slot:x.slot, at:x.at}});
      act(actor, tcur, 'inquiries', 'a.inq.scheduled', {ref:q.ref, when:{date:bd, slot:x.slot, at:x.at}});
    }
    if(st==='closed'){
      if(x.pastView){
        var pd = workday(addDays(today(), -x.pastView));
        var sch = plus(tcur, rint(3,12));
        q.schedule = {date:pd, slot:slot||'morning', at:'', with:actor, note:''};
        q.history.push({at:sch, by:actor, type:'scheduled', when:{date:pd, slot:slot||'morning'}});
        act(actor, sch, 'inquiries', 'a.inq.scheduled', {ref:q.ref, when:{date:pd, slot:slot||'morning'}});
        var cd = toDate(pd); cd.setHours(17, rint(0,59), 0, 0);
        tcur = cd.getTime() > nowMs ? plus(sch, 30) : cd.toISOString();
      } else tcur = plus(tcur, rint(20, 70));
      q.closedAt = tcur;
      q.history.push({at:tcur, by:actor, type:'closed', oc:q.outcome});
      act(actor, tcur, 'inquiries', 'a.inq.closed', {ref:q.ref, oc:q.outcome});
    }
    (x.notes||[]).forEach(function(n){
      var by = NOTE_BY[n] || actor, nt = plus(sentAt, rint(3, 30));
      q.notes.push({id:uid('n'), by:by, at:nt, text:NOTES[n][li]});
      act(by, nt, 'inquiries', 'a.inq.note', {ref:q.ref});
    });
    q.notes.sort(function(a,b){ return a.at < b.at ? -1 : 1; });
    q.history.sort(function(a,b){ return a.at < b.at ? -1 : 1; });
    inquiries.push(q);
  });

  /* client sign-up dates fall before their first request; a few signed up without one yet */
  clients.forEach(function(c, i){
    var firsts = inquiries.filter(function(q){ return q.clientId===c.id; }).map(function(q){ return new Date(q.sentAt).getTime(); });
    var created, nr = NOREQ[i] || [20, 18];
    if(firsts.length){ created = new Date(Math.min.apply(null, firsts) - (R()*2.5+0.02)*DAY); }
    else { created = new Date(nowMs - nr[0]*DAY); created.setHours(rint(9, 22), rint(0, 59), 0, 0); }
    if(created.getTime() > nowMs) created = new Date(nowMs - 3600e3);
    c.createdAt = created.toISOString();
    if(firsts.length) c.lastLogin = new Date(Math.min(nowMs - 20*60e3, Math.max.apply(null, firsts) + R()*3*DAY)).toISOString();
    else { var ll = new Date(nowMs - nr[1]*DAY); ll.setHours(rint(9, 22), rint(0, 59), 0, 0); c.lastLogin = ll.toISOString(); }
    c.consentAt = c.createdAt;
  });
  clients[18].failed = 8; clients[18].lockedUntil = new Date(nowMs + 7*60e3).toISOString();
  clients[24].status = 'disabled';
  act('a1', stampAt(20, 12, 10), 'clients', 'a.cl.disabled', {name:clients[24].name});
  act('a1', stampAt(8, 15, 40), 'clients', 'a.cl.password', {name:clients[3].name});
  act('a2', stampAt(13, 10, 5), 'clients', 'a.cl.unlocked', {name:clients[7].name});

  /* document downloads from the Company Profile page */
  var DP = [
    ['Ali Al-Kaabi','علي الكعبي','ali.kaabi@gmail.com','+974 5520 1180'],['Victoria Hughes','فيكتوريا هيوز','v.hughes@outlook.com','+974 3301 4427'],
    ['Mustafa Kamal','مصطفى كمال','mustafa.kamal@gmail.com','+974 6612 0938'],['Sheikha Al-Kubaisi','شيخة الكبيسي','sheikha.k@gmail.com','+974 5585 3302'],
    ['Arun Menon','أرون مينون','arun.menon@yahoo.com','+974 7056 2219'],['Laura Rossi','لورا روسي','laura.rossi@gmail.com','+974 3328 7745'],
    ['Faisal Al-Shammari','فيصل الشمري','f.alshammari@outlook.com','+974 5539 6680'],['Nadia Saleh','نادية صالح','nadia.saleh@gmail.com','+974 6645 2207'],
    ['Kevin Brooks','كيفن بروكس','kevin.brooks@gmail.com','+974 3312 9054'],['Huda Al-Mulla','هدى الملا','huda.almulla@gmail.com','+974 5577 4413'],
    ['Samir Haddad','سمير حداد','samir.h@outlook.com','+974 3354 8820'],['Chen Wei','تشين وي','chen.wei@gmail.com','+974 7089 1136'],
    ['Muneera Al-Attiyah','منيرة العطية','muneera.a@gmail.com','+974 5507 3391'],['Hassan Raza','حسن رضا','hassan.raza@yahoo.com','+974 7741 6602'],
    ['Marwa Fathi','مروة فتحي','marwa.fathi@gmail.com','+974 6630 5574']
  ];
  var downloads = [];
  for(var k = 0; k < 34; k++){
    var person = (k % 3 === 0) ? C[(k*7) % 26] : DP[(k*7) % DP.length];
    var dAgo = k < 3 ? [0.2, 0.9, 1.7][k] : 2 + R()*58;
    downloads.push({id:'d'+(k+1), name:person[li], email:person[2], phone:person[3], lang:LG, doc: R() < 0.78 ? 'profile' : 'catalogue', at:new Date(nowMs - dAgo*DAY).toISOString()});
  }
  downloads.sort(function(a,b){ return a.at < b.at ? 1 : -1; });

  /* live chats from the website's chat button: [client index or guest number, page, status, minutes ago of the first message, staff, messages] */
  var CH = [
    {guest:4821, page:{type:'property', id:'ww-villas'}, st:'open', asg:null, msgs:[[6,'v',['Hi, are the 6-bedroom villas still available for rent?','مرحبًا، هل ما زالت الفلل ذات 6 غرف نوم متاحة للإيجار؟']]]},
    {client:6, page:{type:'property', id:'ww-apts'}, st:'open', asg:'a2', msgs:[[34,'v',['Hello, can I visit an apartment tomorrow evening?','مرحبًا، هل يمكنني زيارة شقة مساء الغد؟']],[30,'s',['Hi Layla, yes. Is 5:30 pm good for you?','أهلًا ليلى، نعم. هل يناسبك الساعة 5:30 مساءً؟']],[25,'v',['6 pm would be better, if possible.','الساعة 6 أفضل إن أمكن.']]]},
    {guest:4807, page:{type:'home'}, st:'open', asg:null, phone:'+974 5560 2241', msgs:[[52,'v',['Do you manage properties for owners? I have two apartments in Lusail.','هل تديرون العقارات نيابة عن الملاك؟ لدي شقتان في لوسيل.']],[50,'v',['My number is +974 5560 2241.','رقمي ‎+974 5560 2241.']]]},
    {client:9, page:{type:'property', id:'ww-retail'}, st:'open', asg:'a1', msgs:[[190,'v',['What’s the minimum lease for a retail unit?','ما أقل مدة إيجار لوحدة تجارية؟']],[184,'s',['Hi Omar, the minimum is one year, and we offer a fit-out period on longer leases.','أهلًا عمر، أقل مدة سنة واحدة، ونمنح فترة تجهيز في العقود الأطول.']],[178,'v',['Thanks. I’ll discuss it with my partner and come back to you.','شكرًا، سأناقش الأمر مع شريكي وأعود إليكم.']],[175,'s',['Of course. You can also reach us on WhatsApp any time.','بالتأكيد، ويمكنك التواصل معنا عبر واتساب في أي وقت.']]]},
    {client:21, page:{type:'property', id:'vb26'}, st:'open', asg:'a2', msgs:[[1300,'v',['Is parking included with the 1-bedroom at Viva Bahriya?','هل الموقف مشمول مع الشقة ذات الغرفة الواحدة في فيفا بحرية؟']],[1290,'s',['Yes, one covered parking space comes with each unit.','نعم، يأتي موقف مظلل واحد مع كل وحدة.']]]},
    {client:2, page:{type:'property', id:'ww-villas'}, st:'closed', asg:'a3', msgs:[[2900,'v',['Can I book a viewing of a corner villa this weekend?','هل يمكنني حجز معاينة لفيلا على زاوية في نهاية هذا الأسبوع؟']],[2893,'s',['Hi Sarah, I can show you one on Saturday at 10 am. Shall I book it?','أهلًا سارة، يمكنني أن أريك واحدة يوم السبت الساعة 10 صباحًا. هل أحجز الموعد؟']],[2889,'v',['Yes please.','نعم، من فضلك.']],[2886,'s',['Done. You’ll get a confirmation on WhatsApp.','تم الحجز، وستصلك رسالة تأكيد عبر واتساب.']]]},
    {guest:4733, page:{type:'profile'}, st:'closed', asg:'a4', msgs:[[5800,'v',['Where can I download your company profile?','من أين يمكنني تنزيل الملف التعريفي للشركة؟']],[5790,'s',['On the Company Profile page: enter your details and it downloads straight away.','من صفحة الملف التعريفي: أدخل بياناتك وسيبدأ التنزيل فورًا.']],[5786,'v',['Got it, thank you!','تمام، شكرًا لكم!']]]},
    {guest:4690, page:{type:'home'}, st:'closed', asg:'a1', msgs:[[8700,'v',['Are you hiring property consultants?','هل لديكم وظائف شاغرة لمستشاري عقارات؟']],[8650,'s',['Thanks for asking. Please send your CV to info@tam.com.qa.','شكرًا لاهتمامك. أرسل سيرتك الذاتية إلى info@tam.com.qa.']]]}
  ];
  var chats = CH.map(function(x, i){
    var c = {id:'ch'+(i+1), visitor:x.client!=null ? {clientId:clients[x.client].id} : {no:x.guest, phone:x.phone||''}, page:x.page, lang:LG, status:x.st, assignee:x.asg, msgs:[], readAt:null, inquiryId:null, closedAt:null};
    var first = true;
    x.msgs.forEach(function(m){
      var at = minsAgo(m[0]);
      if(m[1]==='s' && first && x.asg){ c.msgs.push({from:'sys', at:at, key:'ch.sys.joined', v:{who:x.asg}}); first = false; }
      c.msgs.push(m[1]==='v' ? {from:'v', at:at, text:m[2][li]} : {from:'s', by:x.asg, at:at, text:m[2][li]});
    });
    if(x.st==='closed'){ var lastAt = c.msgs[c.msgs.length-1].at; c.closedAt = plus(lastAt, 0.2); c.msgs.push({from:'sys', at:c.closedAt, key:'ch.sys.closed', v:{who:x.asg}}); act(x.asg, c.closedAt, 'chat', 'a.ch.closed', {name:x.client!=null ? clients[x.client].name : tl('ch.guest', LG, {n:x.guest})}); }
    var lastStaff = null; c.msgs.forEach(function(m){ if(m.from==='s') lastStaff = m.at; });
    c.readAt = x.st==='closed' ? c.closedAt : (lastStaff || null);
    return c;
  });

  /* other team activity */
  act('a4', stampAt(6, 11, 30), 'properties', 'a.pr.edited', {name:{en:fullName(listings[2],'en'), ar:fullName(listings[2],'ar')}});
  act('a4', stampAt(15, 14, 10), 'properties', 'a.pr.edited', {name:{en:fullName(listings[3],'en'), ar:fullName(listings[3],'ar')}});
  act('a4', stampAt(10, 9, 50), 'content', 'a.bl.edited', {t:{en:SITE.posts[0].title.en, ar:SITE.posts[0].title.ar}});
  act('a1', stampAt(12, 16, 20), 'settings', 'a.ct.saved', {});
  act('a4', stampAt(16, 11, 40), 'content', 'a.ab.saved', {});
  act('a4', stampAt(26, 11, 0), 'downloads', 'a.dl.replaced', {doc:'profile'});
  act('a1', stampAt(33, 10, 25), 'settings', 'a.gs.saved', {});
  act('a1', stampAt(41, 17, 40), 'team', 'a.tm.disabled', {name:{en:admins[4].name, ar:admins[4].nameAr}});
  act('a1', admins[3].createdAt, 'team', 'a.tm.created', {name:{en:admins[3].name, ar:admins[3].nameAr}, role:'admin'});
  act('a1', admins[2].createdAt, 'team', 'a.tm.created', {name:{en:admins[2].name, ar:admins[2].nameAr}, role:'admin'});
  for(var dd = 0; dd < 9; dd++){
    ['a1','a2','a3','a4'].forEach(function(id, j){ if((dd + j) % 3 !== 2) act(id, stampAt(dd + 1, 8 + j, 5 + j*7), 'account', 'a.signin', {}); });
  }
  listings[2].updatedAt = stampAt(6, 11, 30);
  listings[3].updatedAt = stampAt(15, 14, 10);
  activity.sort(function(a,b){ return a.at < b.at ? 1 : -1; });

  var posts = SITE.posts.map(function(p, i){ var x = clone(p); x.status = 'published'; x.featured = i===0; x.updatedAt = stampAt(i===0 ? 10 : 40 + i*6, 10, 0); x.updatedBy = 'a4'; return x; });

  /* the Saved Gallery: the website's own photos (videos are added as links) */
  var media = [
    {id:'logo', type:'photo', src:'logo', origin:'site', logo:'light', file:'tam-logo.png', alt:{en:'TAM Real Estate logo', ar:'شعار تم العقارية'}, addedAt:stampAt(72, 10, 0), addedBy:'a1'},
    {id:'white', type:'photo', src:'white', origin:'site', logo:'dark', file:'tam-logo-white.png', alt:{en:'TAM Real Estate logo, white', ar:'شعار تم العقارية باللون الأبيض'}, addedAt:stampAt(72, 10, 5), addedBy:'a1'}
  ].concat(LIB.map(function(k, i){ return {id:k, type:'photo', src:k, origin:'site', alt:W2('ph.'+k), addedAt:stampAt(70 - i, 10, 0), addedBy:'a4'}; }));

  /* drop-down lists: the choices used on the website and in the dashboard */
  function items(prefix, keys){ return keys.map(function(k){ return {k:k, en:W[prefix+k][0], ar:W[prefix+k][1], on:true}; }); }
  function itemsT(pairs){ return pairs.map(function(p){ return {k:p[0], en:p[1].en, ar:p[1].ar, on:true}; }); }
  var lists = {
    ptype:{items:items('type.', ['apartment','villa','compound','commercial'])},
    loc:{items:items('loc.', ['doha','lusail','wakra','ummsalal','shamal','khor','daayen'])},
    amen:{items:items('amen.', ['pool','gym','parking','security','play','sports','retail'])},
    slot:{items:items('slot.', ['morning','afternoon','evening'])},
    interest:{items:itemsT([['invest',TX('int.invest')],['buy',TX('int.buy')],['lease',TX('int.lease')],['manage',TX('int.manage')],['wukair',TX('int.wukair')],['other',TX('int.other')]])},
    cat:{items:items('cat.', ['projects','management','marketing'])},
    sector:{items:items('sec.', ['holding','realestate','investment','facilities','technology'])},
    partner:{items:items('ptn.', ['technology','project','sponsor','finance','government'])},
    album:{items:items('alb.', ['wukair','vb26','office','events'])},
    outcome:{items:items('oc.', ['done','deal','answered','notint','noresp','cancel'])}
  };

  var site = SITE.site, st = SITE.text;
  function hrs(d, open){ return {d:d, open:open, from:open?'09:00':'', to:open?'19:00':''}; }
  return {
    v:DB_VERSION, lang:LG, seededAt:now.toISOString(), dirty:false,
    admins:admins, clients:clients, inquiries:inquiries, downloads:downloads, listings:listings, posts:posts, chats:chats, media:media, lists:lists,
    docs:[
      {id:'profile', title:TX('d1.title'), short:W2('docShort.profile'), desc:TX('d1.desc'), type:'PDF', size:'11.8 MB', pages:14, file:'tam-real-estate-company-profile.pdf', on:true, updatedAt:stampAt(26, 11, 0), cover:'cover'},
      {id:'catalogue', title:TX('d2.title'), short:W2('docShort.catalogue'), desc:TX('d2.desc'), type:'TXT', size:'0.1 KB', pages:0, file:'property-catalogue-2026-trial.txt', on:true, updatedAt:stampAt(48, 10, 0), cover:''}
    ],
    docsHead:{eyebrow:TX('cp.eyebrow'), title:TX('cp.title'), lead:TX('cp.lead')},
    contact:{phone:site.phone, whatsapp:site.whatsapp, email:site.email, office:clone(site.office), map:'',
             hours:[hrs(6,true), hrs(0,true), hrs(1,true), hrs(2,true), hrs(3,true), hrs(4,true), hrs(5,false)],
             days:clone(site.hours), time:{en:'9:00 am – 7:00 pm', ar:'9:00 ص – 7:00 م'}},
    links:{
      menu:[['nav.about','#about'],['nav.project','#project'],['nav.properties','#properties'],['nav.services','#services'],['nav.blog','#blog'],['nav.profile','#profile'],['nav.contact','#contact']].map(function(x){ return {label:TX(x[0]), href:x[1], tab:false, on:true}; }),
      footer:[['nav.home','#home'],['nav.about','#about'],['nav.project','#project'],['nav.properties','#properties'],['dd.rent','#rent'],['dd.buy','#sale'],['nav.services','#services'],['ft.gallery','#gallery'],['nav.blog','#blog'],['nav.profile','#profile'],['nav.contact','#contact']].map(function(x){ return {label:TX(x[0]), href:x[1], tab:false, on:true}; }),
      social:['instagram','tiktok','snapchat','facebook','youtube'].map(function(n){ return {net:n, url:site.social[n], on:true}; }),
      linksPage:site.social.links
    },
    settings:{name:{en:'TAM Real Estate', ar:'تم العقارية'}, tagline:TX('ft.tagline'), logo:'logo', logoWhite:'white',
              heroEyebrow:TX('hero.eyebrow'), heroTitle:TX('hero.title'), heroLead:TX('hero.lead'), stats:clone(site.stats),
              seoTitle:{en:'TAM Real Estate', ar:'تم العقارية'}, seoDesc:TX('meta.desc'), shareImg:'hero',
              defLang:'en', langSwitch:true, notifyEmail:site.email, maint:false,
              maintMsg:{en:'We’re updating our website. Please check back soon, or message us on WhatsApp.', ar:'نعمل على تحديث موقعنا. يرجى العودة قريبًا، أو مراسلتنا عبر واتساب.'}},
    about:{eyebrow:TX('about.eyebrow'), title:TX('about.title'), motto:TX('about.motto'), year:2026, place:TX('est.place'), p1:TX('about.p1'), p2:TX('about.p2'), img:'about',
           values:[{i:'bond', t:TX('v1.t'), d:TX('v1.d')}, {i:'gem', t:TX('v2.t'), d:TX('v2.d')}, {i:'grow', t:TX('v3.t'), d:TX('v3.d')}]},
    companies:[
      {id:'co1', name:{en:'TAM Holding Group', ar:'مجموعة تم القابضة'}, sector:'holding', logo:'', desc:{en:'The parent group of TAM Real Estate and its sister companies.', ar:'المجموعة الأم لشركة تم العقارية وشقيقاتها.'}, url:'https://tamholdinggroup.com', on:true},
      {id:'co2', name:{en:'TAM Real Estate', ar:'تم العقارية'}, sector:'realestate', logo:'logo', desc:{en:'Real estate investment, brokerage, property management and consulting in Lusail, Qatar.', ar:'الاستثمار والوساطة وإدارة الأملاك والاستشارات العقارية في لوسيل، قطر.'}, url:'https://tam.com.qa', on:true},
      {id:'co3', name:{en:'Zayam Investment', ar:'زيام للاستثمار'}, sector:'investment', logo:'', desc:{en:'Investment company in Lusail, and a founding sponsor of TAM Real Estate.', ar:'شركة استثمار في لوسيل، ومن الجهات الراعية لتأسيس تم العقارية.'}, url:'', on:true},
      {id:'co4', name:{en:'Cleany', ar:'كليني'}, sector:'facilities', logo:'', desc:{en:'Facilities management and maintenance for the properties TAM Real Estate manages.', ar:'إدارة المرافق والصيانة للعقارات التي تديرها تم العقارية.'}, url:'', on:true}
    ],
    companiesHead:{title:{en:'Our Group Companies', ar:'شركات المجموعة'}, lead:{en:'TAM Real Estate is part of TAM Holding Group.', ar:'تم العقارية جزء من مجموعة تم القابضة.'}},
    fields:[1,2,3,4].map(function(n){ return {id:'fw'+n, title:TX('s'+n+'.t'), desc:TX('s'+n+'.d'), tags:n===3 ? {en:st['pt.cleany'].en+', '+st['pt.saynd'].en, ar:st['pt.cleany'].ar+'، '+st['pt.saynd'].ar} : {en:'', ar:''}, on:true}; }),
    fieldsHead:{eyebrow:TX('srv.eyebrow'), title:TX('srv.title'), lead:TX('srv.lead')},
    partners:[
      {id:'pt1', name:TX('pt.saynd'), type:'technology', logo:'', url:'https://sayndtech.com', on:true},
      {id:'pt2', name:TX('int.wukair'), type:'project', logo:'', url:'', on:true}
    ],
    partnersHead:{title:{en:'Partners in Success', ar:'شركاء النجاح'}, lead:{en:'The companies we work with to deliver for our clients.', ar:'الشركات التي نعمل معها لخدمة عملائنا.'}},
    gallery:['promenade','cafes','retail','family','wellness','sports'].map(function(k){ return {id:'g-'+k, media:k, title:TX('cap.'+k), album:'wukair', on:true}; }),
    galleryHead:{eyebrow:TX('gl.eyebrow'), title:TX('gl.title'), hint:TX('gl.hint')},
    chatSettings:{on:true, hoursOnly:true,
      welcome:{en:'Hi! How can we help you today?', ar:'مرحبًا! كيف يمكننا مساعدتك اليوم؟'},
      offline:{en:'We’re offline right now. Leave your name and number, and we’ll reply on the next working day.', ar:'نحن غير متصلين الآن. اترك اسمك ورقمك، وسنرد عليك في يوم العمل التالي.'},
      replies:[
        {t:{en:'Thanks for your message. One moment while I check.', ar:'شكرًا لرسالتك، لحظة من فضلك أتحقق من الأمر.'}},
        {t:{en:'You can book a viewing from the property page, or tell me a day and time that suits you.', ar:'يمكنك حجز معاينة من صفحة العقار، أو أخبرني باليوم والوقت المناسبين لك.'}},
        {t:{en:'Could you share your phone number so our team can call you?', ar:'هل يمكنك مشاركة رقم هاتفك ليتواصل معك فريقنا؟'}},
        {t:{en:'We’re open Saturday to Thursday. Our team will reply as soon as we’re back.', ar:'نعمل من السبت إلى الخميس، وسيرد فريقنا فور عودته.'}}
      ]},
    activity:activity, meta:{}, lock:{}, removed:[], removedDocs:[]
  };
}
