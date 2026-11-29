export type Language = 'EN' | 'BM';

export interface TranslationDictionary {
  nav: {
    home: string;
    why: string;
    check: string;
    cta: string;
    langSelect: string;
  };
  hero: {
    badge: string;
    headlinePart1: string;
    headlinePart2: string;
    subtext: string;
    productIntro: string;
    primaryCta: string;
    secondaryCta: string;
    visualMessageHeader: string;
    visualSenderName: string;
    visualSenderTitle: string;
    visualMessageText: string;
    visualTagUrgent: string;
    visualTagFee: string;
    visualTagIC: string;
    visualPausePhrase: string;
  };
  why: {
    title: string;
    subtitle: string;
    card1Title: string;
    card1Text: string;
    card2Title: string;
    card2Text: string;
    card3Title: string;
    card3Text: string;
    bottomCtaText: string;
    bottomCtaButton: string;
  };
  checker: {
    toolBadge: string;
    title: string;
    subtitle: string;
    inputLabel: string;
    placeholder: string;
    preserveOriginalText: string;
    uploadButton: string;
    uploadInstructions: string;
    removeImage: string;
    sampleSuspicious: string;
    sampleCalmer: string;
    checkButton: string;
    checkingButton: string;
    clearButton: string;
    privacyNote: string;
    authMissing: string;
    genericError: string;
    timeoutError: string;
    networkError: string;
    quotaError: string;
    invalidKeyError: string;
  };
  results: {
    feature1Title: string;
    feature2Title: string;
    levelHigh: string;
    levelMid: string;
    levelLow: string;
    headlineHigh: string;
    headlineMid: string;
    headlineLow: string;
    descHigh: string;
    descMid: string;
    descLow: string;
    askingTitle: string;
    flagsTitle: string;
    replySectionTitle: string;
    replyCardLabel: string;
    intentionLabel: string;
    intentionAccept: string;
    intentionAcceptDesc: string;
    intentionInfo: string;
    intentionInfoDesc: string;
    intentionReject: string;
    intentionRejectDesc: string;
    generatingReply: string;
    generateNewReply: string;
    editableReplyHint: string;
    copyButton: string;
    copiedButton: string;
    disclaimer: string;
  };
  footer: {
    tagline: string;
    safetyReminder: string;
    backToChecker: string;
    statement: string;
  };
}

export const translations: Record<Language, TranslationDictionary> = {
  EN: {
    nav: {
      home: 'Home',
      why: 'Why Semak Dulu',
      check: 'Check Offer',
      cta: 'Semak Mesej',
      langSelect: 'Language',
    },
    hero: {
      badge: 'Malaysian Student Digital Safety Tool',
      headlinePart1: 'Excited dapat internship?',
      headlinePart2: 'Semak dulu sebelum reply.',
      subtext: 'Not every internship offer deserves an immediate YES. Before sending your IC, paying a fee, or clicking a link, take a moment to check what the message is asking.',
      productIntro: 'Semak Dulu helps Malaysian students spot suspicious internship messages and prepare a safer reply — without making decisions for you.',
      primaryCta: 'Check an Internship Offer',
      secondaryCta: 'Why should I check?',
      visualMessageHeader: 'WhatsApp Offer',
      visualSenderName: 'HR TalentHub Malaysia',
      visualSenderTitle: 'Online Recruiter',
      visualMessageText: 'Slot almost full! Send IC photo (front & back) + pay RM50 deposit to confirm allowance RM1,800...',
      visualTagUrgent: 'Urgency Pressure',
      visualTagFee: 'Upfront Fee (RM50)',
      visualTagIC: 'IC Requested',
      visualPausePhrase: 'Pause before you trust.',
    },
    why: {
      title: 'Why Semak Dulu?',
      subtitle: 'Scammers exploit excitement and false urgency. Here is why taking a breath protects your future.',
      card1Title: '01 — Your IC is personal',
      card1Text: 'Do not casually share photos of your IC with unknown recruiters.',
      card2Title: '02 — Internship should not cost you money',
      card2Text: 'Be careful when someone requests registration fees, deposits, or payments before confirming an opportunity.',
      card3Title: '03 — Urgency can be a warning sign',
      card3Text: 'Messages that pressure you to reply immediately or claim that only a few slots remain deserve closer checking.',
      bottomCtaText: 'Received a message that makes you feel uneasy or rushed?',
      bottomCtaButton: 'Check Your Offer Now',
    },
    checker: {
      toolBadge: 'Semak Dulu Checker',
      title: 'Read the Offer & Check Safety',
      subtitle: 'Paste an offer message or upload a screenshot. Semak Dulu inspects what is being asked.',
      inputLabel: 'Internship message text',
      placeholder: 'Paste the WhatsApp, Telegram, or email message here...',
      preserveOriginalText: 'Preserves original text language',
      uploadButton: 'Upload Screenshot',
      uploadInstructions: 'Upload PNG or JPG screenshot of the message',
      removeImage: 'Remove image',
      sampleSuspicious: 'Try Suspicious Offer',
      sampleCalmer: 'Try Calmer Offer',
      checkButton: 'Check',
      checkingButton: 'Checking offer...',
      clearButton: 'Clear',
      privacyNote: 'Your message is processed for checking only. Semak Dulu does not save your message, screenshot, or result.',
      authMissing: 'AI checking is unavailable because authentication has not been configured.',
      genericError: 'Failed to complete analysis. Please try again.',
      timeoutError: 'The request took too long to respond. Please try again.',
      networkError: 'Unable to connect to the server. Please check your internet connection.',
      quotaError: 'AI service rate limit reached. Please wait a moment and try again.',
      invalidKeyError: 'Invalid Gemini API key configuration. Please verify server credentials.',
    },
    results: {
      feature1Title: 'Feature 1 — Read the Offer',
      feature2Title: 'Feature 2 — Write the Reply',
      levelHigh: 'HIGH CONCERN',
      levelMid: 'LOOK CLOSER',
      levelLow: 'FEWER SIGNS',
      headlineHigh: 'Wait. Do not send your IC or pay yet.',
      headlineMid: 'Pause and check the details first.',
      headlineLow: 'Fewer warning signs found. Still verify the offer.',
      descHigh: 'Critical red flags were detected. Legitimate employers never request upfront fees or IC photos over messaging apps.',
      descMid: 'Several patterns warrant caution, such as shortened links or urgent countdowns. Take time to verify.',
      descLow: 'The message contains typical recruitment details with no upfront fee requests, but you must still independently verify the company.',
      askingTitle: 'What they are asking you to do',
      flagsTitle: 'Warning signs found',
      replySectionTitle: 'Write the Reply',
      replyCardLabel: 'Suggested verification reply:',
      intentionLabel: 'Choose your reply intention:',
      intentionAccept: 'Accept / Show Interest',
      intentionAcceptDesc: 'Proceed with the opportunity (cautious with safety terms if risk detected)',
      intentionInfo: 'Request More Information',
      intentionInfoDesc: 'Ask for company details, offer letter, or job scope before deciding',
      intentionReject: 'Politely Reject',
      intentionRejectDesc: 'Decline the internship invitation respectfully and professionally',
      generatingReply: 'Generating customized reply...',
      generateNewReply: 'Regenerate Reply',
      editableReplyHint: 'You can edit the text directly before sending:',
      copyButton: 'Copy Reply',
      copiedButton: 'Copied!',
      disclaimer: 'This does not mean the offer is safe. It shows the reasons so you can decide.',
    },
    footer: {
      tagline: 'Before you reply, semak dulu.',
      safetyReminder: 'A digital safety tool built for Malaysian university students.',
      backToChecker: 'Back to Checker',
      statement: 'Built to help students pause, check, and make informed decisions.',
    },
  },
  BM: {
    nav: {
      home: 'Utama',
      why: 'Kenapa Semak Dulu?',
      check: 'Semak Tawaran',
      cta: 'Semak Mesej',
      langSelect: 'Bahasa',
    },
    hero: {
      badge: 'Alat Keselamatan Digital Mahasiswa Malaysia',
      headlinePart1: 'Excited dapat internship?',
      headlinePart2: 'Semak dulu sebelum reply.',
      subtext: 'Bukan semua tawaran latihan industri perlu terus dijawab YA. Sebelum menghantar kad pengenalan (IC), membayar yuran, atau menekan pautan, luangkan masa untuk semak apa yang diminta oleh pengirim.',
      productIntro: 'Semak Dulu membantu mahasiswa Malaysia mengesan mesej tawaran internship yang mencurigakan dan menyediakan balasan yang lebih selamat — tanpa membuat keputusan untuk anda.',
      primaryCta: 'Semak Tawaran Internship',
      secondaryCta: 'Kenapa Perlu Semak?',
      visualMessageHeader: 'Tawaran WhatsApp',
      visualSenderName: 'HR TalentHub Malaysia',
      visualSenderTitle: 'Perekrut Atas Talian',
      visualMessageText: 'Slot terhad! Hantar gambar IC (depan & belakang) + bayar yuran RM50 untuk sahkan elaun RM1,800...',
      visualTagUrgent: 'Desakan Masa',
      visualTagFee: 'Yuran Pendahuluan (RM50)',
      visualTagIC: 'IC Diminta',
      visualPausePhrase: 'Pause before you trust.',
    },
    why: {
      title: 'Kenapa Semak Dulu?',
      subtitle: 'Scammer mengeksploitasi keterujaan dan desakan masa. Fahami mengapa bertenang sejenak melindungi masa depan anda.',
      card1Title: '01 — IC anda adalah peribadi',
      card1Text: 'Jangan sesekali berkongsi gambar IC dengan perekrut yang belum disahkan.',
      card2Title: '02 — Internship tidak patut meminta bayaran',
      card2Text: 'Waspada sekiranya ada pihak meminta yuran pendaftaran, deposit, atau sebarang bayaran sebelum mengesahkan tawaran.',
      card3Title: '03 — Unsur terdesak ialah tanda amaran',
      card3Text: 'Mesej yang mendesak anda membalas serta-merta atau menyatakan kuota hampir habis wajar disemak dengan lebih teliti.',
      bottomCtaText: 'Menerima mesej tawaran yang meragukan atau mendesak?',
      bottomCtaButton: 'Semak Tawaran Anda Sekarang',
    },
    checker: {
      toolBadge: 'Penyemak Semak Dulu',
      title: 'Baca Tawaran & Semak Keselamatan',
      subtitle: 'Tampal teks mesej atau muat naik tangkap layar (screenshot). Semak Dulu menganalisis apa yang diminta.',
      inputLabel: 'Teks mesej tawaran internship',
      placeholder: 'Tampal mesej WhatsApp, Telegram, atau e-mel di sini...',
      preserveOriginalText: 'Mengekalkan bahasa asal mesej',
      uploadButton: 'Muat Naik Screenshot',
      uploadInstructions: 'Muat naik fail tangkap layar PNG atau JPG mesej',
      removeImage: 'Buang gambar',
      sampleSuspicious: 'Cuba Tawaran Mencurigakan',
      sampleCalmer: 'Cuba Tawaran Lebih Tenang',
      checkButton: 'Semak',
      checkingButton: 'Sedang menyemak...',
      clearButton: 'Padam',
      privacyNote: 'Mesej anda diproses untuk tujuan semakan sahaja. Semak Dulu tidak menyimpan mesej, tangkap layar, atau keputusan anda.',
      authMissing: 'Semakan AI tidak tersedia kerana pengesahan belum dikonfigurasi.',
      genericError: 'Gagal melengkapkan semakan. Sila cuba lagi.',
      timeoutError: 'Permintaan mengambil masa terlalu lama. Sila cuba lagi.',
      networkError: 'Tidak dapat menyambung ke pelayan. Sila periksa sambungan internet anda.',
      quotaError: 'Had penggunaan perkhidmatan AI telah dicapai. Sila tunggu sebentar dan cuba lagi.',
      invalidKeyError: 'Kunci API Gemini tidak sah. Sila semak konfigurasi pelayan.',
    },
    results: {
      feature1Title: 'Ciri 1 — Baca Tawaran',
      feature2Title: 'Ciri 2 — Tulis Balasan',
      levelHigh: 'RISIKO TINGGI',
      levelMid: 'PERLU DITELITI',
      levelLow: 'KURANG PETUNJUK MENCURIGAKAN',
      headlineHigh: 'Wait. Do not send your IC or pay yet.',
      headlineMid: 'Pause and check the details first.',
      headlineLow: 'Fewer warning signs found. Still verify the offer.',
      descHigh: 'Tanda amaran kritikal dikesan. Majikan sah tidak akan meminta bayaran pendahuluan atau gambar IC melalui aplikasi pemesejan.',
      descMid: 'Terdapat beberapa petunjuk meragukan seperti pautan pendek atau had kuota mendesak. Luangkan masa untuk pengesahan.',
      descLow: 'Mesej mengandungi corak temuduga biasa tanpa permintaan bayaran, namun anda tetap disarankan mengesahkan syarikat secara bebas.',
      askingTitle: 'Perkara yang diminta oleh pengirim',
      flagsTitle: 'Tanda amaran ditemui',
      replySectionTitle: 'Tulis Balasan',
      replyCardLabel: 'Cadangan balasan untuk pengesahan:',
      intentionLabel: 'Pilih niat balasan anda:',
      intentionAccept: 'Terima / Tunjuk Minat',
      intentionAcceptDesc: 'Meneruskan peluang (berhati-hati dengan syarat pengesahan jika berisiko)',
      intentionInfo: 'Minta Maklumat Lanjut',
      intentionInfoDesc: 'Minta butiran syarikat, surat tawaran, atau skop kerja sebelum membuat keputusan',
      intentionReject: 'Tolak Secara Sopan',
      intentionRejectDesc: 'Menolak tawaran latihan industri secara profesional dan berhemah',
      generatingReply: 'Menjana balasan tersuai...',
      generateNewReply: 'Jana Semula Balasan',
      editableReplyHint: 'Anda boleh menyunting teks ini secara terus sebelum menghantar:',
      copyButton: 'Salin Balasan',
      copiedButton: 'Disalin!',
      disclaimer: 'This does not mean the offer is safe. It shows the reasons so you can decide.',
    },
    footer: {
      tagline: 'Before you reply, semak dulu.',
      safetyReminder: 'Alat keselamatan digital untuk kegunaan mahasiswa universiti Malaysia.',
      backToChecker: 'Kembali ke Semak',
      statement: 'Dibina untuk membantu mahasiswa bertenang, menyemak, dan membuat keputusan dengan bijak.',
    },
  },
};
