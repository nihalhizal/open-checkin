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

  'details.title': '{name} için pasaport bilgileri',
  'details.number.label': 'Pasaport numarası',
  'details.number.hint': 'Pasaportta yazdığı gibi 6–9 harf veya rakam',
  'details.nationality.label': 'Uyruk',
  'details.nationality.placeholder': 'Bir ülke seçin',
  'details.expiry.label': 'Son geçerlilik tarihi',
  'details.expiry.hint': 'Kalkış tarihinizde ({date}) hâlâ geçerli olmalı',
  'details.save': 'Bilgileri kaydet',
  'details.saving': 'Kaydediliyor…',
  'details.saved': '{name} için pasaport bilgileri kaydedildi.',

  'validation.numberRequired': 'Pasaport numarasını girin.',
  'validation.numberFormat': 'Pasaport numarası 6–9 harf veya rakamdan oluşur.',
  'validation.nationalityRequired': 'Uyruğu seçin.',
  'validation.expiryRequired': 'Son geçerlilik tarihini girin.',
  'validation.expiryBeforeDeparture':
    'Bu pasaportun süresi {date} tarihli uçuşunuzdan önce doluyor.',

  'passengers.select': '{name} için check-in yap',
  'passengers.infantWith': '{name} ile seyahat ediyor',
  'passengers.continue': 'Koltuk seçimine geç',
  'passengers.blocked.noneSelected': 'Devam etmek için en az bir yolcu seçin.',
  'passengers.blocked.detailsMissing':
    'Devam etmek için {names} için pasaport bilgilerini tamamlayın.',

  'seats.title': 'Koltuk seçin',
  'seats.comingSoon': 'Etkileşimli koltuk haritası bir sonraki aşamada geliyor.',
  'seats.back': 'Yolculara dön',
  'seats.hold.label': '{seat} koltuğu sizin için ayrıldı',
  'seats.hold.timerLabel': '{seat} koltuğunu onaylamak için kalan süre',
  'seats.hold.warning':
    'Onaylamazsanız {seat} koltuğu {seconds} saniye içinde serbest bırakılacak.',
  'seats.hold.expired': '{seat} koltuğu için ayırma süresi doldu.',

  'flight.summary': '{origin} – {destination} arası {number} sefer sayılı uçuş',
  'flight.departs': 'Kalkış',
  'flight.arrives': 'Varış',
  'flight.localTime': 'yerel saat',
};
