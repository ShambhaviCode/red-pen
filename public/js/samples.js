// Made-up orders from made-up companies, so anyone can try Red Pen without a bill to hand.
export const SAMPLES = {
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
};
