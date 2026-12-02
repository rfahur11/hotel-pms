'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

export type Locale = 'id' | 'en';

const STORAGE_KEY = 'hps_locale';

export const translations = {
  id: {
    nav: {
      rooms: 'Kamar',
      roomsSuites: 'Kamar & Suite',
      ballroom: 'Ballroom',
      aulaBallroom: 'Aula & Ballroom',
      packages: 'Paket',
      location: 'Lokasi',
      myBooking: 'Cek Pesanan',
      staffPms: 'Staff PMS',
      bookNow: 'Pesan Sekarang',
      openMenu: 'Buka menu navigasi',
      closeMenu: 'Tutup menu navigasi',
    },
    hero: {
      locationTag: 'Sidareja · Cilacap · Jawa Tengah',
      tagline: 'Kenyamanan Menginap & Aula Ballroom di Jantung Sidareja',
      subtitle:
        'Penginapan asri selangkah dari Alun-Alun Sidareja—dilengkapi parkir halaman langsung, kamar ber-AC nyaman, dan aula ballroom elegan.',
      checkInOut: 'Check-in & Check-out',
      guestsRooms: 'Tamu & Kamar',
      checkAvailability: 'Cek Ketersediaan',
      philosophyLabel: 'Filosofi Kami',
      philosophyTitle:
        'Oase tenang di Cilacap Barat untuk keluarga, pelancong, dan tamu acara.',
      philosophyBody:
        'Baik untuk perjalanan bisnis di Cilacap, menggelar resepsi keluarga di Aula Ballroom, maupun beristirahat dalam perjalanan darat—nikmati halaman luas, parkir depan kamar, serta pemesanan online atau bayar di hotel.',
      highlights: [
        { title: 'Kamar Ber-AC', sub: 'Nyaman & bersih' },
        { title: 'Aula & Ballroom', sub: 'Pernikahan & acara' },
        { title: 'Parkir Halaman', sub: 'Akses depan kamar' },
        { title: '100m ke Alun-Alun', sub: 'Pusat kota Sidareja' },
      ],
    },
    rooms: {
      eyebrow: 'Akomodasi',
      title: 'Kamar & Suite',
      selectDates: 'Pilih tanggal',
      prev: 'Kamar sebelumnya',
      next: 'Kamar berikutnya',
      viewAll: 'Lihat Semua Kamar',
      all: 'Semua',
      standardDeluxe: 'Standard & Deluxe',
      suites: 'Suite',
      family: 'Keluarga',
      noRoomsCategory: 'Belum ada kamar pada kategori ini',
      noRoomsTitle: 'Tidak ada kamar yang sesuai kriteria',
      noRoomsSub: 'Coba ubah tanggal menginap atau jumlah tamu.',
      soldOut: 'Penuh',
      leftSuffix: 'tersisa',
      perNight: 'per malam',
      max: 'maks',
      night: 'malam',
      nights: 'malam',
      bookNow: 'Pesan Sekarang',
      roomDetails: 'Detail Kamar',
      unableToLoad: 'Gagal memuat ketersediaan kamar',
      retry: 'Coba Lagi',
    },
    catalog: {
      backHome: 'Beranda',
      pageEyebrow: 'Katalog Kamar',
      pageTitle: 'Bandingkan Kamar & Suite',
      sortBy: 'Urutkan:',
      recommended: 'Rekomendasi',
      priceLowHigh: 'Harga: Terendah',
      capacity: 'Kapasitas',
      photos: 'Foto',
      totalFor: 'total untuk',
      room: 'kamar',
      rooms: 'kamar',
      taxesIncluded: 'Sudah termasuk pajak & layanan',
      checkInLabel: 'Check-in',
      checkOutLabel: 'Check-out',
    },
    detail: {
      home: 'Beranda',
      rooms: 'Kamar',
      viewAllPhotos: 'Lihat Semua Foto',
      amenitiesTitle: 'Fasilitas Kamar',
      houseRulesTitle: 'Peraturan & Kebijakan Menginap',
      checkInTime: 'Check-in mulai 14:00 WIB · Check-out maksimal 12:00 WIB',
      extraBed: 'Tersedia kasur tambahan sesuai ketersediaan saat tiba',
      reschedule: 'Jadwal ulang fleksibel minimal H-1 sebelum tanggal menginap',
      reserveNow: 'Pesan Sekarang',
      itemizedTotal: 'Rincian Total',
      otherRoomsTitle: 'Jelajahi Kamar Lainnya',
      reviewsEyebrow: 'Ulasan Tamu',
      reviewsTitle: 'Penilaian Tamu Terverifikasi',
      reviewsScoreLabel: 'Sangat Baik',
      reviewsBasedOn: 'Berdasarkan 128 ulasan tamu terverifikasi & Google',
      readGoogleReviews: 'Baca semua ulasan di Google Maps',
      verifiedStay: 'Tamu Terverifikasi',
      cleanliness: 'Kebersihan',
      comfort: 'Kenyamanan',
      staffService: 'Staf & Layanan',
      locationScore: 'Lokasi',
    },
    modals: {
      size: 'Luas',
      bed: 'Tempat Tidur',
      maxGuests: 'Maks. Tamu',
      includedAmenities: 'Fasilitas Termasuk',
      checkInPolicy: 'Check-in 14:00 · Check-out 12:00 · Parkir gratis & sarapan untuk 2 orang',
      close: 'Tutup',
      bookRoom: 'Pesan Kamar',
      instantTitle: 'Ringkasan Pemesanan',
      guestName: 'Nama Lengkap Tamu',
      guestPhone: 'Nomor WhatsApp / HP',
      guestEmail: 'Email (Opsional)',
      paymentMethod: 'Metode Pembayaran',
      payAtHotel: 'Bayar di Hotel (Tunai / QRIS)',
      payOnline: 'Transfer Bank / Pembayaran Online',
      submitReservation: 'Kirim Reservasi',
      confirmWhatsApp: 'Konfirmasi via WhatsApp',
      bookingConfirmed: 'Reservasi Berhasil Dibuat',
      bookingCodeLabel: 'Kode Booking',
    },
    ballroom: {
      home: 'Beranda',
      breadcrumb: 'Aula & Ballroom',
      eyebrow: 'Venue Acara Unggulan · Sidareja',
      heroTitle: 'Aula & Ballroom untuk Pernikahan, Seminar & Gathering',
      heroSub:
        'Aula bebas pilar seluas 520 m² di jantung Sidareja—dilengkapi suite VIP pengantin, tata suara profesional, dan parkir halaman langsung untuk 60+ kendaraan.',
      virtualTourBtn: 'Tur Virtual Ballroom 360°',
      virtualTourDesc:
        'Tur panorama interaktif Aula & Ballroom 520 m² sedang disiapkan. Anda dapat menjadwalkan kunjungan langsung atau video walkthrough bersama tim acara kami.',
      scheduleVisit: 'Jadwalkan Survei Lokasi',
      specsTitle: 'Spesifikasi Teknis',
      seatingTitle: 'Konfigurasi Tempat Duduk',
      seatingSub: 'Tata letak fleksibel sesuai kebutuhan acara, seminar, atau perayaan Anda.',
      packagesTitle: 'Paket Acara & Menginap Pilihan',
      packagesSub: 'Pilih paket untuk mengisi formulir ketersediaan di sebelah kanan.',
      inquirePackage: 'Tanya Paket Ini',
      conciergeEyebrow: 'Konsultasi Acara',
      inquiryTitle: 'Cek Ketersediaan Ballroom',
      inquirySub:
        'Kirimkan tanggal acara dan preferensi tata ruang langsung ke tim reservasi Sidareja via WhatsApp.',
      inquiryPrepared: 'Pesan WhatsApp siap dikirim',
      inquiryFallback:
        'Jika WhatsApp tidak terbuka otomatis, klik tautan di bawah untuk mengirim pertanyaan acara Anda.',
      openWhatsApp: 'Buka Pesan WhatsApp',
      eventType: 'Jenis Acara',
      preferredDate: 'Tanggal Acara',
      estGuests: 'Estimasi Tamu',
      contactName: 'Nama Kontak / Instansi',
      whatsappNumber: 'Nomor WhatsApp',
      notes: 'Catatan & Kebutuhan Khusus',
      notesPlaceholder: 'Kebutuhan panggung, katering, atau blok kamar tamu...',
      sendInquiry: 'Kirim Pertanyaan via WhatsApp',
      specArea: 'Luas Total',
      specCeiling: 'Tinggi Plafon',
      specParking: 'Parkir Halaman',
      specSound: 'Panggung & Audio',
      specWifi: 'Konektivitas',
      vehiclesSuffix: 'Kendaraan',
      contactPlaceholder: 'Budi Santoso / PT Maju',
      closeBtn: 'Tutup',
      virtualTourTitle: 'Tur Virtual Ballroom 360°',
      openVirtualTour: 'Buka Tur Virtual',
      interestedPrefix: 'Tertarik dengan:',
      noPackages: 'Belum ada paket acara aktif.',
      eventTypes: {
        Wedding: 'Pernikahan / Resepsi',
        'Seminar / Corporate': 'Seminar / Korporasi',
        'Reunion / Gathering': 'Reuni / Gathering',
        Other: 'Lainnya',
      },
    },
    homeSections: {
      ballroomEyebrow: 'Venue Unggulan',
      ballroomTitle: 'Aula & Ballroom untuk Pernikahan, Seminar & Reuni',
      ballroomDesc:
        'Selenggarakan resepsi berkesan, reuni alumni, atau konferensi perusahaan di aula Sidareja yang luas—didukung parkir halaman dan VIP Suite berdekatan.',
      exploreBallroom: 'Lihat Ballroom & Paket',
      inquireNow: 'Tanya Jadwal Acara',
      packagesEyebrow: 'Penawaran Spesial',
      packagesTitle: 'Paket Menginap & Acara Pilihan',
      socialEyebrow: 'Galeri Video',
      socialTitle: 'Momen di Hotel Paradise Sidareja',
      locationEyebrow: 'Lokasi & Arah',
      locationTitle: 'Di Jantung Kota Sidareja',
      locationSub:
        'Terletak strategis 100 meter dari Alun-Alun Sidareja dengan akses mudah dari Stasiun Sidareja dan jalur utama Cilacap Barat.',
      openMaps: 'Buka Google Maps',
      callWhatsApp: 'Hubungi / WhatsApp Resepsionis',
      footerDesc:
        'Hotel & aula acara nyaman di Sidareja, Cilacap, Jawa Tengah. Pemesanan langsung online atau bayar di hotel.',
      footerContact: 'Kontak',
      footerQuickLinks: 'Tautan Cepat',
      footerStaff: 'Staf Hotel',
      footerStaffDesc: 'Akses dasbor operasional Front Desk, Room Board, dan Pengaturan.',
      footerStaffBtn: 'Portal Staff PMS',
    },
    bookingLookup: {
      title: 'Cari Pesanan Anda',
      subtitle: 'Masukkan kode booking dan email atau nomor WhatsApp yang digunakan saat pemesanan.',
      codeLabel: 'Kode Booking',
      contactLabel: 'Email atau Nomor WhatsApp',
      submitBtn: 'Cari Reservasi',
      recentLabel: 'Pesanan terakhir Anda:',
    },
    bookingDetail: {
      guestLabel: 'Tamu',
      checkIn: 'Check-in',
      checkOut: 'Check-out',
      paymentMethod: 'Metode Pembayaran',
      assignedRoom: 'Nomor Kamar',
      atCheckIn: 'Ditetapkan saat Check-in',
      folioTitle: 'Rincian Tagihan',
      roomCharges: 'Biaya Kamar',
      extras: 'Biaya Tambahan',
      paid: 'Sudah Dibayar',
      remainingBalance: 'Sisa Tagihan',
      copyCode: 'Salin Kode',
      copied: 'Tersalin!',
      confirmWhatsApp: 'Konfirmasi / Kirim via WhatsApp',
      printVoucher: 'Cetak / Simpan Voucher',
      directions: 'Petunjuk Arah (Google Maps)',
      noticeTitle: 'Informasi Kedatangan & Pembayaran',
      checkInPolicy: 'Check-in standar mulai pukul 14:00 WIB · Check-out maksimal pukul 12:00 WIB.',
      payAtHotelHold:
        'Untuk pemesanan Bayar di Hotel, kamar ditahan hingga pukul 18:00 WIB pada hari kedatangan. Hubungi resepsionis jika tiba lebih malam.',
      frontDeskContact: 'Hubungi Resepsionis WhatsApp',
      lookupFailed: 'Gagal memuat pesanan',
      retry: 'Coba Lagi',
      tryAnother: 'Coba Kode Lain',
      contactRequired: 'Parameter verifikasi kontak (email atau nomor HP) diperlukan.',
    },
    pmsNav: {
      frontDesk: 'Meja Depan',
      roomBoard: 'Papan Kamar',
      roomsRates: 'Kamar & Tarif',
      socialVideos: 'Video Sosial',
      settings: 'Pengaturan',
      publicSite: 'Lihat Website',
      logout: 'Keluar',
      openMenu: 'Buka menu PMS',
      closeMenu: 'Tutup menu PMS',
    },
    pmsLogin: {
      title: 'Masuk Staf PMS',
      subtitle: 'Khusus personel resmi hotel (Admin, Resepsionis, Housekeeping).',
      usernameLabel: 'Username',
      usernamePlaceholder: 'cth. frontdesk',
      passwordLabel: 'Kata Sandi',
      showPassword: 'Tampilkan kata sandi',
      hidePassword: 'Sembunyikan kata sandi',
      submit: 'Masuk',
      submitting: 'Memverifikasi...',
      authFailed: 'Autentikasi gagal.',
    },
    pmsSettings: {
      title: 'Pengaturan Branding & Tema Hotel',
      subtitle: 'Kelola identitas properti, kebijakan check-in, dan tampilan situs publik.',
      refresh: 'Muat Ulang',
      saveBtn: 'Simpan Pengaturan',
      savedMsg: 'Pengaturan tersimpan dan langsung disinkronkan ke situs publik.',
      retry: 'Coba Lagi',
      card1Title: '1. Identitas Hotel & Kontak Reservasi',
      hotelName: 'Nama Hotel',
      heroTagline: 'Tagline Utama (Hero)',
      whatsappNumber: 'Nomor WhatsApp Reservasi',
      whatsappHelper: 'Digunakan oleh tombol pemesanan kamar & pertanyaan ballroom di situs publik.',
      contactEmail: 'Email Kontak',
      fullAddress: 'Alamat Lengkap',
      card2Title: '2. Kebijakan Pemesanan & Check-in (Aturan Operasional)',
      cutoffLabel: 'Batas Waktu Bayar di Hotel',
      cutoffHelper: 'Reservasi Bayar di Hotel yang belum dibayar ditahan hingga jam ini pada hari kedatangan.',
      checkInLabel: 'Jam Check-in Standar',
      checkInHelper: 'Ditampilkan pada voucher pemesanan tamu dan panduan kedatangan.',
      checkOutLabel: 'Jam Check-out Standar',
      checkOutHelper: 'Ditampilkan pada voucher pemesanan tamu dan panduan kepulangan.',
      card3Title: '3. Tampilan Situs Publik & Preset Tema',
      accentHex: 'Warna Aksen (Hex)',
      resetPreset: 'Reset ke Preset',
      presetDescriptions: {
        'classic-stone': 'Estetika netral hangat dengan kontras batu alam yang rapi.',
        'tropical-resort': 'Krem hangat dengan aksen hijau zamrud khas resor tropis.',
        'urban-boutique': 'Tema butik gelap modern dengan kontras tinggi.',
      },
    },
    pmsRooms: {
      title: 'Manajemen Kamar & Tarif',
      subtitle: 'Perubahan langsung tersinkronisasi ke beranda publik, katalog /rooms, dan ketersediaan kamar.',
      refresh: 'Muat Ulang',
      addRoomType: 'Tambah Tipe Kamar',
      tabRoomTypes: 'Tipe Kamar',
      tabPhysicalRooms: 'Kamar Fisik',
      tabBundles: 'Paket Pilihan',
      tabBallroom: 'Ballroom & Acara',
      hiddenTypeTag: '(Tipe Tersembunyi)',
      active: 'Aktif',
      hidden: 'Tersembunyi',
      editRoomType: 'Edit Tipe Kamar',
      perNight: '/ malam',
      physicalTitle: 'Kamar Fisik / Physical Rooms',
      physicalSubtitle: 'Kelola unit kamar fisik per lantai dan tipe kamar. Kamar aktif (non-Perbaikan) otomatis dihitung dalam ketersediaan situs publik.',
      addPhysicalRoom: 'Tambah Kamar Fisik',
      editPhysicalRoom: 'Edit Kamar Fisik',
      allTypes: 'Semua Tipe Kamar',
      allFloors: 'Semua Lantai',
      roomNumberLabel: 'Nomor Kamar',
      roomNumberPlaceholder: 'cth. 105, P105',
      floorLabel: 'Lantai',
      roomTypeLabel: 'Tipe Kamar',
      statusLabel: 'Status Awal / Operasional',
      saveRoom: 'Simpan Kamar',
      createRoom: 'Tambah Kamar',
      cancel: 'Batal',
      deleteConfirm: 'Hapus kamar fisik ini? Kamar dengan reservasi aktif tidak dapat dihapus.',
      noPhysicalRooms: 'Belum ada kamar fisik terdaftar.',
      unitsCount: 'kamar fisik',
      maintCount: 'perbaikan',
      floorPrefix: 'Lantai',
      roomPrefix: 'Kamar',
      statusClean: 'Bersih',
      statusDirty: 'Kotor',
      statusOccupied: 'Terisi',
      statusMaintenance: 'Perbaikan',
      statusMaintenanceFull: 'Perbaikan',
      addUnitQuick: '+ Unit',
    },
    pmsRoomBoard: {
      title: 'Papan Kamar & Housekeeping',
      subtitle: 'Kesiapan kamar fisik secara langsung, tamu check-in aktif, dan penempatan walk-in per lantai.',
      refresh: 'Muat Ulang',
      retry: 'Coba Lagi',
      clean: 'Bersih',
      occupied: 'Terisi',
      dirty: 'Kotor',
      maint: 'Perbaikan',
      unassignedSingle: 'Pemesanan Online Terkonfirmasi menunggu penempatan kamar:',
      unassignedPlural: 'Pemesanan Online Terkonfirmasi menunggu penempatan kamar:',
      unassignedHint: 'Tetapkan kamar fisik yang bersih sebelum menerima tamu walk-in untuk kamar terakhir yang tersedia.',
      assignBtn: 'Tetapkan',
      emptyTitle: 'Belum ada kamar fisik',
      emptyDesc: 'Tambahkan kamar fisik di menu Kamar & Tarif untuk mengelola kesiapan housekeeping.',
      floorPrefix: 'Lantai',
      roomPrefix: 'Kamar',
      hkPrefix: 'HK',
      outPrefix: 'Keluar',
      viewCheckOut: 'Lihat / Check-Out',
      bookRoom: 'Pesan Kamar',
    },
  },
  en: {
    nav: {
      rooms: 'Rooms',
      roomsSuites: 'Rooms & Suites',
      ballroom: 'Ballroom',
      aulaBallroom: 'Aula & Ballroom',
      packages: 'Packages',
      location: 'Location',
      myBooking: 'My Booking',
      staffPms: 'Staff PMS',
      bookNow: 'Book Now',
      openMenu: 'Open navigation menu',
      closeMenu: 'Close navigation menu',
    },
    hero: {
      locationTag: 'Sidareja · Cilacap · Central Java',
      tagline: 'Comfort Stay & Event Ballroom in the Heart of Sidareja',
      subtitle:
        'Sanctuary hospitality steps from Alun-Alun Sidareja—featuring direct courtyard parking, air-conditioned suites, and an elegant event ballroom.',
      checkInOut: 'Check-in & Check-out',
      guestsRooms: 'Guests & Rooms',
      checkAvailability: 'Check Availability',
      philosophyLabel: 'Our Philosophy',
      philosophyTitle:
        'A serene sanctuary in West Cilacap designed for travelers, families, and celebrations.',
      philosophyBody:
        'Whether arriving for business across Cilacap, hosting a family wedding in our Aula Ballroom, or resting on an overland journey, enjoy spacious grounds, direct front-door parking, and instant online or pay-at-hotel booking.',
      highlights: [
        { title: 'Air-Conditioned', sub: 'Restful rooms' },
        { title: 'Aula & Ballroom', sub: 'Weddings & gatherings' },
        { title: 'Courtyard Parking', sub: 'Direct room access' },
        { title: '100m to Alun-Alun', sub: 'Central Sidareja' },
      ],
    },
    rooms: {
      eyebrow: 'Accommodations',
      title: 'Rooms & Suites',
      selectDates: 'Select dates',
      prev: 'Previous rooms',
      next: 'Next rooms',
      viewAll: 'View All Rooms',
      all: 'All',
      standardDeluxe: 'Standard & Deluxe',
      suites: 'Suites',
      family: 'Family',
      noRoomsCategory: 'No rooms in this category',
      noRoomsTitle: 'No rooms match your criteria',
      noRoomsSub: 'Try adjusting your dates or guest count.',
      soldOut: 'Sold Out',
      leftSuffix: 'left',
      perNight: 'per night',
      max: 'max',
      night: 'night',
      nights: 'nights',
      bookNow: 'Book Now',
      roomDetails: 'Room Details',
      unableToLoad: 'Unable to load live room availability',
      retry: 'Retry',
    },
    catalog: {
      backHome: 'Home',
      pageEyebrow: 'Room Directory',
      pageTitle: 'Compare Rooms & Suites',
      sortBy: 'Sort by:',
      recommended: 'Recommended',
      priceLowHigh: 'Price: Low to High',
      capacity: 'Capacity',
      photos: 'Photos',
      totalFor: 'total for',
      room: 'room',
      rooms: 'rooms',
      taxesIncluded: 'Includes taxes & service',
      checkInLabel: 'Check-in',
      checkOutLabel: 'Check-out',
    },
    detail: {
      home: 'Home',
      rooms: 'Rooms',
      viewAllPhotos: 'View All Photos',
      amenitiesTitle: 'Room Amenities',
      houseRulesTitle: 'House Rules & Policies',
      checkInTime: 'Check-in from 14:00 · Check-out by 12:00',
      extraBed: 'Extra bed available upon request at check-in',
      reschedule: 'Flexible reschedule at least 24 hours before arrival',
      reserveNow: 'Reserve Now',
      itemizedTotal: 'Price Breakdown',
      otherRoomsTitle: 'Explore Other Rooms',
      reviewsEyebrow: 'Guest Reviews',
      reviewsTitle: 'Verified Guest Ratings',
      reviewsScoreLabel: 'Excellent',
      reviewsBasedOn: 'Based on 128 verified guest & Google reviews',
      readGoogleReviews: 'Read all reviews on Google Maps',
      verifiedStay: 'Verified Stay',
      cleanliness: 'Cleanliness',
      comfort: 'Comfort',
      staffService: 'Staff & Service',
      locationScore: 'Location',
    },
    modals: {
      size: 'Size',
      bed: 'Bed',
      maxGuests: 'Max Guests',
      includedAmenities: 'Included Amenities',
      checkInPolicy: 'Check-in 14:00 · Check-out 12:00 · Free parking & breakfast for 2',
      close: 'Close',
      bookRoom: 'Book This Room',
      instantTitle: 'Reservation Summary',
      guestName: 'Full Guest Name',
      guestPhone: 'WhatsApp / Phone Number',
      guestEmail: 'Email (Optional)',
      paymentMethod: 'Payment Method',
      payAtHotel: 'Pay at Hotel (Cash / QRIS)',
      payOnline: 'Bank Transfer / Online Payment',
      submitReservation: 'Submit Reservation',
      confirmWhatsApp: 'Confirm via WhatsApp',
      bookingConfirmed: 'Reservation Confirmed',
      bookingCodeLabel: 'Booking Code',
    },
    ballroom: {
      home: 'Home',
      breadcrumb: 'Aula & Ballroom',
      eyebrow: 'Signature Event Venue · Sidareja',
      heroTitle: 'Aula & Ballroom for Weddings, Seminars & Gatherings',
      heroSub:
        'A 520 m² pillar-free celebration and conference hall in the heart of Sidareja—paired with VIP holding suites, pro audio-visual rigs, and direct courtyard parking for 60+ vehicles.',
      virtualTourBtn: '360° Virtual Ballroom Tour',
      virtualTourDesc:
        'Interactive panoramic walkthrough of our 520 m² Aula & Ballroom is being prepared. In the meantime, you can schedule a live video or in-person site visit with our events coordinator.',
      scheduleVisit: 'Schedule Site Visit',
      specsTitle: 'Technical Specifications',
      seatingTitle: 'Seating Configurations',
      seatingSub: 'Adaptable floor plans tailored to your ceremony, conference, or celebration.',
      packagesTitle: 'Curated Event & Stay Packages',
      packagesSub: 'Select a package to pre-fill your availability inquiry on the right.',
      inquirePackage: 'Inquire Package',
      conciergeEyebrow: 'Event Concierge',
      inquiryTitle: 'Check Ballroom Availability',
      inquirySub:
        'Send your event date and layout preferences directly to our Sidareja events desk via WhatsApp.',
      inquiryPrepared: 'Inquiry prepared for WhatsApp',
      inquiryFallback:
        'If WhatsApp did not open automatically, click below to send your event inquiry.',
      openWhatsApp: 'Open WhatsApp Message',
      eventType: 'Event Type',
      preferredDate: 'Preferred Date',
      estGuests: 'Est. Guests',
      contactName: 'Contact Name / Organization',
      whatsappNumber: 'WhatsApp Number',
      notes: 'Notes & Requirements',
      notesPlaceholder: 'Stage setup, catering preferences, or guest room blocks...',
      sendInquiry: 'Send Inquiry via WhatsApp',
      specArea: 'Total Area',
      specCeiling: 'Ceiling Height',
      specParking: 'Courtyard Parking',
      specSound: 'Stage & Sound',
      specWifi: 'Connectivity',
      vehiclesSuffix: 'Vehicles',
      contactPlaceholder: 'Budi Santoso / PT Maju',
      closeBtn: 'Close',
      virtualTourTitle: '360° Virtual Ballroom Tour',
      openVirtualTour: 'Open Virtual Tour',
      interestedPrefix: 'Interested in:',
      noPackages: 'No active event packages configured.',
      eventTypes: {
        Wedding: 'Wedding',
        'Seminar / Corporate': 'Seminar / Corporate',
        'Reunion / Gathering': 'Reunion / Gathering',
        Other: 'Other',
      },
    },
    homeSections: {
      ballroomEyebrow: 'Signature Venue',
      ballroomTitle: 'Aula & Ballroom for Weddings, Reunions & Seminars',
      ballroomDesc:
        'Host memorable receptions, alumni reunions, or regional corporate conferences in our spacious Sidareja ballroom—backed by wide courtyard parking and adjacent VIP Suites.',
      exploreBallroom: 'Explore Ballroom & Packages',
      inquireNow: 'Quick Event Inquiry',
      packagesEyebrow: 'Curated Bundles',
      packagesTitle: 'Stay & Event Packages',
      socialEyebrow: 'Social Highlights',
      socialTitle: 'Moments at Hotel Paradise Sidareja',
      locationEyebrow: 'Location & Directions',
      locationTitle: 'In the Heart of Sidareja',
      locationSub:
        'Strategically located 100 meters from Alun-Alun Sidareja with convenient access from Sidareja Station and West Cilacap corridors.',
      openMaps: 'Open Google Maps',
      callWhatsApp: 'Call / WhatsApp Reception',
      footerDesc:
        'Boutique stay & event ballroom in Sidareja, Cilacap, Central Java. Instant online booking or pay-at-hotel.',
      footerContact: 'Contact',
      footerQuickLinks: 'Quick Links',
      footerStaff: 'Hotel Staff',
      footerStaffDesc: 'Access the Front Desk, Room Board, and Settings portal.',
      footerStaffBtn: 'Staff PMS Portal',
    },
    bookingLookup: {
      title: 'Find Your Booking',
      subtitle: 'Enter your booking code and the email or phone number used at checkout.',
      codeLabel: 'Booking Code',
      contactLabel: 'Email or WhatsApp Number',
      submitBtn: 'Lookup Reservation',
      recentLabel: 'Your recent booking:',
    },
    bookingDetail: {
      guestLabel: 'Guest',
      checkIn: 'Check-in',
      checkOut: 'Check-out',
      paymentMethod: 'Payment Method',
      assignedRoom: 'Assigned Room',
      atCheckIn: 'At Check-in',
      folioTitle: 'Guest Folio',
      roomCharges: 'Room Charges',
      extras: 'Extras',
      paid: 'Paid',
      remainingBalance: 'Remaining Balance',
      copyCode: 'Copy Code',
      copied: 'Copied!',
      confirmWhatsApp: 'Confirm / Send via WhatsApp',
      printVoucher: 'Download / Print Voucher',
      directions: 'Directions (Google Maps)',
      noticeTitle: 'Arrival & Payment Notice',
      checkInPolicy: 'Standard check-in starts at 14:00 WIB · Check-out by 12:00 WIB.',
      payAtHotelHold:
        'For Pay at Hotel bookings, rooms are held until 18:00 WIB on arrival day. Contact reception if arriving later.',
      frontDeskContact: 'Contact Front Desk WhatsApp',
      lookupFailed: 'Booking lookup failed',
      retry: 'Retry',
      tryAnother: 'Try Another Code',
      contactRequired: 'Contact verification query parameter is required.',
    },
    pmsNav: {
      frontDesk: 'Front Desk',
      roomBoard: 'Room Board',
      roomsRates: 'Rooms & Rates',
      socialVideos: 'Social Videos',
      settings: 'Settings',
      publicSite: 'Public Site',
      logout: 'Logout',
      openMenu: 'Open PMS menu',
      closeMenu: 'Close PMS menu',
    },
    pmsLogin: {
      title: 'Staff PMS Sign In',
      subtitle: 'Authorized hotel personnel only (Admin, Front Desk, Housekeeping).',
      usernameLabel: 'Username',
      usernamePlaceholder: 'e.g. frontdesk',
      passwordLabel: 'Password',
      showPassword: 'Show password',
      hidePassword: 'Hide password',
      submit: 'Sign In',
      submitting: 'Signing in...',
      authFailed: 'Authentication failed.',
    },
    pmsSettings: {
      title: 'Hotel Branding & Theme Settings',
      subtitle: 'Manage property identity, check-in policies, and storefront appearance.',
      refresh: 'Refresh',
      saveBtn: 'Save Settings',
      savedMsg: 'Settings saved and synced to the public storefront.',
      retry: 'Retry',
      card1Title: '1. Hotel Identity & Contact Details',
      hotelName: 'Hotel Name',
      heroTagline: 'Hero Tagline',
      whatsappNumber: 'WhatsApp Reservation Number',
      whatsappHelper: 'Used by public room booking & ballroom inquiry CTAs.',
      contactEmail: 'Contact Email',
      fullAddress: 'Full Address',
      card2Title: '2. Booking & Check-in Policies (Operational Rules)',
      cutoffLabel: 'Pay-at-Hotel Cutoff Time',
      cutoffHelper: 'Unpaid Pay-at-Hotel reservations are held until this time on check-in day.',
      checkInLabel: 'Standard Check-in Time',
      checkInHelper: 'Displayed on guest booking vouchers and arrival notices.',
      checkOutLabel: 'Standard Check-out Time',
      checkOutHelper: 'Displayed on guest booking vouchers and departure notices.',
      card3Title: '3. Storefront Appearance & Theme Preset',
      accentHex: 'Accent Hex Color',
      resetPreset: 'Reset to Preset',
      presetDescriptions: {
        'classic-stone': 'Warm neutral hospitality aesthetic with crisp stone contrast.',
        'tropical-resort': 'Warm sandstone ivory with deep forest-emerald accents.',
        'urban-boutique': 'Cohesive dark-slate boutique theme with high-contrast highlights.',
      },
    },
    pmsRooms: {
      title: 'Rooms & Rates Management',
      subtitle: 'Changes sync immediately to the public homepage, /rooms catalog, and live room availability.',
      refresh: 'Refresh',
      addRoomType: 'Add Room Type',
      tabRoomTypes: 'Room Types',
      tabPhysicalRooms: 'Physical Rooms',
      tabBundles: 'Featured Packages',
      tabBallroom: 'Ballroom & Events',
      hiddenTypeTag: '(Hidden Type)',
      active: 'Active',
      hidden: 'Hidden',
      editRoomType: 'Edit Room',
      perNight: '/ night',
      physicalTitle: 'Physical Rooms / Kamar Fisik',
      physicalSubtitle: 'Manage physical room units by floor and room type. Active non-maintenance rooms automatically determine public booking availability.',
      addPhysicalRoom: 'Add Physical Room',
      editPhysicalRoom: 'Edit Physical Room',
      allTypes: 'All Room Types',
      allFloors: 'All Floors',
      roomNumberLabel: 'Room Number',
      roomNumberPlaceholder: 'e.g. 105, P105',
      floorLabel: 'Floor',
      roomTypeLabel: 'Room Type',
      statusLabel: 'Initial / Operational Status',
      saveRoom: 'Save Room',
      createRoom: 'Create Room',
      cancel: 'Cancel',
      deleteConfirm: 'Delete this physical room? Rooms with active reservations cannot be deleted.',
      noPhysicalRooms: 'No physical rooms configured yet.',
      unitsCount: 'physical rooms',
      maintCount: 'maint.',
      floorPrefix: 'Floor',
      roomPrefix: 'Room',
      statusClean: 'Clean',
      statusDirty: 'Dirty',
      statusOccupied: 'Occupied',
      statusMaintenance: 'Maint.',
      statusMaintenanceFull: 'Maintenance',
      addUnitQuick: '+ Unit',
    },
    pmsRoomBoard: {
      title: 'Housekeeping & Room Board',
      subtitle: 'Live physical room readiness, active check-ins, and direct walk-in assignment by floor.',
      refresh: 'Refresh',
      retry: 'Retry',
      clean: 'Clean',
      occupied: 'Occupied',
      dirty: 'Dirty',
      maint: 'Maint.',
      unassignedSingle: 'Confirmed Online Booking awaiting room assignment:',
      unassignedPlural: 'Confirmed Online Bookings awaiting room assignment:',
      unassignedHint: 'Assign a clean physical room before accepting walk-ins for the last available rooms.',
      assignBtn: 'Assign',
      emptyTitle: 'No physical rooms configured',
      emptyDesc: 'Add physical rooms in Rooms & Rates to manage housekeeping readiness.',
      floorPrefix: 'Floor',
      roomPrefix: 'Room',
      hkPrefix: 'HK',
      outPrefix: 'Out',
      viewCheckOut: 'View / Check-Out',
      bookRoom: 'Book Room',
    },
  },
} as const;

export type TranslationDict = (typeof translations)['id'] | (typeof translations)['en'];

interface LanguageContextValue {
  locale: Locale;
  setLocale: (next: Locale) => void;
  t: TranslationDict;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);
export const LOCALE_COOKIE_NAME = 'NEXT_LOCALE';

function readCookieLocale(): Locale | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.match(/(?:^|;\s*)NEXT_LOCALE=(id|en)(?:;|$)/);
  return match ? (match[1] as Locale) : null;
}

function persistLocaleSync(next: Locale) {
  try {
    window.localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // Ignore storage errors
  }
  if (typeof document !== 'undefined') {
    document.cookie = `${LOCALE_COOKIE_NAME}=${next}; path=/; max-age=31536000; SameSite=Lax`;
    document.documentElement.lang = next;
  }
}

export function LanguageProvider({
  children,
  initialLocale = 'id',
}: {
  children: React.ReactNode;
  initialLocale?: Locale;
}) {
  const [locale, setLocaleState] = useState<Locale>(initialLocale);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      try {
        const cookieVal = readCookieLocale();
        const saved = window.localStorage.getItem(STORAGE_KEY);
        const resolved: Locale =
          cookieVal ?? (saved === 'en' ? 'en' : 'id');
        setLocaleState(resolved);
        persistLocaleSync(resolved);
      } catch {
        // Ignore storage errors
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, []);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    persistLocaleSync(next);
  }, []);

  const value = useMemo<LanguageContextValue>(
    () => ({
      locale,
      setLocale,
      t: translations[locale],
    }),
    [locale, setLocale],
  );

  return (
    <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    return {
      locale: 'id',
      setLocale: () => {},
      t: translations.id,
    };
  }
  return ctx;
}

export function buildRoomBookingWhatsAppMessage(params: {
  locale: Locale;
  hotelName: string;
  bookingCode: string;
  roomName: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  guests: number;
  guestName: string;
  totalFormatted: string;
}): string {
  if (params.locale === 'id') {
    return [
      `Halo ${params.hotelName}, saya ingin mengonfirmasi pemesanan kamar:`,
      `• Kode Booking: ${params.bookingCode}`,
      `• Nama Tamu: ${params.guestName}`,
      `• Tipe Kamar: ${params.roomName}`,
      `• Tanggal: ${params.checkIn} s/d ${params.checkOut} (${params.nights} malam)`,
      `• Jumlah Tamu: ${params.guests} orang`,
      `• Estimasi Total: ${params.totalFormatted}`,
    ].join('\n');
  }

  return [
    `Hello ${params.hotelName}, I would like to confirm my room reservation:`,
    `• Booking Code: ${params.bookingCode}`,
    `• Guest Name: ${params.guestName}`,
    `• Room Type: ${params.roomName}`,
    `• Dates: ${params.checkIn} to ${params.checkOut} (${params.nights} ${params.nights === 1 ? 'night' : 'nights'})`,
    `• Guests: ${params.guests}`,
    `• Estimated Total: ${params.totalFormatted}`,
  ].join('\n');
}

export function buildBallroomWhatsAppMessage(params: {
  locale: Locale;
  hotelName: string;
  eventType: string;
  preferredDate: string;
  guestCount: string | number;
  contactName: string;
  whatsappNumber?: string;
  notes?: string;
}): string {
  if (params.locale === 'id') {
    return [
      `Halo ${params.hotelName}, saya ingin menanyakan ketersediaan Aula & Ballroom:`,
      `• Jenis Acara: ${params.eventType}`,
      `• Tanggal Acara: ${params.preferredDate || 'Fleksibel'}`,
      `• Estimasi Tamu: ${params.guestCount} orang`,
      `• Nama / Instansi: ${params.contactName}`,
      params.whatsappNumber ? `• WhatsApp: ${params.whatsappNumber}` : '',
      params.notes?.trim() ? `• Catatan: ${params.notes.trim()}` : '',
    ]
      .filter(Boolean)
      .join('\n');
  }

  return [
    `Hello ${params.hotelName}, I would like to inquire about Aula & Ballroom availability:`,
    `• Event Type: ${params.eventType}`,
    `• Preferred Date: ${params.preferredDate || 'Flexible'}`,
    `• Estimated Guests: ${params.guestCount} guests`,
    `• Contact / Org: ${params.contactName}`,
    params.whatsappNumber ? `• WhatsApp: ${params.whatsappNumber}` : '',
    params.notes?.trim() ? `• Notes: ${params.notes.trim()}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

export function formatBookingStatus(status: string, locale: Locale): string {
  const map: Record<string, { id: string; en: string }> = {
    CONFIRMED: { id: 'Terkonfirmasi', en: 'Confirmed' },
    PENDING_PAYMENT: { id: 'Menunggu Pembayaran', en: 'Pending Payment' },
    CHECKED_IN: { id: 'Sudah Check-in', en: 'Checked In' },
    CHECKED_OUT: { id: 'Sudah Check-out', en: 'Checked Out' },
    CANCELLED: { id: 'Dibatalkan', en: 'Cancelled' },
    EXPIRED: { id: 'Kedaluwarsa', en: 'Expired' },
  };
  return map[status]?.[locale] ?? status;
}

export function formatPaymentStatus(status: string, locale: Locale): string {
  const map: Record<string, { id: string; en: string }> = {
    UNPAID: { id: 'Belum Dibayar', en: 'Unpaid' },
    PAID: { id: 'Lunas', en: 'Paid' },
    PARTIAL: { id: 'Sebagian', en: 'Partial' },
    REFUNDED: { id: 'Dikembalikan', en: 'Refunded' },
  };
  return map[status]?.[locale] ?? status;
}

export function formatPaymentMethod(method: string, locale: Locale): string {
  const map: Record<string, { id: string; en: string }> = {
    PAY_AT_HOTEL: { id: 'Bayar di Hotel', en: 'Pay at Hotel' },
    ONLINE: { id: 'Pembayaran Online', en: 'Online Payment' },
  };
  return map[method]?.[locale] ?? method;
}

export interface RecentBookingEntry {
  code: string;
  contact: string;
}

const RECENT_BOOKINGS_KEY = 'hps_recent_bookings';

export function saveRecentBooking(entry: RecentBookingEntry): void {
  if (!entry.code) return;
  try {
    const raw = window.localStorage.getItem(RECENT_BOOKINGS_KEY);
    const parsed: RecentBookingEntry[] = raw ? JSON.parse(raw) : [];
    const filtered = parsed.filter((item) => item.code !== entry.code);
    const next = [entry, ...filtered].slice(0, 3);
    window.localStorage.setItem(RECENT_BOOKINGS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
}

export function getRecentBookings(): RecentBookingEntry[] {
  try {
    const raw = window.localStorage.getItem(RECENT_BOOKINGS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is RecentBookingEntry =>
        typeof item?.code === 'string' && typeof item?.contact === 'string',
    );
  } catch {
    return [];
  }
}
