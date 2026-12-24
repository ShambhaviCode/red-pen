// Paper bills used by the tests. Made-up places.
export const PAPER = {
  mumbai: {
    bill: {
      shop: 'Masala Junction', date: '24 Dec 2026', country: 'IN', currency: 'INR',
      items: [
        { name: 'Chana masala', qty: 2, rate: 320, mrp: null, amount: 640 },
        { name: 'Tandoori roti', qty: 6, rate: 60, mrp: null, amount: 360 },
        { name: 'Dal tadka', qty: 1, rate: 260, mrp: null, amount: 260 },
        { name: 'Jeera rice', qty: 2, rate: 180, mrp: null, amount: 380 },
        { name: 'Masala papad', qty: 1, rate: 70, mrp: null, amount: 70 },
        { name: 'Fresh lime soda', qty: 3, rate: 90, mrp: null, amount: 270 },
        { name: 'Masala papad', qty: 1, rate: 70, mrp: null, amount: 70 },
      ],
      charges: [
        { name: 'Service charge', percent: 10, amount: 205 },
        { name: 'CGST', percent: 2.5, amount: 56.38 },
        { name: 'SGST', percent: 2.5, amount: 56.38 },
        { name: 'Round off', percent: null, amount: 0.24 },
      ],
      subtotal: 2050, total: 2368,
    },
  },
  london: {
    bill: {
      shop: 'Corner & Crumb', date: '20 Dec 2026', country: 'GB', currency: 'GBP',
      items: [
        { name: 'Oat flat white', qty: 2, rate: 3.8, mrp: null, amount: 7.6 },
        { name: 'Avocado toast', qty: 2, rate: 11.5, mrp: null, amount: 23 },
        { name: 'Mushroom bruschetta', qty: 1, rate: 13.5, mrp: null, amount: 13.5 },
        { name: 'Orange juice', qty: 2, rate: 4.2, mrp: null, amount: 8.4 },
        { name: 'Sparkling water', qty: 1, rate: 4.5, mrp: null, amount: 4.5 },
      ],
      charges: [{ name: 'Optional service', percent: 12.5, amount: 7.13 }],
      subtotal: 57, total: 66.13,
    },
  },
  newyork: {
    bill: {
      shop: 'Lucky Stool Diner', date: '22 Dec 2026', country: 'US', currency: 'USD',
      items: [
        { name: 'Black bean burger', qty: 2, rate: 16, mrp: null, amount: 32 },
        { name: 'Fries', qty: 2, rate: 6, mrp: null, amount: 12 },
        { name: 'Kale salad', qty: 1, rate: 18, mrp: null, amount: 18 },
        { name: 'Iced tea', qty: 3, rate: 4, mrp: null, amount: 16 },
      ],
      charges: [
        { name: 'Sales tax', percent: 8.875, amount: 6.92 },
        { name: 'Gratuity', percent: 20, amount: 15.6 },
      ],
      subtotal: 78, total: 100.52,
    },
  },
};
