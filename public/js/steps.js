// Shared by the page and the tool other agents use.
/** What to do about one problem while the order can still be changed. */
export function step(flag, online) {
  const words = {
    maths: online ? ['Don’t pay yet. Take it out, add it again, and see if the sum is right.', 'It’s fixed'] : ['Don’t pay yet. Show them the sum.', 'They fixed it'],
    mrp: ['Ask for the price printed on the pack.', 'They fixed it'],
    twice: flag.care ? ['Ask if it was really done twice.', 'They fixed it'] : ['Take one out, unless you want two.', 'I took one out'],
    addon: ['Untick it or remove it from the cart.', 'It’s off'],
    platform: ['Try the same order on another app, or with the shop directly.', 'I avoided it'],
    service: ['Ask them to take it off before you pay.', 'It’s off'],
    bag: ['Say no to the bag.', 'It’s off'],
    ridetip: ['Set the tip to zero. You can still tip after the ride.', 'It’s off'],
    vas: ['Call or text 155223, the free number that stops paid extras on your phone.', 'I stopped it'],
    misc: ['Ask what it covers, line by line, before you pay.', 'They took it off'],
    cover: ['Send it back before you touch it.', 'It’s off'],
  }[flag.kind];
  return words || ['Ask what it’s for before you pay.', 'It’s off'];
}
