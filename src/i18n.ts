export type Lang = 'fr' | 'ar';

const fr = {
  tagline: 'Smart Classroom Management', slogan: 'Une gestion intelligente pour une université mieux organisée',
  back: 'Retour', continue: 'Continuer', understood: 'Compris', loading: 'Chargement…', empty: 'Aucun élément', today: "Aujourd'hui",
  device_title: "Identification de l'appareil", device_id: "Identifiant de l'appareil", device_ok: 'Appareil identifié et autorisé',
  device_intro_setup: 'Créez le code PIN administrateur de cet appareil (4 à 8 chiffres).',
  pin: 'Code PIN', pin_confirm: 'Confirmer le PIN', pin_create: 'Créer le PIN', pin_mismatch: 'Les deux PIN ne correspondent pas.',
  pin_invalid: 'Le PIN doit contenir 4 à 8 chiffres.', pin_wrong: 'PIN incorrect.',
  no_account: 'Aucun e-mail ni mot de passe : tout reste sur cet appareil.',
  role_title: 'Choisissez votre rôle', role_admin: 'Administrateur', role_admin_sub: 'Gestion complète', role_teacher: 'Professeur',
  role_teacher_sub: 'Accès aux fonctions enseignant', enter_pin: 'Saisissez le PIN administrateur', choose_teacher: 'Qui êtes-vous ?',
  device_pending: "Cet appareil attend l'approbation de l'administrateur.", logout: 'Changer de rôle',
  hello_admin: 'Bonjour Admin !', hello_teacher: 'Bonjour {name} !', good_day: 'Bonne journée',
  free: 'Libre', occupied: 'Occupée', reserved: 'Réservée', closed: 'Fermée', total: 'Total', overview: 'Aperçu des salles',
  home: 'Accueil', rooms: 'Salles', stats: 'Stats', more: 'Plus', all_rooms: 'Nos salles', room: 'Salle',
  capacity: 'Capacité', places: 'places', present: 'Présents', absent: 'Absents', teacher: 'Professeur', subject: 'Matière',
  group: 'Groupe', schedule: 'Horaire', book_room: 'Réserver cette salle', availability: 'Disponibilité', equipment: 'Équipements',
  open_room: 'Ouvrir la salle', close_room: 'Fermer la salle', now: 'En ce moment', nobody: 'Aucun cours en ce moment',
  my_timetable: 'Mon emploi du temps', timetable: 'Emploi du temps', book_title: 'Réserver une salle', date: 'Date', start: 'Début', end: 'Fin',
  submit_request: 'Soumettre la demande', repeat: 'Répéter chaque semaine', once: 'Une seule fois', weeks: 'semaines',
  request_sent: 'Demande envoyée !', request_sent_msg: 'Votre demande de réservation a été envoyée avec succès.',
  requests: 'Demandes de réservation', my_requests: 'Mes demandes', pending: 'En attente', approved: 'Acceptées', rejected: 'Refusées',
  st_pending: 'En attente', st_approved: 'Acceptée', st_rejected: 'Refusée', approve: 'Accepter', reject: 'Refuser',
  teachers: 'Nos enseignants', search_teacher: 'Rechercher un enseignant…', view_courses: 'Voir ses cours', teacher_profile: 'Profil enseignant',
  attendance: 'Présence des étudiants', students: 'Liste des étudiants', student: 'Étudiant',
  notifications: 'Notifications', clear_all: 'Tout marquer comme lu',
  notif_new_request: 'Nouvelle demande de réservation — {room}', notif_room_free: '{room} disponible', notif_timetable: 'Emploi du temps modifié — {room}',
  notif_approved: 'Demande acceptée — {room}', notif_rejected: 'Demande refusée — {room}',
  stats_title: 'Statistiques', this_week: 'Cette semaine', this_month: 'Ce mois', utilization: "Taux d'utilisation", week_short: 'S{n}',
  conflict_title: "Conflit d'horaire !", conflict_msg: 'Cette salle est déjà réservée à ce moment.',
  err_closed: 'Cette salle est fermée.', err_maintenance: 'Cette salle est en maintenance à cette date.',
  err_exam: "Une session d'examen occupe cette salle.", err_holiday: 'Jour férié ou vacances académiques.',
  err_capacity: 'Capacité insuffisante pour ce groupe.', err_invalid: 'Données de réservation invalides.',
  err_forbidden: "Action réservée à l'administrateur.", err_device: "Cet appareil n'est pas encore approuvé.",
  history: 'Historique des réservations', search_rooms: 'Rechercher une salle', search: 'Rechercher…', filters: 'Filtres', all: 'Toutes', min_capacity: 'Capacité min.',
  settings: 'Paramètres', language: 'Langue', dark_mode: 'Mode sombre', notif_setting: 'Notifications', about: 'À propos',
  lang_fr: 'Français', lang_ar: 'العربية', devices: 'Appareils autorisés', device_approve: 'Approuver', device_revoke: 'Révoquer', this_device: 'Cet appareil',
  my_profile: 'Mon profil', my_info: 'Mes informations', my_bookings: 'Mes réservations', plan: 'Plan des salles', plan_hint: 'Touchez une salle pour voir ses détails.',
  export_title: 'Exporter emploi du temps', pdf: 'PDF', excel: 'Excel (CSV)', json_backup: 'Sauvegarde JSON', export_btn: 'Exporter', exported: 'Fichier prêt',
  scope_mine: 'Mon emploi du temps', scope_all: 'Toutes les salles', import_json: 'Restaurer une sauvegarde', imported: 'Sauvegarde restaurée', import_fail: 'Fichier invalide',
  about_title: 'À propos de ROOMIX', version: 'Version', rights: '© 2026 ROOMIX. Tous droits réservés.', offline_note: '100 % hors ligne : les données restent sur cet appareil.',
  col_day: 'Jour', col_time: 'Heure', col_room: 'Salle', col_subject: 'Matière', col_teacher: 'Enseignant', col_group: 'Groupe',
  eq_projector: 'Projecteur', eq_board: 'Tableau', eq_ac: 'Climatisation', eq_computers: 'Ordinateurs', eq_lab: 'Laboratoire', eq_wifi: 'Wi-Fi',
  free_p: 'Libres', occupied_p: 'Occupées', reserved_p: 'Réservées', closed_p: 'Fermées', manage: 'Gestion', subjects: 'Matières', planning: 'Planning', add: 'Ajouter', save: 'Enregistrer', delete: 'Supprimer', edit: 'Modifier', name: 'Nom', phone: 'Téléphone', email: 'E-mail', note: 'Remarque', photo: 'Photo', pick_photo: 'Choisir une photo', add_info: 'Ajouter mes informations', edit_info: 'Modifier mes informations', occupancy: 'Occupation par heure', free_rooms: 'Salles libres', busy_rooms: 'Salles occupées', closed_rooms: 'Salles fermées', until: "jusqu'à", next_up: 'Ensuite', day: 'Jour', start_here: 'Commencez ici', no_teachers_hint: "Aucun enseignant pour l'instant. L'administrateur doit les ajouter dans Gestion.", add_teacher: 'Ajouter un enseignant', add_subject: 'Ajouter une matière', add_lesson: 'Ajouter au planning', teacher_name: "Nom de l'enseignant", subject_name: 'Nom de la matière', saved: 'Enregistré', deleted: 'Supprimé', teaching_now: 'En cours', free_now: 'Disponible', clear_demo: "Effacer les données d'exemple", clear_confirm: 'Appuyez encore pour confirmer', err_name_required: 'Le nom est obligatoire.', err_in_use: "Impossible : utilisé par des cours ou réservations. Supprimez-les d'abord.", err_teacher_conflict: 'Cet enseignant a déjà un cours à cette heure.', err_group_conflict: 'Ce groupe a déjà un cours à cette heure.', no_data_hint: "Ajoutez d'abord des enseignants et des matières dans Gestion.", manage_hint: "Saisissez ici les enseignants, les matières et le planning : tout le reste de l'application en découle.", search_name_subject: 'Rechercher par nom ou matière…', no_subject: 'Sans matière', free_rooms_n: 'libres', busy_rooms_n: 'occupées',
  login_title: 'Connexion', login_sub: 'Accédez à votre compte', available: 'Disponible', students_word: 'étudiants', shortcuts: 'Raccourcis',
  d1: 'Lun', d2: 'Mar', d3: 'Mer', d4: 'Jeu', d5: 'Ven', d6: 'Sam', d7: 'Dim',
};

const ar: Record<keyof typeof fr, string> = {
  tagline: 'إدارة ذكية للقاعات الدراسية', slogan: 'إدارة ذكية لجامعة أفضل تنظيماً',
  back: 'رجوع', continue: 'متابعة', understood: 'فهمت', loading: 'جارٍ التحميل…', empty: 'لا توجد عناصر', today: 'اليوم',
  device_title: 'تعريف الجهاز', device_id: 'معرّف الجهاز', device_ok: 'تم التعرف على الجهاز والترخيص له',
  device_intro_setup: 'أنشئ رمز PIN للمدير على هذا الجهاز (من 4 إلى 8 أرقام).',
  pin: 'رمز PIN', pin_confirm: 'تأكيد الرمز', pin_create: 'إنشاء الرمز', pin_mismatch: 'الرمزان غير متطابقين.',
  pin_invalid: 'يجب أن يتكون الرمز من 4 إلى 8 أرقام.', pin_wrong: 'رمز PIN غير صحيح.',
  no_account: 'لا بريد إلكتروني ولا كلمة مرور: كل شيء يبقى على هذا الجهاز.',
  role_title: 'اختر دورك', role_admin: 'مدير', role_admin_sub: 'تسيير كامل', role_teacher: 'أستاذ',
  role_teacher_sub: 'الوصول إلى مهام الأستاذ', enter_pin: 'أدخل رمز PIN الخاص بالمدير', choose_teacher: 'من أنت؟',
  device_pending: 'هذا الجهاز في انتظار موافقة المدير.', logout: 'تغيير الدور',
  hello_admin: 'مرحباً أيها المدير!', hello_teacher: 'مرحباً {name}!', good_day: 'نهارك سعيد',
  free: 'متاحة', occupied: 'مشغولة', reserved: 'محجوزة', closed: 'مغلقة', total: 'المجموع', overview: 'نظرة عامة على القاعات',
  home: 'الرئيسية', rooms: 'القاعات', stats: 'إحصائيات', more: 'المزيد', all_rooms: 'قاعاتنا', room: 'القاعة',
  capacity: 'السعة', places: 'مقعدًا', present: 'الحاضرون', absent: 'الغائبون', teacher: 'الأستاذ', subject: 'المادة',
  group: 'الفوج', schedule: 'التوقيت', book_room: 'احجز هذه القاعة', availability: 'التوفر', equipment: 'التجهيزات',
  open_room: 'فتح القاعة', close_room: 'إغلاق القاعة', now: 'الآن', nobody: 'لا توجد حصة حالياً',
  my_timetable: 'جدول حصصي', timetable: 'جدول الحصص', book_title: 'حجز قاعة', date: 'التاريخ', start: 'البداية', end: 'النهاية',
  submit_request: 'إرسال الطلب', repeat: 'تكرار أسبوعي', once: 'مرة واحدة', weeks: 'أسابيع',
  request_sent: 'تم إرسال الطلب!', request_sent_msg: 'تم إرسال طلب الحجز بنجاح.',
  requests: 'طلبات الحجز', my_requests: 'طلباتي', pending: 'قيد الانتظار', approved: 'المقبولة', rejected: 'المرفوضة',
  st_pending: 'قيد الانتظار', st_approved: 'مقبول', st_rejected: 'مرفوض', approve: 'قبول', reject: 'رفض',
  teachers: 'أساتذتنا', search_teacher: 'ابحث عن أستاذ…', view_courses: 'عرض حصصه', teacher_profile: 'ملف الأستاذ',
  attendance: 'حضور الطلبة', students: 'قائمة الطلبة', student: 'طالب',
  notifications: 'الإشعارات', clear_all: 'تعليم الكل كمقروء',
  notif_new_request: 'طلب حجز جديد — {room}', notif_room_free: '{room} متاحة', notif_timetable: 'تم تعديل جدول الحصص — {room}',
  notif_approved: 'تم قبول الطلب — {room}', notif_rejected: 'تم رفض الطلب — {room}',
  stats_title: 'الإحصائيات', this_week: 'هذا الأسبوع', this_month: 'هذا الشهر', utilization: 'نسبة الاستغلال', week_short: 'أ{n}',
  conflict_title: 'تعارض في التوقيت!', conflict_msg: 'هذه القاعة محجوزة بالفعل في هذا الوقت.',
  err_closed: 'هذه القاعة مغلقة.', err_maintenance: 'هذه القاعة قيد الصيانة في هذا التاريخ.',
  err_exam: 'حصة امتحان تشغل هذه القاعة.', err_holiday: 'عطلة رسمية أو عطلة أكاديمية.',
  err_capacity: 'سعة القاعة غير كافية لهذا الفوج.', err_invalid: 'بيانات الحجز غير صالحة.',
  err_forbidden: 'هذا الإجراء مخصص للمدير.', err_device: 'لم تتم الموافقة على هذا الجهاز بعد.',
  history: 'سجل الحجوزات', search_rooms: 'البحث عن قاعة', search: 'بحث…', filters: 'تصفية', all: 'الكل', min_capacity: 'السعة الدنيا',
  settings: 'الإعدادات', language: 'اللغة', dark_mode: 'الوضع الليلي', notif_setting: 'الإشعارات', about: 'حول التطبيق',
  lang_fr: 'Français', lang_ar: 'العربية', devices: 'الأجهزة المرخّصة', device_approve: 'موافقة', device_revoke: 'سحب الترخيص', this_device: 'هذا الجهاز',
  my_profile: 'ملفي الشخصي', my_info: 'معلوماتي', my_bookings: 'حجوزاتي', plan: 'خريطة القاعات', plan_hint: 'المس قاعة لعرض تفاصيلها.',
  export_title: 'تصدير الجدول', pdf: 'PDF', excel: 'Excel (CSV)', json_backup: 'نسخة احتياطية JSON', export_btn: 'تصدير', exported: 'الملف جاهز',
  scope_mine: 'جدول حصصي', scope_all: 'كل القاعات', import_json: 'استعادة نسخة احتياطية', imported: 'تمت استعادة النسخة', import_fail: 'ملف غير صالح',
  about_title: 'حول ROOMIX', version: 'الإصدار', rights: '© 2026 ROOMIX. جميع الحقوق محفوظة.', offline_note: 'يعمل 100% دون اتصال: البيانات تبقى على هذا الجهاز.',
  col_day: 'اليوم', col_time: 'الوقت', col_room: 'القاعة', col_subject: 'المادة', col_teacher: 'الأستاذ', col_group: 'الفوج',
  eq_projector: 'جهاز عرض', eq_board: 'سبورة', eq_ac: 'تكييف', eq_computers: 'حواسيب', eq_lab: 'مختبر', eq_wifi: 'واي فاي',
  free_p: 'متاحة', occupied_p: 'مشغولة', reserved_p: 'محجوزة', closed_p: 'مغلقة', manage: 'الإدارة', subjects: 'المواد', planning: 'الجدول', add: 'إضافة', save: 'حفظ', delete: 'حذف', edit: 'تعديل', name: 'الاسم', phone: 'الهاتف', email: 'البريد الإلكتروني', note: 'ملاحظة', photo: 'الصورة', pick_photo: 'اختيار صورة', add_info: 'إضافة معلوماتي', edit_info: 'تعديل معلوماتي', occupancy: 'الاحتلال حسب الساعة', free_rooms: 'القاعات الفارغة', busy_rooms: 'القاعات المشغولة', closed_rooms: 'القاعات المغلقة', until: 'حتى', next_up: 'بعده', day: 'اليوم', start_here: 'ابدأ من هنا', no_teachers_hint: 'لا يوجد أساتذة بعد. على المدير إضافتهم من قسم الإدارة.', add_teacher: 'إضافة أستاذ', add_subject: 'إضافة مادة', add_lesson: 'إضافة إلى الجدول', teacher_name: 'اسم الأستاذ', subject_name: 'اسم المادة', saved: 'تم الحفظ', deleted: 'تم الحذف', teaching_now: 'يُدرّس الآن', free_now: 'متاح', clear_demo: 'مسح البيانات التجريبية', clear_confirm: 'اضغط مرة أخرى للتأكيد', err_name_required: 'الاسم إجباري.', err_in_use: 'غير ممكن: مرتبط بحصص أو حجوزات. احذفها أولاً.', err_teacher_conflict: 'هذا الأستاذ لديه حصة في نفس الوقت.', err_group_conflict: 'هذا الفوج لديه حصة في نفس الوقت.', no_data_hint: 'أضف الأساتذة والمواد أولاً من قسم الإدارة.', manage_hint: 'أدخل هنا الأساتذة والمواد والجدول، وكل بقية التطبيق يعتمد عليها.', search_name_subject: 'ابحث بالاسم أو المادة…', no_subject: 'بدون مادة', free_rooms_n: 'فارغة', busy_rooms_n: 'مشغولة',
  login_title: 'تسجيل الدخول', login_sub: 'ادخل إلى حسابك', available: 'متاحة', students_word: 'طالبًا', shortcuts: 'اختصارات',
  d1: 'الإثنين', d2: 'الثلاثاء', d3: 'الأربعاء', d4: 'الخميس', d5: 'الجمعة', d6: 'السبت', d7: 'الأحد',
};

export type Key = keyof typeof fr;
export const DICT: Record<Lang, Record<Key, string>> = { fr, ar };
const LANG_KEY = 'roomix_lang';
let cur: Lang = 'fr';

function apply() {
  if (typeof document === 'undefined') return;
  const r = document.documentElement;
  r.lang = cur;
  r.dir = cur === 'ar' ? 'rtl' : 'ltr';
}
export const getLang = (): Lang => cur;
export const isRTL = () => cur === 'ar';
export function loadLang(): Lang {
  try { cur = localStorage.getItem(LANG_KEY) === 'ar' ? 'ar' : 'fr'; } catch { cur = 'fr'; }
  apply();
  return cur;
}
export function setLang(l: Lang) {
  cur = l;
  try { localStorage.setItem(LANG_KEY, l); } catch { /* stockage indisponible */ }
  apply();
}
export function tl(l: Lang, key: Key, p?: Record<string, string | number>): string {
  let s = DICT[l][key];
  if (p) for (const k of Object.keys(p)) s = s.split(`{${k}}`).join(String(p[k]));
  return s;
}
export const t = (key: Key, p?: Record<string, string | number>) => tl(cur, key, p);
export const loc = (o: { fr: string; ar?: string }, l: Lang = cur) => (l === 'ar' && o.ar ? o.ar : o.fr);
export const roomName = (r: { no: string }, l: Lang = cur) => `${tl(l, 'room')} ${r.no}`;
