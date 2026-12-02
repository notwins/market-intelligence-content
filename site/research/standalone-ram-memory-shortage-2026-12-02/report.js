'use strict';

const timeline = document.querySelector('#events');
const timelineControls = document.querySelector('#timeline-controls');
const previous = document.querySelector('#event-previous');
const next = document.querySelector('#event-next');
const position = document.querySelector('#timeline-position');
const events = [...timeline.querySelectorAll('.event')];
const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
let visibleEvent = 0;
let requestedEvent = null;
let settleTimer;

function setEvent(index) {
  visibleEvent = index;
  events.forEach((event, number) => event.toggleAttribute('data-active', number === index));
  position.textContent = (index + 1) + ' / ' + events.length;
  previous.setAttribute('aria-disabled', String(index === 0));
  next.setAttribute('aria-disabled', String(index === events.length - 1));
}

function scrollEvent(index) {
  if (index < 0 || index >= events.length) return;
  requestedEvent = index;
  setEvent(index);
  const left = events[index].getBoundingClientRect().left - timeline.getBoundingClientRect().left + timeline.scrollLeft;
  timeline.scrollTo({ left, behavior: motion.matches ? 'instant' : 'smooth' });
  clearTimeout(settleTimer);
  settleTimer = setTimeout(() => { requestedEvent = null; }, 900);
}

previous.addEventListener('click', () => scrollEvent(visibleEvent - 1));
next.addEventListener('click', () => scrollEvent(visibleEvent + 1));
timeline.addEventListener('keydown', event => {
  if (event.target !== timeline || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
  event.preventDefault();
  if (event.key === 'Home') scrollEvent(0);
  if (event.key === 'End') scrollEvent(events.length - 1);
  if (event.key === 'ArrowLeft') scrollEvent(visibleEvent - 1);
  if (event.key === 'ArrowRight') scrollEvent(visibleEvent + 1);
});
timeline.addEventListener('pointerdown', () => { requestedEvent = null; });
timeline.addEventListener('wheel', () => { requestedEvent = null; }, { passive: true });
timeline.addEventListener('scroll', () => {
  if (requestedEvent !== null) return;
  if (timeline.scrollLeft + timeline.clientWidth >= timeline.scrollWidth - 2) {
    setEvent(events.length - 1);
    return;
  }
  const left = timeline.getBoundingClientRect().left;
  let closest = 0;
  let distance = Infinity;
  events.forEach((event, index) => {
    const offset = Math.abs(event.getBoundingClientRect().left - left);
    if (offset < distance) {
      closest = index;
      distance = offset;
    }
  });
  setEvent(closest);
}, { passive: true });
setEvent(0);
timelineControls.hidden = false;

const priceMonth = document.querySelector('#price-month');
const prices = [...document.querySelectorAll('#price-data tbody tr')];
const output = document.querySelector('#price-output');
const marker = document.querySelector('#price-marker');

function selectPrice(index) {
  const cells = prices[index].cells;
  const text = cells[0].textContent + ' · DDR5 US$' + cells[1].textContent + ' · DDR4 US$' + cells[2].textContent;
  output.textContent = text;
  priceMonth.setAttribute('aria-valuetext', text);
  const x = cells[0].dataset.x;
  marker.setAttribute('x1', x);
  marker.setAttribute('x2', x);
}

priceMonth.addEventListener('input', () => selectPrice(Number(priceMonth.value)));
selectPrice(Number(priceMonth.value));
document.querySelector('#price-controls').hidden = false;

const quarters = [...document.querySelectorAll('input[name="market-quarter"]')];
const marketRows = [...document.querySelectorAll('#market-data tbody tr')];
const marketBars = [...document.querySelectorAll('#market-bars .bar-row')];
const quarterNotes = [...document.querySelectorAll('[data-market-note]')];

function selectQuarter(quarter) {
  const column = Number(quarter.value);
  marketBars.forEach((bar, i) => {
    const value = marketRows[i].cells[column].textContent;
    bar.querySelector('.bar-value').textContent = value;
    bar.querySelector('.bar-fill').style.setProperty('--w', (parseFloat(value) / 40 * 100) + '%');
  });
  quarterNotes.forEach(note => { note.hidden = note.dataset.marketNote !== quarter.value; });
  document.querySelector('#quarter-label').textContent = quarter.nextElementSibling.textContent + ' revenue share';
}

quarters.forEach(quarter => quarter.addEventListener('change', () => selectQuarter(quarter)));
document.querySelector('#quarter-controls').hidden = false;
