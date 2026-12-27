import type { LanguageCode } from '../utils/gitaLogic';

export interface WordMeaning {
  word: string;
  meaning: string;
}

export interface SlokaContent {
  chapter: number;
  verse: number;
  speaker: string;
  sanskrit: string;
  transliteration: string;
  wordMeanings: WordMeaning[];
  translations: Partial<Record<LanguageCode, {
    meaning: string;
    reflection: string;
    speakerLabel?: string;
  }>>;
  source: 'curated' | 'generated';
}

/**
 * Curated, authentic Devanagari shlokas spanning all 18 chapters (plus beloved daily classics)
 * so the reader paints instantly on first load with zero waiting or broken states.
 * Additional verses (all 700 across all 18 chapters) and all 8 languages load via /api/gita/sloka.
 */
export const FEATURED_VERSES: Record<string, SlokaContent> = {
  '1_1': {
    chapter: 1,
    verse: 1,
    speaker: 'Dhritarashtra',
    sanskrit: 'धृतराष्ट्र उवाच ।\nधर्मक्षेत्रे कुरुक्षेत्रे समवेता युयुत्सवः ।\nमामकाः पाण्डवाश्चैव किमकुर्वत सञ्जय ॥१॥',
    transliteration: 'dhṛtarāṣṭra uvāca\ndharmakṣetre kurukṣetre samavetā yuyutsavaḥ\nmāmakāḥ pāṇḍavāś caiva kim akurvata sañjaya',
    wordMeanings: [
      { word: 'dharmakṣetre', meaning: 'in the field of righteousness' },
      { word: 'kurukṣetre', meaning: 'at Kurukshetra' },
      { word: 'samavetāḥ', meaning: 'assembled together' },
      { word: 'yuyutsavaḥ', meaning: 'eager to fight' },
      { word: 'kim akurvata', meaning: 'what did they do' },
    ],
    translations: {
      en: {
        meaning: 'Dhritarashtra asked: O Sanjaya, after gathering on the sacred field of Kurukshetra, eager for battle, what did my sons and the sons of Pandu do?',
        reflection: 'The Gita begins in the field of dharma—reminding us that our deepest conflicts often arise inside our own sense of duty and belonging.',
      },
      hi: {
        meaning: 'धृतराष्ट्र ने कहा: हे संजय! धर्मभूमि कुरुक्षेत्र में युद्ध की इच्छा से एकत्रित हुए मेरे और पाण्डु के पुत्रों ने क्या किया?',
        reflection: 'गीता का आरंभ धर्मक्षेत्र से होता है—यह हमें सिखाता है कि जीवन के सबसे बड़े निर्णय हमारे अंतर्मन की स्पष्टता की परीक्षा लेते हैं।',
      },
      te: {
        meaning: 'ధృతరాష్ట్రుడు పలికెను: ఓ సంజయా! ధర్మక్షేత్రమైన కురుక్షేత్రమునందు యుద్ధము చేయగోరి చేరిన నా కుమారులు మరియు పాండుపుత్రులు ఏమి చేసిరి?',
        reflection: 'గీత ధర్మక్షేత్రంలో ప్రారంభమవుతుంది—జీవితంలో ప్రతి సవాలు మన కర్తవ్యాన్ని, అంతర్గత స్పష్టతను పరీక్షిస్తుంది.',
      },
    },
    source: 'curated',
  },
  '1_28': {
    chapter: 1,
    verse: 28,
    speaker: 'Arjuna',
    sanskrit: 'अर्जुन उवाच ।\nदृष्ट्वेमं स्वजनं कृष्ण युयुत्सुं समुपस्थितम् ।\nसीदन्ति मम गात्राणि मुखं च परिशुष्यति ॥२८॥',
    transliteration: 'arjuna uvāca\ndṛṣṭvemaṁ svajanaṁ kṛṣṇa yuyutsuṁ samupasthitam\nsīdanti mama gātrāṇi mukhaṁ ca pariśuṣyati',
    wordMeanings: [
      { word: 'dṛṣṭvā', meaning: 'seeing' },
      { word: 'svajanam', meaning: 'my own kinsmen' },
      { word: 'sīdanti', meaning: 'grow weak / tremble' },
      { word: 'gātrāṇi', meaning: 'limbs' },
      { word: 'pariśuṣyati', meaning: 'becomes parched' },
    ],
    translations: {
      en: {
        meaning: 'Arjuna said: O Krishna, seeing my own kinsmen arrayed here ready for battle, my limbs give way and my mouth grows completely dry.',
        reflection: 'Honesty about vulnerability is the doorway to wisdom. Arjuna does not hide his confusion; he places it openly before Krishna.',
      },
      hi: {
        meaning: 'अर्जुन ने कहा: हे कृष्ण! युद्ध की इच्छा से यहाँ उपस्थित अपने ही स्वजनों को देखकर मेरे अंग शिथिल हो रहे हैं और मेरा मुख सूख रहा है।',
        reflection: 'अपनी व्याकुलता को ईमानदारी से स्वीकार करना ही सच्चे ज्ञान की पहली सीढ़ी है।',
      },
    },
    source: 'curated',
  },
  '2_14': {
    chapter: 2,
    verse: 14,
    speaker: 'Sri Krishna',
    sanskrit: 'मात्रास्पर्शास्तु कौन्तेय शीतोष्णसुखदुःखदाः ।\nआगमापायिनोऽनित्यास्तांस्तितिक्षस्व भारत ॥१४॥',
    transliteration: 'mātrāsparśās tu kaunteya śītoṣṇasukhaduḥkhadāḥ\nāgamāpāyino ’nityās tāṁs titikṣasva bhārata',
    wordMeanings: [
      { word: 'mātrāsparśāḥ', meaning: 'contacts of the senses' },
      { word: 'śītoṣṇa', meaning: 'cold and heat' },
      { word: 'āgamāpāyinaḥ', meaning: 'coming and going' },
      { word: 'anityāḥ', meaning: 'impermanent' },
      { word: 'titikṣasva', meaning: 'endure with steadiness' },
    ],
    translations: {
      en: {
        meaning: 'O son of Kunti, sensory experiences bring cold and heat, pleasure and pain. They come and pass away like seasons—endure them steadily with calm composure.',
        reflection: 'When a difficult hour arrives, remember it is weather passing across the sky, not the sky itself.',
      },
      hi: {
        meaning: 'हे कुन्तीपुत्र! सर्दी-गर्मी और सुख-दुःख देने वाले इंद्रिय-संयोग क्षणिक हैं। वे आते हैं और चले जाते हैं; इसलिए उन्हें धैर्यपूर्वक सहन करो।',
        reflection: 'कठिन समय आकाश में बहते बादलों की तरह है—वह आता है और विलीन हो जाता है।',
      },
    },
    source: 'curated',
  },
  '2_20': {
    chapter: 2,
    verse: 20,
    speaker: 'Sri Krishna',
    sanskrit: 'न जायते म्रियते वा कदाचि-\nन्नायं भूत्वा भविता वा न भूयः ।\nअजो नित्यः शाश्वतोऽयं पुराणो\nन हन्यते हन्यमाने शरीरे ॥२०॥',
    transliteration: 'na jāyate mriyate vā kadācin\nnāyaṁ bhūtvā bhavitā vā na bhūyaḥ\najo nityaḥ śāśvato ’yaṁ purāṇo\nna hanyate hanyamāne śarīre',
    wordMeanings: [
      { word: 'na jāyate', meaning: 'is never born' },
      { word: 'mriyate vā', meaning: 'nor dies' },
      { word: 'ajaḥ', meaning: 'unborn' },
      { word: 'nityaḥ', meaning: 'eternal' },
      { word: 'na hanyate', meaning: 'is not slain' },
    ],
    translations: {
      en: {
        meaning: 'The soul is never born, nor does it ever die; it has not come into being, nor does it cease to be. Unborn, eternal, constant, and ancient, it is not slain when the body is slain.',
        reflection: 'Ground your courage in what cannot be broken or lost by external change.',
      },
      hi: {
        meaning: 'यह आत्मा न कभी जन्म लेती है और न कभी मरती है। यह अजन्मा, नित्य, शाश्वत और पुरातन है; शरीर के नष्ट होने पर भी यह नष्ट नहीं होती।',
        reflection: 'अपने धैर्य और साहस को उस अविनाशी चेतना में स्थिर करो जिसे बाहरी परिवर्तन छू नहीं सकते।',
      },
    },
    source: 'curated',
  },
  '2_22': {
    chapter: 2,
    verse: 22,
    speaker: 'Sri Krishna',
    sanskrit: 'वासांसि जीर्णानि यथा विहाय\nनवानि गृह्णाति नरोऽपराणि ।\nतथा शरीराणि विहाय जीर्णा-\nन्यन्यानि संयाति नवानि देही ॥२२॥',
    transliteration: 'vāsāṁsi jīrṇāni yathā vihāya\nnavāni gṛhṇāti naro ’parāṇi\ntathā śarīrāṇi vihāya jīrṇā-\nnyanyāni saṁyāti navāni dehī',
    wordMeanings: [
      { word: 'vāsāṁsi jīrṇāni', meaning: 'worn-out garments' },
      { word: 'vihāya', meaning: 'casting aside' },
      { word: 'navāni', meaning: 'new ones' },
      { word: 'śarīrāṇi', meaning: 'bodies' },
      { word: 'dehī', meaning: 'the embodied soul' },
    ],
    translations: {
      en: {
        meaning: 'Just as a person casts off worn-out garments and puts on new ones, so too the embodied soul sheds worn-out bodies and enters new ones.',
        reflection: 'Change is not erasure—it is renewal of form while the inner witness remains luminous.',
      },
      hi: {
        meaning: 'जैसे मनुष्य पुराने वस्त्रों को त्यागकर नए वस्त्र धारण करता है, वैसे ही आत्मा पुराने शरीरों को छोड़कर नए शरीरों को प्राप्त होती है।',
        reflection: 'परिवर्तन अंत नहीं, बल्कि नवीनीकरण है। भीतर की चेतना सदा अखंड रहती है।',
      },
    },
    source: 'curated',
  },
  '2_47': {
    chapter: 2,
    verse: 47,
    speaker: 'Sri Krishna',
    sanskrit: 'कर्मण्येवाधिकारस्ते मा फलेषु कदाचन ।\nमा कर्मफलहेतुर्भूर्मा ते सङ्गोऽस्त्वकर्मणि ॥४७॥',
    transliteration: 'karmaṇy evādhikāras te mā phaleṣu kadācana\nmā karmaphalahetur bhūr mā te saṅgo ’stv akarmaṇi',
    wordMeanings: [
      { word: 'karmaṇi eva', meaning: 'in action alone' },
      { word: 'adhikāraḥ te', meaning: 'your right / responsibility' },
      { word: 'mā phaleṣu', meaning: 'never in the fruits' },
      { word: 'kadācana', meaning: 'at any time' },
      { word: 'akarmaṇi', meaning: 'in inaction' },
    ],
    translations: {
      en: {
        meaning: 'You have the right to perform your dedicated action, but never to be attached to its fruits. Let not the reward be your sole motive, nor allow yourself to fall into inaction.',
        reflection: 'Pour your fullest care into today’s effort, then release anxious grasping over tomorrow’s outcome. Peace lives inside wholehearted work.',
      },
      hi: {
        meaning: 'तुम्हारा अधिकार केवल कर्म करने में है, उसके फलों में कभी नहीं। इसलिए कर्मफल के हेतु मत बनो और न ही कर्म न करने में तुम्हारी आसक्ति हो।',
        reflection: 'अपने आज के कार्य में पूर्ण निष्ठा लगाओ और परिणाम की चिंता को शांत भाव से छोड़ दो। सच्चा संतोष निष्काम कर्म में ही है।',
      },
      te: {
        meaning: 'కర్మను ఆచరించుట యందే నీకు అధికారము కలదు, దాని ఫలముల యందు ఎన్నడూ లేదు. కర్మఫలమునకు కారణము కాకుము, అట్లా అని కర్మ చేయకుండుట యందు ఆసక్తి చూపకుము.',
        reflection: 'మీ కృషిని సంపూర్ణ మనస్సుతో చేయండి; ఫలితంపై ఆందోళనను విడిచిపెట్టండి. నిష్కామ కర్మలోనే నిజమైన ప్రశాంతత ఉంది.',
      },
      ta: {
        meaning: 'செயலைச் செய்வதிலேயே உனக்கு உரிமை உண்டு; அதன் பலன்களில் எப்போதும் இல்லை. பலனை நோக்கியே செயல்படாதே; செயலற்ற நிலைக்கும் அடிமையாகாதே.',
        reflection: 'இன்றைய உழைப்பில் முழு மனதைச் செலுத்தி, நாளைய பலன் குறித்த கவலையை விடுவிப்பதே அமைதிக்கான வழி.',
      },
    },
    source: 'curated',
  },
  '3_19': {
    chapter: 3,
    verse: 19,
    speaker: 'Sri Krishna',
    sanskrit: 'तस्मादसक्तः सततं कार्यं कर्म समाचर ।\nअसक्तो ह्याचरन्कर्म परमाप्नोति पूरुषः ॥१९॥',
    transliteration: 'tasmād asaktaḥ satataṁ kāryaṁ karma samācara\nasakto hy ācaran karma param āpnoti pūruṣaḥ',
    wordMeanings: [
      { word: 'tasmāt', meaning: 'therefore' },
      { word: 'asaktaḥ', meaning: 'without attachment' },
      { word: 'satatam', meaning: 'constantly' },
      { word: 'kāryam karma', meaning: 'rightful duty / work' },
      { word: 'param āpnoti', meaning: 'attains the Supreme' },
    ],
    translations: {
      en: {
        meaning: 'Therefore, always perform your rightful duty without attachment. By acting steadily with a free heart, one reaches the highest peace.',
        reflection: 'Dedication without clinging makes work lighter, clearer, and deeply fulfilling.',
      },
      hi: {
        meaning: 'इसलिए आसक्ति से रहित होकर निरंतर अपना कर्तव्य कर्म भली-भाँति करो, क्योंकि अनासक्त भाव से कर्म करता हुआ मनुष्य परम शांति को प्राप्त करता है।',
        reflection: 'बिना मोह के पूरी लगन से काम करने से मन हल्का और स्पष्ट रहता है।',
      },
    },
    source: 'curated',
  },
  '4_7': {
    chapter: 4,
    verse: 7,
    speaker: 'Sri Krishna',
    sanskrit: 'यदा यदा हि धर्मस्य ग्लानिर्भवति भारत ।\nअभ्युत्थानमधर्मस्य तदात्मानं सृजाम्यहम् ॥७॥',
    transliteration: 'yadā yadā hi dharmasya glānir bhavati bhārata\nabhyutthānam adharmasya tadātmānaṁ sṛjāmy aham',
    wordMeanings: [
      { word: 'yadā yadā', meaning: 'whenever' },
      { word: 'dharmasya glāniḥ', meaning: 'decline of righteousness' },
      { word: 'abhyutthānam', meaning: 'rise / predominance' },
      { word: 'adharmasya', meaning: 'of unrighteousness' },
      { word: 'sṛjāmi aham', meaning: 'I manifest Myself' },
    ],
    translations: {
      en: {
        meaning: 'Whenever righteousness declines and unrighteousness rises, O Arjuna, at that very time I manifest Myself.',
        reflection: 'Goodness is never abandoned. Every small stand for fairness, truth, and kindness becomes part of that renewing light.',
      },
      hi: {
        meaning: 'हे भरतवंशी अर्जुन! जब-जब धर्म की हानि होती है और अधर्म की वृद्धि होती है, तब-तब मैं स्वयं को प्रकट करता हूँ।',
        reflection: 'सत्य और करुणा कभी अकेले नहीं रहते—हर नेक प्रयास उसी दिव्य प्रकाश को पुनर्जीवित करता है।',
      },
      te: {
        meaning: 'ఓ అర్జునా! ఎప్పుడెప్పుడు ధర్మమునకు హాని కలిగి అధర్మము పెరుగుతుందో, అప్పుడప్పుడు నేను నన్ను నేనే సృజించుకుంటాను.',
        reflection: 'సత్యం, దయ ఎప్పుడూ ఒంటరివి కావు. మనం తీసుకునే ప్రతి ధర్మబద్ధమైన అడుగు ఆ దివ్య ప్రకాశానికి నిదర్శనం.',
      },
    },
    source: 'curated',
  },
  '5_18': {
    chapter: 5,
    verse: 18,
    speaker: 'Sri Krishna',
    sanskrit: 'विद्याविनयसम्पन्ने ब्राह्मणे गवि हस्तिनि ।\nशुनि चैव श्वपाके च पण्डिताः समदर्शिनः ॥१८॥',
    transliteration: 'vidyāvinayasampanne brāhmaṇe gavi hastini\nśuni caiva śvapāke ca paṇḍitāḥ samadarśinaḥ',
    wordMeanings: [
      { word: 'vidyā-vinaya', meaning: 'knowledge and humility' },
      { word: 'gavi', meaning: 'in a cow' },
      { word: 'hastini', meaning: 'in an elephant' },
      { word: 'paṇḍitāḥ', meaning: 'the truly wise' },
      { word: 'samadarśinaḥ', meaning: 'see with equal vision' },
    ],
    translations: {
      en: {
        meaning: 'The truly wise see with equal vision a humble scholar, a cow, an elephant, a dog, and an outcaste—perceiving the same luminous spirit in all.',
        reflection: 'Practice looking beneath surface differences today and greet every living being with quiet dignity.',
      },
      hi: {
        meaning: 'ज्ञानीजन विद्या और विनय से युक्त विद्वान, गाय, हाथी, कुत्ते और चाण्डाल—सबमें समान रूप से उस एक ही चेतना के दर्शन करते हैं।',
        reflection: 'आज हर प्राणी के बाहरी भेदों से ऊपर उठकर भीतर की समान गरिमा का सम्मान करें।',
      },
    },
    source: 'curated',
  },
  '6_5': {
    chapter: 6,
    verse: 5,
    speaker: 'Sri Krishna',
    sanskrit: 'उद्धरेदात्मनात्मानं नात्मानमवसादयेत् ।\nआत्मैव ह्यात्मनो बन्धुरात्मैव रिपुरात्मनः ॥५॥',
    transliteration: 'uddhared ātmanātmānaṁ nātmānam avasādayet\nātmaiva hy ātmano bandhur ātmaiva ripur ātmanaḥ',
    wordMeanings: [
      { word: 'uddharet', meaning: 'should uplift' },
      { word: 'ātmanā', meaning: 'by one’s own mind' },
      { word: 'na avasādayet', meaning: 'never degrade / discourage' },
      { word: 'bandhuḥ', meaning: 'true friend' },
      { word: 'ripuḥ', meaning: 'adversary' },
    ],
    translations: {
      en: {
        meaning: 'Lift yourself up by the power of your own mind; never let yourself sink into despair. The mind alone is one’s truest friend, and the mind alone can be one’s adversary.',
        reflection: 'Speak to yourself today with the steadiness and compassion of a wise friend.',
      },
      hi: {
        meaning: 'अपने मन के द्वारा अपना उद्धार करो, स्वयं को कभी हतोत्साहित मत होने दो। क्योंकि मन ही अपना सबसे सच्चा मित्र है और वही अपना शत्रु भी बन सकता है।',
        reflection: 'आज अपने भीतर के विचारों के प्रति एक सच्चे मित्र की तरह धैर्य और करुणा रखो।',
      },
    },
    source: 'curated',
  },
  '7_7': {
    chapter: 7,
    verse: 7,
    speaker: 'Sri Krishna',
    sanskrit: 'मत्तः परतरं नान्यत्किञ्चिदस्ति धनञ्जय ।\nमयि सर्वमिदं प्रोतं सूत्रे मणिगणा इव ॥७॥',
    transliteration: 'mattaḥ parataraṁ nānyat kiñcid asti dhanañjaya\nmayi sarvam idaṁ protaṁ sūtre maṇigaṇā iva',
    wordMeanings: [
      { word: 'mattaḥ parataram', meaning: 'higher than Me' },
      { word: 'na anyat', meaning: 'nothing else' },
      { word: 'sarvam idam', meaning: 'all of this' },
      { word: 'protam', meaning: 'woven / strung' },
      { word: 'sūtre maṇigaṇāḥ', meaning: 'pearls upon a thread' },
    ],
    translations: {
      en: {
        meaning: 'There is nothing higher than Me, O Arjuna. All this universe is strung upon Me like clusters of luminous pearls upon a single thread.',
        reflection: 'Beneath the variety of people, moments, and seasons runs one quiet unifying grace.',
      },
      hi: {
        meaning: 'हे धनंजय! मुझसे श्रेष्ठ और कुछ भी नहीं है। यह संपूर्ण जगत एक सूत्र में पिरोए हुए मणियों के समान मुझमें गुँथा हुआ है।',
        reflection: 'जीवन की समस्त विविधताओं के भीतर एक शांत और अविभाज्य सूत्र सदा जुड़ा रहता है।',
      },
    },
    source: 'curated',
  },
  '8_7': {
    chapter: 8,
    verse: 7,
    speaker: 'Sri Krishna',
    sanskrit: 'तस्मात्सर्वेषु कालेषु मामनुस्मर युध्य च ।\nमय्यर्पितमनोबुद्धिर्मामेवैष्यस्यसंशयः ॥७॥',
    transliteration: 'tasmāt sarveṣu kāleṣu mām anusmara yudhya ca\nmayy arpitamanobuddhir mām evaiṣyasy asaṁśayaḥ',
    wordMeanings: [
      { word: 'sarveṣu kāleṣu', meaning: 'at all times' },
      { word: 'mām anusmara', meaning: 'remember Me' },
      { word: 'yudhya ca', meaning: 'and fulfill your duty' },
      { word: 'arpita-manobuddhiḥ', meaning: 'with mind and intellect offered' },
      { word: 'asaṁśayaḥ', meaning: 'without doubt' },
    ],
    translations: {
      en: {
        meaning: 'Therefore, at all times remember Me and carry out your rightful duty. With mind and intellect surrendered to Me, you shall surely come to Me.',
        reflection: 'Spirituality is not stepping away from life; it is meeting every duty with a calm, remembering heart.',
      },
      hi: {
        meaning: 'इसलिए तुम सभी समय मेरा स्मरण करो और अपना कर्तव्य निभाओ। मुझमें मन और बुद्धि को अर्पित कर देने पर तुम निःसंदेह मुझे ही प्राप्त करोगे।',
        reflection: 'आध्यात्मिकता जीवन से भागना नहीं, बल्कि शांत स्मरण के साथ हर दायित्व का निर्वाह करना है।',
      },
    },
    source: 'curated',
  },
  '9_22': {
    chapter: 9,
    verse: 22,
    speaker: 'Sri Krishna',
    sanskrit: 'अनन्याश्चिन्तयन्तो मां ये जनाः पर्युपासते ।\nतेषां नित्याभियुक्तानां योगक्षेमं वहाम्यहम् ॥२२॥',
    transliteration: 'ananyāś cintayanto māṁ ye janāḥ paryupāsate\nteṣāṁ nityābhiyuktānāṁ yogakṣemaṁ vahāmy aham',
    wordMeanings: [
      { word: 'ananyāḥ', meaning: 'with undivided devotion' },
      { word: 'cintayantaḥ', meaning: 'meditating / thinking' },
      { word: 'paryupāsate', meaning: 'worship lovingly' },
      { word: 'yogakṣemam', meaning: 'what is needed and protection of what is held' },
      { word: 'vahāmi aham', meaning: 'I personally carry' },
    ],
    translations: {
      en: {
        meaning: 'To those who contemplate Me with undivided love and steadfast devotion, I personally carry what they lack and preserve what they already have.',
        reflection: 'When devotion anchors the heart, anxious striving softens into quiet trust.',
      },
      hi: {
        meaning: 'जो अनन्य भाव से मेरा चिंतन और उपासना करते हैं, उन नित्य मुझसे जुड़े हुए भक्तों का योगक्षेम (आवश्यकता और सुरक्षा) मैं स्वयं वहन करता हूँ।',
        reflection: 'सच्ची श्रद्धा और समर्पण से जीवन की बेचैनी शांत विश्वास में बदल जाती है।',
      },
    },
    source: 'curated',
  },
  '10_20': {
    chapter: 10,
    verse: 20,
    speaker: 'Sri Krishna',
    sanskrit: 'अहमात्मा गुडाकेश सर्वभूताशयस्थितः ।\nअहमादिश्च मध्यं च भूतानामन्त एव च ॥२०॥',
    transliteration: 'aham ātmā guḍākeśa sarvabhūtāśayasthitaḥ\naham ādiś ca madhyaṁ ca bhūtānām anta eva ca',
    wordMeanings: [
      { word: 'aham ātmā', meaning: 'I am the Self' },
      { word: 'sarva-bhūta-āśaya-sthitaḥ', meaning: 'seated in the heart of all beings' },
      { word: 'ādiḥ', meaning: 'beginning' },
      { word: 'madhyam', meaning: 'middle' },
      { word: 'antaḥ', meaning: 'end' },
    ],
    translations: {
      en: {
        meaning: 'I am the Self, O Arjuna, seated within the heart of every living being. I am the beginning, the middle, and also the end of all beings.',
        reflection: 'The sacred is never distant; it rests quietly inside your own breath and in every person you meet.',
      },
      hi: {
        meaning: 'हे गुडाकेश! मैं ही समस्त प्राणियों के हृदय में स्थित आत्मा हूँ। मैं ही सभी भूतों का आदि, मध्य और अंत भी हूँ।',
        reflection: 'दिव्यता कहीं दूर नहीं—वह हर श्वास और हर हृदय के भीतर शांत प्रकाश के रूप में विराजमान है।',
      },
    },
    source: 'curated',
  },
  '11_32': {
    chapter: 11,
    verse: 32,
    speaker: 'Sri Krishna',
    sanskrit: 'कालोऽस्मि लोकक्षयकृत्प्रवृद्धो\nलोकान्समाहर्तुमिह प्रवृत्तः ।\nऋतेऽपि त्वां न भविष्यन्ति सर्वे\nयेऽवस्थिताः प्रत्यनीकेषु योधाः ॥३२॥',
    transliteration: 'kālo ’smi lokakṣayakṛt pravṛddho\nlokān samāhartum iha pravṛttaḥ\nṛte ’pi tvāṁ na bhaviṣyanti sarve\nye ’vasthitāḥ pratyanīkeṣu yodhāḥ',
    wordMeanings: [
      { word: 'kālaḥ asmi', meaning: 'I am Time' },
      { word: 'pravṛddhaḥ', meaning: 'mighty / all-encompassing' },
      { word: 'lokān samāhartum', meaning: 'to withdraw the worlds' },
      { word: 'ṛte api tvām', meaning: 'even without you' },
      { word: 'na bhaviṣyanti', meaning: 'will not remain' },
    ],
    translations: {
      en: {
        meaning: 'I am mighty Time, the great transformer of worlds, moving relentlessly forward. Humility arises when we see how vast the unfolding cosmos truly is.',
        reflection: 'Release the illusion that you carry the entire universe alone. Act faithfully as an instrument of justice and grace.',
      },
      hi: {
        meaning: 'मैं समस्त लोकों को परिवर्तित करने वाला महाकाल हूँ। सृष्टि का विराट प्रवाह मेरे ही विधान से आगे बढ़ रहा है।',
        reflection: 'यह अहंकार छोड़ दें कि सब कुछ केवल हमारे बल पर चलता है। विनम्रता से धर्म के निमित्त बनें।',
      },
    },
    source: 'curated',
  },
  '12_13': {
    chapter: 12,
    verse: 13,
    speaker: 'Sri Krishna',
    sanskrit: 'अद्वेष्टा सर्वभूतानां मैत्रः करुण एव च ।\nनिर्ममो निरहङ्कारः समदुःखसुखः क्षमी ॥१३॥',
    transliteration: 'adveṣṭā sarvabhūtānāṁ maitraḥ karuṇa eva ca\nnirmamo nirahaṅkāraḥ samaduḥkhasukhaḥ kṣamī',
    wordMeanings: [
      { word: 'adveṣṭā', meaning: 'free from ill-will' },
      { word: 'maitraḥ', meaning: 'friendly to all' },
      { word: 'karuṇaḥ', meaning: 'compassionate' },
      { word: 'nirahaṅkāraḥ', meaning: 'free from ego' },
      { word: 'kṣamī', meaning: 'forgiving and patient' },
    ],
    translations: {
      en: {
        meaning: 'One who bears no malice toward any creature, who is friendly and compassionate, free from possessiveness and ego, balanced in joy and sorrow, and ever forgiving—such a devotee is dear to Me.',
        reflection: 'Kindness, humility, and forgiveness are the quietest yet highest expressions of spiritual depth.',
      },
      hi: {
        meaning: 'जो किसी प्राणी से द्वेष नहीं रखता, सबका मित्र और करुणावान है, जो अहंकार और ममता से रहित, सुख-दुःख में सम और क्षमाशील है—वह भक्त मुझे अत्यंत प्रिय है।',
        reflection: 'दया, विनम्रता और क्षमा ही आध्यात्मिक जीवन के सबसे उज्ज्वल आभूषण हैं।',
      },
    },
    source: 'curated',
  },
  '13_27': {
    chapter: 13,
    verse: 27,
    speaker: 'Sri Krishna',
    sanskrit: 'समं सर्वेषु भूतेषु तिष्ठन्तं परमेश्वरम् ।\nविनश्यत्स्वविनश्यन्तं यः पश्यति स पश्यति ॥२७॥',
    transliteration: 'samaṁ sarveṣu bhūteṣu tiṣṭhantaṁ parameśvaram\nvinaśyatsv avinaśyantaṁ yaḥ paśyati sa paśyati',
    wordMeanings: [
      { word: 'samam', meaning: 'equally' },
      { word: 'sarveṣu bhūteṣu', meaning: 'in all beings' },
      { word: 'parameśvaram', meaning: 'the Supreme Lord' },
      { word: 'avinaśyantam', meaning: 'imperishable within the perishable' },
      { word: 'sa paśyati', meaning: 'truly sees' },
    ],
    translations: {
      en: {
        meaning: 'One who sees the Supreme Lord dwelling equally in all beings, imperishable within the perishable, truly sees.',
        reflection: 'Clear sight recognizes lasting worth beneath fleeting circumstances.',
      },
      hi: {
        meaning: 'जो सभी नाशवान प्राणियों में समान रूप से स्थित अविनाशी परमेश्वर को देखता है, वास्तव में वही सच्चा द्रष्टा है।',
        reflection: 'सच्ची दृष्टि बाहरी क्षणभंगुर रूपों के भीतर स्थायी चेतना को पहचान लेती है।',
      },
    },
    source: 'curated',
  },
  '14_26': {
    chapter: 14,
    verse: 26,
    speaker: 'Sri Krishna',
    sanskrit: 'मां च योऽव्यभिचारेण भक्तियोगेन सेवते ।\nस गुणान्समतीत्यैतान्ब्रह्मभूयाय कल्पते ॥२६॥',
    transliteration: 'māṁ ca yo ’vyabhicāreṇa bhaktiyogena sevate\nsa guṇān samatītyaitān brahmabhūyāya kalpate',
    wordMeanings: [
      { word: 'avyabhicāreṇa', meaning: 'unwavering / steadfast' },
      { word: 'bhaktiyogena', meaning: 'through the yoga of devotion' },
      { word: 'guṇān samatītya', meaning: 'transcending the three gunas' },
      { word: 'brahmabhūyāya', meaning: 'for realizing the Infinite' },
    ],
    translations: {
      en: {
        meaning: 'One who serves Me with unwavering devotion rises beyond the restless tides of nature and awakens to serene harmony with the Infinite.',
        reflection: 'Steadfast love quiets inner restlessness far more swiftly than sheer willpower.',
      },
      hi: {
        meaning: 'जो अनन्य और अचल भक्तियोग द्वारा मेरी सेवा करता है, वह तीनों गुणों से ऊपर उठकर परम शांत अवस्था के योग्य हो जाता है।',
        reflection: 'निश्छल प्रेम और श्रद्धा मन की चंचलता को सहज ही शांत कर देते हैं।',
      },
    },
    source: 'curated',
  },
  '15_15': {
    chapter: 15,
    verse: 15,
    speaker: 'Sri Krishna',
    sanskrit: 'सर्वस्य चाहं हृदि सन्निविष्टो\nमत्तः स्मृतिर्ज्ञानमपोहनं च ।\nवेदैश्च सर्वैरहमेव वेद्यो\nवेदान्तकृद्वेदविदेव चाहम् ॥१५॥',
    transliteration: 'sarvasya cāhaṁ hṛdi sanniviṣṭo\nmattaḥ smṛtir jñānam apohanaṁ ca\nvedaiś ca sarvair aham eva vedyo\nvedāntakṛd vedavid eva cāham',
    wordMeanings: [
      { word: 'hṛdi sanniviṣṭaḥ', meaning: 'seated within the heart' },
      { word: 'smṛtiḥ', meaning: 'memory' },
      { word: 'jñānam', meaning: 'knowledge' },
      { word: 'apohanam', meaning: 'clarity / discernment' },
      { word: 'vedāntakṛt', meaning: 'author of wisdom' },
    ],
    translations: {
      en: {
        meaning: 'I am seated in the hearts of all beings. From Me arise memory, knowledge, and the power to let go of confusion. By all sacred teachings, I alone am to be known.',
        reflection: 'Trust the quiet voice of clarity inside your own heart—wisdom dwells closer than you think.',
      },
      hi: {
        meaning: 'मैं ही सबके हृदय में स्थित हूँ; मुझसे ही स्मृति, ज्ञान और भ्रम का निवारण होता है। समस्त वेदों द्वारा जानने योग्य एकमात्र सत्य मैं ही हूँ।',
        reflection: 'अपने अंतर्मन की शांत स्पष्टता पर विश्वास रखो—ज्ञान तुम्हारे भीतर ही निवास करता है।',
      },
    },
    source: 'curated',
  },
  '16_1': {
    chapter: 16,
    verse: 1,
    speaker: 'Sri Krishna',
    sanskrit: 'श्रीभगवानुवाच ।\nअभयं सत्त्वसंशुद्धिर्ज्ञानयोगव्यवस्थितिः ।\nदानं दमश्च यज्ञश्च स्वाध्यायस्तप आर्जवम् ॥१॥',
    transliteration: 'śrībhagavān uvāca\nabhayaṁ sattvasaṁśuddhir jñānayogavyavasthitiḥ\ndānaṁ damaś ca yajñaś ca svādhyāyas tapa ārjavam',
    wordMeanings: [
      { word: 'abhayam', meaning: 'fearlessness' },
      { word: 'sattva-saṁśuddhiḥ', meaning: 'purity of heart' },
      { word: 'dānam', meaning: 'generosity' },
      { word: 'damaḥ', meaning: 'self-restraint' },
      { word: 'ārjavam', meaning: 'straightforwardness' },
    ],
    translations: {
      en: {
        meaning: 'The Blessed Lord said: Fearlessness, purity of heart, steadfastness in wisdom, generosity, self-control, sacred offering, study, austerity, and uprightness are the divine qualities.',
        reflection: 'Fearlessness leads the list of virtues—when the heart is clean and honest, courage blooms naturally.',
      },
      hi: {
        meaning: 'श्रीभगवान ने कहा: निर्भयता, अंतःकरण की शुद्धता, ज्ञानयोग में स्थिरता, दान, संयम, यज्ञ, स्वाध्याय, तप और सरलता—ये सभी दैवी गुण हैं।',
        reflection: 'सभी सद्गुणों में निर्भयता प्रथम है; जहाँ मन शुद्ध और सरल हो, वहाँ साहस स्वतः प्रकट होता है।',
      },
    },
    source: 'curated',
  },
  '17_3': {
    chapter: 17,
    verse: 3,
    speaker: 'Sri Krishna',
    sanskrit: 'सत्त्वानुरूपा सर्वस्य श्रद्धा भवति भारत ।\nश्रद्धामयोऽयं पुरुषो यो यच्छ्रद्धः स एव सः ॥३॥',
    transliteration: 'sattvānurūpā sarvasya śraddhā bhavati bhārata\nśraddhāmayo ’yaṁ puruṣo yo yacchraddhaḥ sa eva saḥ',
    wordMeanings: [
      { word: 'sattva-anurūpā', meaning: 'according to one’s inner nature' },
      { word: 'śraddhā', meaning: 'deep faith / conviction' },
      { word: 'śraddhāmayaḥ', meaning: 'shaped by faith' },
      { word: 'sa eva saḥ', meaning: 'that indeed one becomes' },
    ],
    translations: {
      en: {
        meaning: 'The faith of each person reflects their deepest inner nature, O Arjuna. A person is made of their faith—whatever you truly cherish and trust, that is what you become.',
        reflection: 'Guard what you admire and repeat each day; quietly and surely, it shapes your character.',
      },
      hi: {
        meaning: 'हे भारत! प्रत्येक मनुष्य की श्रद्धा उसके अंतःकरण के अनुरूप होती है। मनुष्य श्रद्धा से निर्मित है—जिसमें उसकी जैसी श्रद्धा होती है, वही उसका स्वरूप बन जाता है।',
        reflection: 'तुम प्रतिदिन जिस विचार और आदर्श को सँजोते हो, वही धीरे-धीरे तुम्हारा व्यक्तित्व गढ़ता है।',
      },
    },
    source: 'curated',
  },
  '18_66': {
    chapter: 18,
    verse: 66,
    speaker: 'Sri Krishna',
    sanskrit: 'सर्वधर्मान्परित्यज्य मामेकं शरणं व्रज ।\nअहं त्वा सर्वपापेभ्यो मोक्षयिष्यामि मा शुचः ॥६६॥',
    transliteration: 'sarvadharmān parityajya mām ekaṁ śaraṇaṁ vraja\nahaṁ tvā sarvapāpebhyo mokṣayiṣyāmi mā śucaḥ',
    wordMeanings: [
      { word: 'sarva-dharmān', meaning: 'all lesser duties / anxieties' },
      { word: 'parityajya', meaning: 'relinquishing' },
      { word: 'mām ekam', meaning: 'in Me alone' },
      { word: 'śaraṇam vraja', meaning: 'take refuge' },
      { word: 'mā śucaḥ', meaning: 'do not grieve / fear' },
    ],
    translations: {
      en: {
        meaning: 'Let go of every anxious burden and take refuge in Me alone. I shall free you from all sorrow and fear—do not grieve.',
        reflection: '“Mā śucaḥ”—do not grieve. When you have done your honest best, lay the weight gently down and walk forward in trust.',
      },
      hi: {
        meaning: 'समस्त चिंताओं और बंधनों को छोड़कर केवल मेरी शरण में आओ। मैं तुम्हें समस्त पापों और भय से मुक्त कर दूँगा—शोक मत करो।',
        reflection: 'अपना सर्वोत्तम प्रयास करके भारी बोझ को शांत समर्पण के साथ ईश्वर को सौंप दो और निर्भय होकर आगे बढ़ो।',
      },
      te: {
        meaning: 'సమస్త భయాలను, ఆందోళనలను విడిచిపెట్టి నన్నొక్కడినే శరణు పొందుము. నిన్ను అన్ని దోషముల నుండి విముక్తి చేస్తాను—దుఃఖపడకుము.',
        reflection: 'మీ కర్తవ్యాన్ని నిజాయితీగా నిర్వహించి, ఆందోళన భారాన్ని విశ్వాసంతో అర్పించండి. భయపడవద్దు.',
      },
    },
    source: 'curated',
  },
  '18_78': {
    chapter: 18,
    verse: 78,
    speaker: 'Sanjaya',
    sanskrit: 'यत्र योगेश्वरः कृष्णो यत्र पार्थो धनुर्धरः ।\nतत्र श्रीर्विजयो भूतिर्ध्रुवा नीतिर्मतिर्मम ॥७८॥',
    transliteration: 'yatra yogeśvaraḥ kṛṣṇo yatra pārtho dhanurdharaḥ\ntatra śrīr vijayo bhūtir dhruvā nītir matir mama',
    wordMeanings: [
      { word: 'yogeśvaraḥ kṛṣṇaḥ', meaning: 'Krishna, Lord of Yoga' },
      { word: 'pārthaḥ dhanurdharaḥ', meaning: 'Arjuna, the bow-bearer' },
      { word: 'śrīḥ', meaning: 'grace / prosperity' },
      { word: 'vijayaḥ', meaning: 'victory' },
      { word: 'dhruvā nītiḥ', meaning: 'unwavering righteousness' },
    ],
    translations: {
      en: {
        meaning: 'Wherever there is Krishna, the Lord of Yoga, and wherever there is Arjuna, the bow-bearer ready to act—there prosperity, victory, grace, and enduring righteousness surely reside.',
        reflection: 'When quiet wisdom (Krishna) unites with courageous action (Arjuna), grace accompanies every step.',
      },
      hi: {
        meaning: 'जहाँ योगेश्वर श्रीकृष्ण हैं और जहाँ धनुर्धर अर्जुन हैं, वहीं ऐश्वर्य, विजय, विभूति और अचल नीति निश्चित रूप से रहती है।',
        reflection: 'जब शांत विवेक (कृष्ण) और साहसी कर्म (अर्जुन) एक साथ मिलते हैं, तब जीवन में विजय और शुभता निश्चित होती है।',
      },
    },
    source: 'curated',
  },
};
