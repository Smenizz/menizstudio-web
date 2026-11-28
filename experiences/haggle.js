const desk = document.querySelector('[data-deal]');
const fee = 250;
const cars = [
  {
    name: 'Blase', asset: 'blase', size: [555, 340], asking: 64800, resale: 67700,
    minimum: 58500, repairs: 4000, offers: [55300, 59800, 64800],
    paint: { tr: 'Sağ arka çamurluk boyalı, kaput değişmiş.', en: 'The right rear fender was repainted and the hood was replaced.' },
  },
  {
    name: 'Atmaca', asset: 'atmaca', size: [640, 210], asking: 15400, resale: 16900,
    minimum: 13500, repairs: 1800, offers: [12200, 13700, 15400],
    paint: { tr: 'Sol ön kapı ve ön tampon boyalı.', en: 'The left front door and front bumper were repainted.' },
  },
  {
    name: 'Brawler', asset: 'brawler', size: [640, 189], asking: 126000, resale: 132000,
    minimum: 121500, repairs: 3500, offers: [111000, 119000, 126000],
    paint: { tr: 'Bagaj kapağı değişmiş, sağ arka kapı boyalı.', en: 'The trunk lid was replaced and the right rear door was repainted.' },
  },
];
const copy = {
  tr: {
    opening: 'Satıcı teklifini bekliyor. İki teklif hakkın var.',
    rejected: 'Satıcı bu teklifi geri çevirdi. Son teklifin daha yüksek olmalı.',
    lost: 'Satıcı masadan kalktı. Anlaşma olmadı.',
    passed: 'Masadan kalktın. Araba alınmadı.',
    repairs: amount => `Tahmini onarım ${amount}.`,
    inspection: amount => `Muayene gideri ${amount}.`,
    button: amount => `${amount} teklif et`,
    outcome: (amount, profit) => profit ? `Anlaşma sağlandı. Tahmini kâr ${amount}.` : `Anlaşma sağlandı. Tahmini zarar ${amount}.`,
    even: 'Anlaşma sağlandı. Tahmini satışta başa baş çıkarsın.',
  },
  en: {
    opening: 'The seller is waiting. You have two offers.',
    rejected: 'The seller turned that down. Come back with a higher final offer.',
    lost: 'The seller walked away. No deal.',
    passed: 'You walked away without buying the car.',
    repairs: amount => `Estimated repairs are ${amount}.`,
    inspection: amount => `The inspection cost ${amount}.`,
    button: amount => `Offer ${amount}`,
    outcome: (amount, profit) => profit ? `Deal closed. Estimated profit is ${amount}.` : `Deal closed. Estimated loss is ${amount}.`,
    even: 'Deal closed. You’d break even at the estimated resale price.',
  },
};

const elements = Object.fromEntries(
  ['car', 'art', 'ask', 'resale', 'message', 'actions', 'inspect', 'fee', 'pass', 'result', 'breakdown', 'cost', 'repair', 'inspection', 'sale', 'next']
    .map(name => [name, desk.querySelector(`[data-deal-${name}]`)]),
);
const offerButtons = [...desk.querySelectorAll('[data-deal-offer]')];
let carIndex = 0;
let inspected = false;
let lastRejected = 0;
let outcome = '';
let acceptedPrice = 0;

function render() {
  const language = document.documentElement.lang === 'en' ? 'en' : 'tr';
  const messages = copy[language];
  const money = new Intl.NumberFormat(language === 'tr' ? 'tr-TR' : 'en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  });
  const car = cars[carIndex];
  const art = `/img/experiences/${car.asset}.webp`;
  const inspectionCost = inspected ? fee : 0;
  const profit = car.resale - acceptedPrice - car.repairs - inspectionCost;

  elements.car.textContent = car.name;
  elements.art.width = car.size[0];
  elements.art.height = car.size[1];
  if (elements.art.getAttribute('src') !== art) elements.art.src = art;
  elements.ask.textContent = money.format(car.asking);
  elements.resale.textContent = money.format(car.resale);
  elements.fee.textContent = money.format(fee);
  elements.inspect.disabled = inspected;
  elements.actions.hidden = Boolean(outcome);
  elements.result.hidden = !outcome;
  elements.breakdown.hidden = outcome !== 'sold';

  for (const [index, button] of offerButtons.entries()) {
    const price = car.offers[index];
    button.textContent = messages.button(money.format(price));
    button.disabled = price <= lastRejected;
  }

  let message = lastRejected ? messages.rejected : messages.opening;
  if (inspected && !outcome) {
    message += ' ' + car.paint[language] + ' ' + messages.repairs(money.format(car.repairs));
  }
  if (outcome === 'sold') {
    message = profit === 0 ? messages.even : messages.outcome(money.format(Math.abs(profit)), profit > 0);
    elements.cost.textContent = money.format(acceptedPrice);
    elements.repair.textContent = money.format(car.repairs);
    elements.inspection.textContent = money.format(inspectionCost);
    elements.sale.textContent = money.format(car.resale);
  }
  if (outcome === 'passed' || outcome === 'lost') {
    message = messages[outcome];
    if (inspected) message += ' ' + messages.inspection(money.format(inspectionCost));
  }
  elements.message.textContent = message;
  desk.dataset.result = outcome === 'sold' && profit > 0 ? 'profit' : outcome;
}

function finish(result) {
  outcome = result;
  render();
  elements.next.focus({ preventScroll: true });
}

elements.inspect.addEventListener('click', () => {
  inspected = true;
  render();
  offerButtons.find(button => !button.disabled)?.focus({ preventScroll: true });
});
for (const [index, button] of offerButtons.entries()) {
  button.addEventListener('click', () => {
    const car = cars[carIndex];
    const bid = car.offers[index];
    if (bid >= car.minimum) {
      acceptedPrice = bid;
      finish('sold');
    } else if (lastRejected) {
      finish('lost');
    } else {
      lastRejected = bid;
      render();
      const nextOffer = offerButtons.find(option => !option.disabled) ?? elements.pass;
      nextOffer.focus({ preventScroll: true });
    }
  });
}
elements.pass.addEventListener('click', () => finish('passed'));
elements.next.addEventListener('click', () => {
  carIndex = (carIndex + 1) % cars.length;
  inspected = false;
  lastRejected = 0;
  outcome = '';
  acceptedPrice = 0;
  render();
  elements.inspect.focus({ preventScroll: true });
});

document.addEventListener('meniz:languagechange', render);
render();
desk.hidden = false;
