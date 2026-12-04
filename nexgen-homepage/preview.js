const menuButton = document.querySelector('.menu-button');
const navigation = document.querySelector('#primary-nav');

function closeMenu() {
  menuButton.setAttribute('aria-expanded', 'false');
  navigation.removeAttribute('data-open');
}

menuButton.addEventListener('click', () => {
  const open = !navigation.hasAttribute('data-open');
  navigation.toggleAttribute('data-open', open);
  menuButton.setAttribute('aria-expanded', String(open));
});

navigation.addEventListener('click', event => {
  if (event.target.closest('a')) closeMenu();
});

document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && navigation.hasAttribute('data-open')) {
    closeMenu();
    menuButton.focus();
  }
});

const campusPhoto = document.querySelector('#campus-photo');
const heroMotion = document.querySelector('.hero');
const pauseMotion = document.querySelector('.photo-pause');
const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
const photoButtons = [...document.querySelectorAll('[data-photo]')];
const photos = [
  ['assets/hero1.webp', campusPhoto.alt],
  ['assets/hero2.webp', 'Students working together with a camera'],
  ['assets/hero3.webp', 'Graduates gathered outdoors in academic dress'],
];
const slides = [campusPhoto, ...photos.slice(1).map(([path]) => {
  const image = document.createElement('img');
  image.src = path;
  image.alt = '';
  image.width = 1500;
  image.height = 844;
  image.decoding = 'async';
  image.setAttribute('aria-hidden', 'true');
  campusPhoto.parentNode.append(image);
  return image;
})];
let currentSlide = 0;
let heroVisible = false;
let heroTimer;
let motionWanted = !motionPreference.matches;

function choosePhoto(index) {
  if (index === currentSlide || !slides[index].complete || !slides[index].naturalWidth) return;
  currentSlide = index;
  slides.forEach((photo, i) => {
    photo.toggleAttribute('data-active', i === index);
    photo.setAttribute('aria-hidden', String(i !== index));
    photo.alt = i === index ? photos[i][1] : '';
    photoButtons[i].setAttribute('aria-pressed', String(i === index));
  });
}
function updateMotion() {
  clearInterval(heroTimer);
  const enabled = motionWanted && !motionPreference.matches;
  const playing = enabled && heroVisible && !document.hidden;
  heroMotion.dataset.motion = playing ? 'on' : 'off';
  pauseMotion.hidden = motionPreference.matches;
  pauseMotion.title = enabled ? 'Pause background motion' : 'Play background motion';
  pauseMotion.setAttribute('aria-label', pauseMotion.title);
  pauseMotion.firstElementChild.textContent = enabled ? 'Ⅱ' : '▶';
  if (playing) heroTimer = setInterval(() => {
    if (!heroMotion.querySelector('.hero-copy :focus')) choosePhoto((currentSlide + 1) % slides.length);
  }, 7600);
}
photoButtons.forEach((button, index) => button.addEventListener('click', () => {
  choosePhoto(index);
  updateMotion();
}));
pauseMotion.addEventListener('click', () => {
  motionWanted = !motionWanted;
  updateMotion();
});
motionPreference.addEventListener('change', () => {
  motionWanted = !motionPreference.matches;
  updateMotion();
});
document.addEventListener('visibilitychange', updateMotion);
new IntersectionObserver(([entry]) => {
  heroVisible = entry.isIntersecting;
  updateMotion();
}, { threshold: .2 }).observe(heroMotion);
updateMotion();

const track = document.querySelector('#review-track');
const previous = document.querySelector('#previous');
const next = document.querySelector('#next');

function updateReviewButtons() {
  previous.disabled = track.scrollLeft < 2;
  next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 2;
}

function moveReview(direction) {
  const cards = track.children;
  const step = cards[1].offsetLeft - cards[0].offsetLeft;
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  track.scrollBy({ left: direction * step, behavior: reduceMotion ? 'auto' : 'smooth' });
}

previous.addEventListener('click', () => moveReview(-1));
next.addEventListener('click', () => moveReview(1));
track.addEventListener('scroll', updateReviewButtons, { passive: true });
new ResizeObserver(updateReviewButtons).observe(track);
updateReviewButtons();

const courseFinder = document.querySelector('.course-finder');
const searchForm = courseFinder.querySelector('form');
const queryInput = searchForm.querySelector('input');
const coursePanel = document.querySelector('#course-matches');
const resultList = coursePanel.querySelector('ul');
const resultStatus = coursePanel.querySelector('[role="status"]');
const normalizeCourse = value => value.toLowerCase().normalize('NFKD')
  .replace(/[^a-z0-9]+/g, ' ').trim();

const aliases = {
  'human resource': 'hr hrm human resources',
  'linguaskill': 'cambridge english',
  'software engineering': 'coding programming software development',
  'applied digital': 'ai coding programming',
  'spoken english': 'english speaking',
  'photography': 'photo video filmmaking',
};

const courseEntries = [...new Map(Array.from(
  document.querySelectorAll('#programmes .course-details a, #programmes .prep a'),
  link => {
    const title = link.textContent.trim();
    const name = normalizeCourse(title);
    const school = link.closest('.programme-card')?.querySelector('h3')?.textContent || 'International preparation courses';
    const extra = Object.entries(aliases).filter(([term]) => name.includes(term)).map(([, words]) => words).join(' ');
    return [link.href, { title, href: link.href, name, keywords: normalizeCourse(name + ' ' + school + ' ' + extra) }];
  }
)).values()];

function closeResults() {
  coursePanel.hidden = true;
}
function showResults(force = false) {
  const query = normalizeCourse(queryInput.value);
  if (!query && !force) {
    closeResults();
    return;
  }
  const matches = query.length < 2 ? [] : courseEntries
    .filter(course => query.split(' ').every(word => course.keywords.split(' ').some(term => term.startsWith(word))))
    .sort((a, b) => Number(b.name.includes(query)) - Number(a.name.includes(query)));
  resultList.replaceChildren(...matches.map(course => {
    const item = document.createElement('li');
    const link = document.createElement('a');
    link.href = course.href;
    link.textContent = course.title;
    item.append(link);
    return item;
  }));
  coursePanel.hidden = false;
  resultStatus.textContent = query.length < 2 ? 'Enter at least 2 letters to find a course.'
    : matches.length ? `${matches.length} ${matches.length === 1 ? 'course' : 'courses'} found`
    : 'No matching courses. Try a subject or qualification, such as IT or IELTS.';
}
courseFinder.hidden = false;
queryInput.addEventListener('input', () => showResults());
queryInput.addEventListener('focus', () => showResults());
searchForm.addEventListener('submit', event => {
  event.preventDefault();
  showResults(true);
  if (!queryInput.value.trim()) queryInput.focus();
});
courseFinder.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !coursePanel.hidden) {
    event.preventDefault();
    queryInput.focus();
    closeResults();
  } else if (event.key === 'ArrowDown' && event.target === queryInput && !coursePanel.hidden) {
    const first = resultList.querySelector('a');
    if (first) {
      event.preventDefault();
      first.focus();
    }
  }
});
courseFinder.addEventListener('focusout', event => {
  if (event.relatedTarget && !courseFinder.contains(event.relatedTarget)) closeResults();
});
document.addEventListener('pointerdown', event => {
  if (!courseFinder.contains(event.target)) closeResults();
});
coursePanel.querySelector('.course-all').addEventListener('click', closeResults);

const featureTrack = document.querySelector('#feature-track');
const coursePrevious = document.querySelector('#course-previous');
const courseNext = document.querySelector('#course-next');
coursePrevious.parentElement.hidden = false;
function updateCourseButtons() {
  coursePrevious.disabled = featureTrack.scrollLeft < 2;
  courseNext.disabled = featureTrack.scrollLeft + featureTrack.clientWidth >= featureTrack.scrollWidth - 2;
}
function moveCourse(direction) {
  const [first, second] = featureTrack.children;
  featureTrack.scrollBy({
    left: direction * (second.offsetLeft - first.offsetLeft),
    behavior: motionPreference.matches ? 'auto' : 'smooth',
  });
}
coursePrevious.addEventListener('click', () => moveCourse(-1));
courseNext.addEventListener('click', () => moveCourse(1));
featureTrack.addEventListener('scroll', updateCourseButtons, { passive: true });
new ResizeObserver(updateCourseButtons).observe(featureTrack);
updateCourseButtons();
