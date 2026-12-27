/*
  MILLIY: restoran ma’lumotlari.
  Shu yerda o‘zgartirsangiz, sahifaning hamma joyida yangilanadi.
*/
window.MILLIY = {
  telefon: '',   // haqiqiy raqam yozilsa, saytda o‘zi paydo bo‘ladi
  manzil: 'Toshkent, Amir Temur 123',
  ishVaqti: '09:00 – 23:00',

  // Ijtimoiy tarmoqlardagi sahifalaringiz havolasi
  ijtimoiy: {
    instagram: 'https://www.instagram.com/',
    telegram: 'https://t.me/',
    youtube: 'https://www.youtube.com/'
  },

  // Band qilish: birinchi va oxirgi vaqt, oraliq (daqiqa)
  band: { dan: '09:00', gacha: '22:00', oraliq: 30, engKopMehmon: 12 },

  // Forma yuboriladigan server manzili. Bo‘sh bo‘lsa, mehmonga
  // ma’lumotlari ko‘rsatiladi va telefon orqali tasdiqlash so‘raladi.
  bandlovManzili: ''
};
