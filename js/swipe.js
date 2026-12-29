/* Drag-to-compare pictures. Each .swipe holds two pictures and one range slider.
   Moving the slider changes how much of the second picture we can see. */
document.querySelectorAll('.swipe').forEach(box => {
  const slider = box.querySelector('input');
  const move = () => box.style.setProperty('--pos', slider.value + '%');
  slider.addEventListener('input', move);
  move();
});
