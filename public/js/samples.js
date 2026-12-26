// Made-up orders from made-up companies, so anyone can try Red Pen without a bill to hand.
export const SAMPLES = {
  // A family trip, and the same flights on another booking site.
  flight: {
    rival: 'flight2',
    bill: {
      shop: 'Kite & Cloud Travel', date: '24 Dec 2026', country: 'IN', currency: 'INR', online: true, kind: 'travel',
      items: [
        { name: 'Delhi to Goa, per person', qty: 4, rate: 6850, mrp: null, amount: 27400 },
        { name: 'Extra bag, 5 kg', qty: 2, rate: 2500, mrp: null, amount: 7500 },
        { name: 'Seats together', qty: 4, rate: 450, mrp: null, amount: 1800 },
        { name: 'Seats together', qty: 4, rate: 450, mrp: null, amount: 1800 },
        { name: 'Vegan meals', qty: 4, rate: 400, mrp: null, amount: 1600 },
      ],
      charges: [
        { name: 'Convenience fee', percent: null, amount: 1400 },
        { name: 'Travel insurance', percent: null, amount: 1196 },
        { name: 'GST', percent: 5, amount: 2134.8 },
      ],
      subtotal: 40100, total: 44830.8,
    },
    verdict: {
      en: 'Two bags, for the price of three. Four seats, twice. How many of you are sitting? And insurance you never asked for.',
      hi: 'दो बैग और तीन के पैसे! चार सीटें, वो भी दो बार। बैठने वाले कितने हैं? और insurance, जो किसी ने माँगा ही नहीं।',
    },
    say: {
      en: 'Hi, please check my booking. Two extra bags at ₹2,500 come to ₹5,000, but I was charged ₹7,500. The ₹1,800 for seats is on there twice. I didn’t choose the ₹1,196 travel insurance, and the ₹1,400 convenience fee only showed up at the end. Please refund these, with the GST on them.',
      hi: 'नमस्ते, कृपया मेरी बुकिंग देखें। ₹2,500 के दो एक्स्ट्रा बैग ₹5,000 के होते हैं, पर मुझसे ₹7,500 लिए गए। सीटों के ₹1,800 दो बार लगे हैं। ₹1,196 का travel insurance मैंने नहीं चुना था, और ₹1,400 की convenience fee आखिर में दिखी। कृपया ये पैसे, इन पर लगे GST के साथ, वापस कर दें।',
      es: 'Hola, ¿pueden revisar mi reserva? Dos maletas extra a ₹2,500 son ₹5,000, pero me cobraron ₹7,500. Los ₹1,800 de los asientos aparecen dos veces. No elegí el seguro de viaje de ₹1,196, y la tarifa de ₹1,400 solo apareció al final. Devuélvanme todo eso, por favor, junto con el GST correspondiente.',
      fr: 'Bonjour, pouvez-vous vérifier ma réservation ? Deux bagages en plus à ₹2,500 font ₹5,000, mais on m’a facturé ₹7,500. Les ₹1,800 de sièges apparaissent deux fois. Je n’ai pas choisi l’assurance voyage à ₹1,196, et les ₹1,400 de frais ne sont apparus qu’à la fin. Merci de me rembourser tout cela, avec la GST correspondante.',
    },
  },
  flight2: {
    bill: {
      shop: 'Hop Skip Fly', date: '24 Dec 2026', country: 'IN', currency: 'INR', online: true, kind: 'travel',
      items: [
        { name: 'Delhi to Goa, per person', qty: 4, rate: 6450, mrp: null, amount: 25800 },
        { name: 'Extra bag, 5 kg', qty: 2, rate: 2500, mrp: null, amount: 5000 },
        { name: 'Seats together', qty: 4, rate: 450, mrp: null, amount: 1800 },
        { name: 'Vegan meals', qty: 4, rate: 400, mrp: null, amount: 1600 },
      ],
      charges: [{ name: 'GST', percent: 5, amount: 1710 }],
      subtotal: 34200, total: 35910,
    },
    verdict: { en: 'Same flight, same seats, no surprises at the end. I like this one.', hi: 'वही फ़्लाइट, वही सीटें, आखिर में कोई सरप्राइज़ नहीं। यह वाला मुझे पसंद है।' },
    say: { en: 'Hi, thank you, everything on this booking looks right.', hi: 'नमस्ते, धन्यवाद, इस बुकिंग में सब ठीक है।' },
  },
  // The same food on a second app, to show the comparison.
  mumbai2: {
    bill: {
      shop: 'Dabba Dash', date: '24 Dec 2026', country: 'IN', currency: 'INR', online: true, kind: 'food',
      items: [
        { name: 'Vegetable biryani', qty: 2, rate: 275, mrp: null, amount: 550 },
        { name: 'Tofu tikka roll', qty: 1, rate: 185, mrp: null, amount: 185 },
        { name: 'Mango sorbet', qty: 2, rate: 75, mrp: null, amount: 150 },
      ],
      charges: [
        { name: 'Delivery', percent: null, amount: 25 },
        { name: 'Packaging', percent: null, amount: 20 },
        { name: 'GST', percent: 5, amount: 44.25 },
        { name: 'Coupon FIRST80', percent: null, amount: -80 },
      ],
      subtotal: 885, total: 894.25,
    },
  },
  mumbai: {
    rival: 'mumbai2',
    bill: {
      shop: 'Tiffin Rocket', date: '24 Dec 2026', country: 'IN', currency: 'INR', online: true, kind: 'food',
      items: [
        { name: 'Vegetable biryani', qty: 2, rate: 289, mrp: null, amount: 578 },
        { name: 'Tofu tikka roll', qty: 1, rate: 189, mrp: null, amount: 189 },
        { name: 'Mango sorbet', qty: 2, rate: 79, mrp: null, amount: 178 },
      ],
      charges: [
        { name: 'Delivery', percent: null, amount: 35 },
        { name: 'Packaging', percent: null, amount: 30 },
        { name: 'Platform fee', percent: null, amount: 14.9 },
        { name: 'Saver membership', percent: null, amount: 99 },
        { name: 'GST', percent: 5, amount: 47.25 },
        { name: 'Coupon FEAST', percent: null, amount: -100 },
      ],
      subtotal: 945, total: 1071.15,
    },
    verdict: {
      en: 'A membership? With your biryani? I don’t remember anyone ordering that. And two mango sorbets do not cost ₹178, however good they are.',
      hi: 'बिरयानी के साथ membership? ये किसने मँगाई? और दो मैंगो सॉर्बे ₹178 के? आम के हैं, सोने के नहीं!',
    },
    say: {
      en: 'Hi, please check my order. Two mango sorbets at ₹79 come to ₹158, but I was charged ₹178. There’s also a ₹99 Saver membership I don’t remember choosing. Was the ₹14.90 platform fee in the price I first saw? Please refund what’s wrong.',
      hi: 'नमस्ते, कृपया मेरा ऑर्डर देखें। ₹79 के दो मैंगो सॉर्बे ₹158 के होते हैं, पर मुझसे ₹178 लिए गए। ₹99 की Saver membership भी जुड़ी है, जो मुझे चुनना याद नहीं। क्या ₹14.90 की प्लेटफ़ॉर्म फ़ीस शुरू में दिखाए गए दाम में थी? जो गलत है, कृपया वापस कर दें।',
      es: 'Hola, ¿pueden revisar mi pedido? Dos sorbetes de mango a ₹79 son ₹158, pero me cobraron ₹178. También hay una membresía Saver de ₹99 que no recuerdo haber elegido. ¿La tarifa de plataforma de ₹14.90 estaba en el precio inicial? Por favor, devuélvanme lo que esté mal.',
      fr: 'Bonjour, pouvez-vous vérifier ma commande ? Deux sorbets à la mangue à ₹79 font ₹158, mais on m’a facturé ₹178. Il y a aussi un abonnement Saver à ₹99 que je ne me souviens pas d’avoir choisi. Les ₹14.90 de frais de plateforme étaient-ils dans le prix affiché au départ ? Merci de rembourser les erreurs.',
    },
  },
  berlin: {
    bill: {
      shop: 'Weltküche Express', date: '23 Dec 2026', country: 'DE', currency: 'EUR', online: true, kind: 'food',
      items: [
        { name: 'Falafel mezze platter', qty: 2, rate: 11.5, mrp: null, amount: 23 },
        { name: 'Tofu pad thai', qty: 1, rate: 12.9, mrp: null, amount: 12.9 },
        { name: 'Vegetable gyoza', qty: 2, rate: 6.8, mrp: null, amount: 13.6 },
        { name: 'Mushroom ramen', qty: 1, rate: 13.5, mrp: null, amount: 13.5 },
        { name: 'Mango sticky rice', qty: 1, rate: 5.9, mrp: null, amount: 5.9 },
        { name: 'Mango sticky rice', qty: 1, rate: 5.9, mrp: null, amount: 5.9 },
      ],
      charges: [
        { name: 'Delivery', percent: null, amount: 2.9 },
        { name: 'Service fee', percent: null, amount: 1.49 },
        { name: 'Order insurance', percent: null, amount: 1.99 },
      ],
      subtotal: 74.8, total: 81.18,
    },
    verdict: {
      en: 'Insurance? For noodles? What did they think the ramen was going to do? And the mango sticky rice is here twice. I understand, but still.',
      hi: 'नूडल्स का insurance? रामेन क्या करने वाला था? और मैंगो स्टिकी राइस दो बार लिखा है। पसंद है, समझता हूँ, पर फिर भी।',
    },
    say: {
      en: 'Hi, please check my order. The mango sticky rice is listed twice, €5.90 each time, so please check if that’s a mistake. There’s also €1.99 order insurance I don’t remember choosing. Please refund what’s wrong.',
      hi: 'नमस्ते, कृपया मेरा ऑर्डर देखें। मैंगो स्टिकी राइस दो बार लिखा है, हर बार €5.90, कृपया देखें कि यह गलती तो नहीं। €1.99 का order insurance भी जुड़ा है, जो मुझे चुनना याद नहीं। जो गलत है, कृपया वापस कर दें।',
      es: 'Hola, ¿pueden revisar mi pedido? El arroz glutinoso con mango aparece dos veces, a €5.90 cada vez. ¿Es un error? También hay un seguro del pedido de €1.99 que no recuerdo haber elegido. Por favor, devuélvanme lo que esté mal.',
      fr: 'Bonjour, pouvez-vous vérifier ma commande ? Le riz gluant à la mangue apparaît deux fois, à €5.90 chaque fois. Est-ce une erreur ? Il y a aussi une assurance commande à €1.99 que je ne me souviens pas d’avoir choisie. Merci de rembourser les erreurs.',
    },
  },
  london: {
    bill: {
      shop: 'Stagehand Tickets', date: '20 Dec 2026', country: 'GB', currency: 'GBP', online: true, kind: 'tickets',
      items: [{ name: 'The Paper Lanterns, standing', qty: 2, rate: 42.5, mrp: null, amount: 85 }],
      charges: [
        { name: 'Booking fee', percent: null, amount: 9.9 },
        { name: 'Order processing', percent: null, amount: 2.95 },
        { name: 'Refund protection', percent: null, amount: 7.98 },
      ],
      subtotal: 85, total: 108.83,
    },
    verdict: {
      en: 'I added this up three times. It’s £105.83, not £108.83. And who asked for refund protection? Not me. I’m a pen.',
      hi: 'मैंने तीन बार जोड़ा। £105.83 होता है, £108.83 नहीं। और ये refund protection किसने माँगा? मैंने तो नहीं, मैं तो पेन हूँ।',
    },
    say: {
      en: 'Hi, please check my booking. Everything on it adds up to £105.83, but I paid £108.83. I don’t remember choosing the £7.98 refund protection. Were the £9.90 booking fee and £2.95 processing fee in the price I first saw? Please refund what’s wrong.',
      hi: 'नमस्ते, कृपया मेरी बुकिंग देखें। सब जोड़कर £105.83 होता है, पर मैंने £108.83 दिए। £7.98 का refund protection चुनना मुझे याद नहीं। क्या £9.90 की booking fee और £2.95 की processing fee शुरू में दिखाए गए दाम में थीं? जो गलत है, कृपया वापस कर दें।',
      es: 'Hola, ¿pueden revisar mi reserva? Todo suma £105.83, pero pagué £108.83. No recuerdo haber elegido la protección de reembolso de £7.98. ¿Los £9.90 de reserva y los £2.95 de gestión estaban en el precio inicial? Por favor, devuélvanme lo que esté mal.',
      fr: 'Bonjour, pouvez-vous vérifier ma réservation ? Le tout fait £105.83, mais j’ai payé £108.83. Je ne me souviens pas d’avoir choisi la garantie remboursement à £7.98. Les £9.90 de réservation et les £2.95 de traitement étaient-ils dans le prix affiché au départ ? Merci de rembourser les erreurs.',
    },
  },
  newyork: {
    bill: {
      shop: 'Harbor Nook Hotel', date: '22 Dec 2026', country: 'US', currency: 'USD', online: true, kind: 'lodging',
      items: [
        { name: 'Queen room, per night', qty: 3, rate: 189, mrp: null, amount: 567 },
        { name: 'Vegan breakfast', qty: 2, rate: 18, mrp: null, amount: 54 },
      ],
      charges: [
        { name: 'Destination fee', percent: null, amount: 105 },
        { name: 'Taxes', percent: 14.75, amount: 107.09 },
      ],
      subtotal: 621, total: 833.09,
    },
    verdict: {
      en: 'A destination fee. You’re already at the destination! And three breakfasts, for two breakfasts. Somebody was hungry.',
      hi: 'Destination fee? आप तो पहुँच चुके हैं! और दो नाश्ते के तीन के पैसे? किसी को बहुत भूख लगी थी।',
    },
    say: {
      en: 'Hi, please check my booking. Two breakfasts at $18 come to $36, but I was charged $54. Was the $105 destination fee in the total price I was first shown? If not, please refund it, along with the tax on both.',
      hi: 'नमस्ते, कृपया मेरी बुकिंग देखें। $18 के दो नाश्ते $36 के होते हैं, पर मुझसे $54 लिए गए। क्या $105 की destination fee शुरू में दिखाए गए कुल दाम में थी? अगर नहीं, तो इसे और दोनों पर लगा टैक्स कृपया वापस कर दें।',
      es: 'Hola, ¿pueden revisar mi reserva? Dos desayunos a $18 son $36, pero me cobraron $54. ¿La tarifa de destino de $105 estaba en el precio total que vi al principio? Si no, devuélvanmela, por favor, junto con los impuestos de ambos.',
      fr: 'Bonjour, pouvez-vous vérifier ma réservation ? Deux petits-déjeuners à $18 font $36, mais on m’a facturé $54. Les $105 de frais de destination étaient-ils dans le prix total affiché au départ ? Sinon, merci de les rembourser, avec les taxes sur les deux.',
    },
  },
  cab: {
    bill: {
      shop: 'Marigold Cabs', date: '21 Dec 2026', country: 'IN', currency: 'INR', online: true, kind: 'travel',
      items: [{ name: 'Airport ride, 38 km', qty: 1, rate: 842, mrp: null, amount: 842 }],
      charges: [
        { name: 'Airport toll', percent: null, amount: 115 },
        { name: 'Convenience fee', percent: null, amount: 20 },
        { name: 'Advance tip', percent: null, amount: 50 },
        { name: 'GST', percent: 5, amount: 42.1 },
      ],
      subtotal: 842, total: 1069.1,
    },
    verdict: {
      en: 'A tip, before the driver has even turned the key? I clap after the show, not at the ticket window. And a convenience fee. Convenient for whom?',
      hi: 'गाड़ी चली भी नहीं और tip पहले? मैं तो खेल देखकर ताली बजाती हूँ, टिकट खिड़की पर नहीं। और convenience fee? सुविधा किसकी हुई, ज़रा बताइए!',
    },
    say: {
      en: 'Hi, please check my airport ride. A ₹50 tip was added before the trip. Please refund it, I’d rather decide after the ride. Was the ₹20 convenience fee in the fare I first saw? If not, please refund that too.',
      hi: 'नमस्ते, कृपया मेरी एयरपोर्ट वाली राइड देखें। सफ़र से पहले ही ₹50 की tip जोड़ दी गई। कृपया उसे वापस करें, tip सफ़र के बाद ही देना ठीक है। क्या ₹20 की convenience fee शुरू में दिखाए गए किराए में थी? अगर नहीं, तो वह भी वापस कर दें।',
    },
  },
  hospital: {
    bill: {
      shop: 'Neem Tree Hospital', date: '19 Dec 2026', country: 'IN', currency: 'INR', online: false, kind: 'medical',
      items: [
        { name: 'Room, per day', qty: 2, rate: 3500, mrp: null, amount: 7000 },
        { name: 'Doctor’s visit', qty: 2, rate: 800, mrp: null, amount: 1600 },
        { name: 'Complete blood count', qty: 1, rate: 450, mrp: null, amount: 450 },
        { name: 'Complete blood count', qty: 1, rate: 450, mrp: null, amount: 450 },
        { name: 'Nebuliser mask', qty: 1, rate: 240, mrp: 185, amount: 240 },
        { name: 'Medicines', qty: null, rate: null, mrp: null, amount: 1260 },
      ],
      charges: [{ name: 'Miscellaneous', percent: null, amount: 950 }],
      subtotal: 11000, total: 11950,
    },
    verdict: {
      en: 'Get well first. Then ask them this. The same blood test is here twice. Was it done twice? And what is ₹950 of miscellaneous? I have never met a miscellaneous I trusted.',
      hi: 'पहले आप ठीक हो जाइए। फिर इनसे पूछिए, खून की वही जाँच दो बार लिखी है, क्या दो बार हुई थी? और ये ₹950 का miscellaneous क्या है? मुझे इस शब्द पर कभी भरोसा नहीं हुआ।',
    },
    say: {
      en: 'Hello, could you check my bill, please? The complete blood count is listed twice, ₹450 each time. Was it done twice? The nebuliser mask has ₹185 printed on the pack, but I was charged ₹240. And please give me the details of the ₹950 miscellaneous charge.',
      hi: 'नमस्ते, कृपया मेरा बिल देखें। Complete blood count दो बार लिखा है, हर बार ₹450। क्या यह जाँच दो बार हुई थी? Nebuliser mask के पैकेट पर ₹185 छपा है, पर मुझसे ₹240 लिए गए। और ₹950 के miscellaneous में क्या-क्या है, कृपया बताएँ।',
    },
  },
  phone: {
    bill: {
      shop: 'Koel Mobile', date: '18 Dec 2026', country: 'IN', currency: 'INR', online: true, kind: 'subscription',
      items: [
        { name: 'Monthly plan, 75 GB', qty: 1, rate: 499, mrp: null, amount: 499 },
        { name: 'Extra data, 1 GB', qty: 2, rate: 19, mrp: null, amount: 57 },
      ],
      charges: [
        { name: 'Caller tune', percent: null, amount: 49 },
        { name: 'GST', percent: 18, amount: 108.9 },
      ],
      subtotal: 556, total: 713.9,
    },
    verdict: {
      en: 'A caller tune! Do you even know what your phone sings to people? And two data packs at ₹19 are ₹38, not ₹57. I can count. I live on paper.',
      hi: 'Caller tune! आपको पता भी है कि आपका फ़ोन लोगों को क्या सुनाता है? और ₹19 के दो डेटा पैक ₹38 के होते हैं, ₹57 के नहीं। गिनती मुझे आती है, मैं काग़ज़ पर ही रहती हूँ।',
    },
    say: {
      en: 'Hi, please check my bill. Two data packs at ₹19 come to ₹38, but I was charged ₹57. There’s also a ₹49 caller tune I don’t remember agreeing to. Please stop it and refund both, with the GST on them.',
      hi: 'नमस्ते, कृपया मेरा बिल देखें। ₹19 के दो डेटा पैक ₹38 के होते हैं, पर मुझसे ₹57 लिए गए। ₹49 की caller tune भी लगी है, जिसके लिए हाँ कहना मुझे याद नहीं। कृपया उसे बंद करें और दोनों के पैसे, उन पर लगे GST के साथ, वापस करें।',
    },
  },
  dinner: {
    bill: {
      shop: 'The Copper Ladle', date: '24 Dec 2026', country: 'IN', currency: 'INR', online: false, kind: 'restaurant',
      items: [
        { name: 'Chana masala', qty: 1, rate: 320, mrp: null, amount: 320 },
        { name: 'Aloo gobi', qty: 1, rate: 290, mrp: null, amount: 290 },
        { name: 'Jeera rice', qty: 2, rate: 180, mrp: null, amount: 360 },
        { name: 'Tandoori roti', qty: 6, rate: 30, mrp: null, amount: 180 },
        { name: 'Fresh lime soda', qty: 2, rate: 90, mrp: null, amount: 180 },
      ],
      charges: [
        { name: 'Service charge', percent: 10, amount: 133 },
        { name: 'CGST', percent: 2.5, amount: 36.58 },
        { name: 'SGST', percent: 2.5, amount: 36.58 },
      ],
      subtotal: 1330, total: 1536.16,
    },
    verdict: {
      en: 'Ten percent for service, and it’s already on the bill. If the chana masala was good, leave a tip. But that is your line to write, not theirs.',
      hi: 'दस प्रतिशत service charge, और वो भी पहले से बिल में। छोले अच्छे लगे हों तो tip दीजिए, पर वो लाइन आप लिखेंगे, ये लोग नहीं।',
    },
    say: {
      en: 'Excuse me, could you take off the ₹133 service charge, please? Paying it is my choice. Please print the bill again without it, and without the GST on it.',
      hi: 'सुनिए, कृपया ₹133 का service charge हटा दीजिए। इसे देना मेरी मर्ज़ी है। इसके बिना, और इस पर लगे GST के बिना, बिल दोबारा निकाल दीजिए।',
    },
  },
  shop: {
    bill: {
      shop: 'Greenleaf Mart', date: '23 Dec 2026', country: 'IN', currency: 'INR', online: false, kind: 'shopping',
      items: [
        { name: 'Basmati rice, 5 kg', qty: 1, rate: 540, mrp: 560, amount: 540 },
        { name: 'Almond milk, 1 L', qty: 2, rate: 265, mrp: 240, amount: 530 },
        { name: 'Toor dal, 1 kg', qty: 2, rate: 168, mrp: 175, amount: 336 },
        { name: 'Dish soap', qty: 1, rate: 99, mrp: 99, amount: 99 },
      ],
      charges: [{ name: 'Carry bag', percent: null, amount: 15 }],
      subtotal: 1505, total: 1520,
    },
    verdict: {
      en: 'The price is printed on the pack. Printed! In ink! I take that personally. ₹240 means ₹240. And ₹15 for a bag to carry it all home in.',
      hi: 'दाम पैकेट पर छपा है। स्याही से! ये तो मेरे दिल पर लगी। ₹240 मतलब ₹240। और घर ले जाने के थैले के ₹15 अलग?',
    },
    say: {
      en: 'Excuse me, the almond milk has ₹240 printed on the pack, but I was charged ₹265 for each. Was the ₹15 carry bag shown before I chose my things? Please correct the bill.',
      hi: 'सुनिए, almond milk के पैकेट पर ₹240 छपा है, पर मुझसे हर पैकेट के ₹265 लिए गए। क्या ₹15 के थैले के बारे में सामान चुनने से पहले बताया गया था? कृपया बिल ठीक कर दीजिए।',
    },
  },
};
