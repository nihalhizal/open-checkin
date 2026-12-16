import { Messages } from './en';

export const tr: Messages = {
  'app.demoBadge': 'Demo',
  'app.demoNotice': 'Kurgusal havayolu ve veriler. Hiçbir rezervasyon yapılmaz.',
  'app.skipToContent': 'Ana içeriğe geç',
  'app.switchAirline': '{airline} ile dene',
  'app.languageSwitcher': 'Dil',
  'app.titleSuffix': '{airline} check-in (demo)',

  'steps.label': 'Check-in adımları',
  'steps.find': 'Rezervasyon',
  'steps.passengers': 'Yolcular',
  'steps.seats': 'Koltuklar',
  'steps.review': 'Onay',
  'steps.current': '(şu anki adım)',

  'find.title': 'Online check-in',
  'find.intro': 'Check-in kalkıştan {opens} ile {closes} saat önce arasında açıktır.',
  'find.reference.label': 'Rezervasyon kodu',
  'find.reference.hint': '6 harf veya rakam, örneğin {example}',
  'find.lastName.label': 'Soyadı',
  'find.submit': 'Rezervasyonumu bul',
  'find.searching': 'Aranıyor…',
  'find.demo.title': 'Demo rezervasyon dene',

  'demo.twoAdults': 'İki yetişkin, birinin pasaport bilgisi eksik',
  'demo.adultWithInfant': 'Bebekle seyahat eden yetişkin',
  'demo.seatConflict': 'Koltuk çakışması senaryosu',
  'demo.family': 'Çocuklu aile',
  'demo.alreadyCheckedIn': 'Herkesin check-in işlemi tamam',
  'demo.serverError': 'Sunucu hatası simülasyonu',

  'validation.referenceRequired': 'Rezervasyon kodunu girin.',
  'validation.lastNameRequired': 'Soyadınızı girin.',
  'validation.bookingReference': 'Rezervasyon kodu 6 harf veya rakamdan oluşur.',

  'errors.bookingNotFound':
    'Bu bilgilerle bir rezervasyon bulamadık. Kodu ve soyadını kontrol edin.',
  'errors.server': 'Bizim tarafımızda bir sorun oluştu. Lütfen tekrar deneyin.',
  'errors.network': 'Çevrimdışı görünüyorsunuz. Bağlantınızı kontrol edip tekrar deneyin.',
  'actions.retry': 'Tekrar dene',

  'passengers.title': 'Kimler check-in yapacak?',
  'passengers.listLabel': '{reference} rezervasyonundaki yolcular',
  'passengers.type.adult': 'Yetişkin',
  'passengers.type.child': 'Çocuk',
  'passengers.type.infant': 'Bebek',
  'passengers.status.complete': 'Bilgiler tamam',
  'passengers.status.missing': 'Pasaport bilgisi eksik',
  'passengers.status.checkedIn': 'Check-in yapılmış',
  'passengers.empty.title': 'Yapılacak bir şey kalmadı',
  'passengers.empty.body': 'Bu rezervasyondaki herkesin check-in işlemi tamamlanmış.',
  'passengers.findAnother': 'Başka bir rezervasyon bul',

  'flight.summary': '{origin} – {destination} arası {number} sefer sayılı uçuş',
  'flight.departs': 'Kalkış',
  'flight.arrives': 'Varış',
  'flight.localTime': 'yerel saat',
};
