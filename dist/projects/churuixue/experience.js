'use strict';

const distanceScroll = document.querySelector('#distance-scroll');
const distanceRange = document.querySelector('#distance-range');
const distanceStage = document.querySelector('.distance-stage');
const compactDistance = Boolean(distanceScroll.closest('.edition-chapter'));
let distanceManual = false, distanceScheduled = false;
function setDistance(value) {
  const progress = Math.max(0, Math.min(1, value));
  distanceStage.style.setProperty('--distance-progress', String(progress));
  distanceRange.value = String(Math.round(progress * 100));
  const label = progress < .33 ? '先留下，手的触感。' : progress < .67 ? '松开之后，距离慢慢拉开。' : '人变小了，牵挂没有。';
  document.querySelector('#distance-label').textContent = label;
  distanceRange.setAttribute('aria-valuetext', `${Math.round(progress * 100)}%，${label}`);
}
distanceRange.addEventListener('input', () => { distanceManual = true; setDistance(Number(distanceRange.value) / 100); });
function updateDistance() {
  distanceScheduled = false;
  if (compactDistance) return;
  document.querySelector('.distance-hint').textContent = (innerWidth < 761 || motionPaused) ? '拖动滑杆，在近景与远景之间切换。' : '向下滚动，或拖动滑杆，感受离别的距离。';
  const rect = distanceScroll.getBoundingClientRect();
  if (rect.bottom < 0 || rect.top > innerHeight) { distanceManual = false; return; }
  if (motionPaused || distanceManual || innerWidth < 761) return;
  const run = Math.max(1, rect.height - innerHeight);
  setDistance((110 - rect.top) / run);
}
addEventListener('scroll', () => {
  if (!distanceScheduled) { distanceScheduled = true; requestAnimationFrame(updateDistance); }
}, { passive: true });
addEventListener('resize', updateDistance, { passive: true });

const heroLoop = document.querySelector('.hero-loop');
let heroInView = true;
function syncHeroMotion() {
  if (!heroLoop) return;
  if (motionPaused || document.hidden || !heroInView) { heroLoop.pause(); return; }
  heroLoop.play().catch(() => {});
}
document.addEventListener('memoir:motionchange', () => {
  distanceScroll.classList.toggle('distance-static', motionPaused);
  syncHeroMotion(); updateDistance();
});
document.addEventListener('visibilitychange', syncHeroMotion);
if (heroLoop && 'IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => { heroInView = entries[0].isIntersecting; syncHeroMotion(); }, { threshold: .05 });
  observer.observe(heroLoop);
}
heroLoop?.addEventListener('error', () => { heroLoop.hidden = true; });
distanceScroll.classList.toggle('distance-static', motionPaused);
syncHeroMotion(); updateDistance();
