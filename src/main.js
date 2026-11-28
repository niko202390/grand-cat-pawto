import { GrandCatPawtoGame } from './game.js';

const container = document.getElementById('game-container');
const game = new GrandCatPawtoGame(container);

// Title Screen Buttons
document.getElementById('btn-play').addEventListener('click', () => {
  game.startWithIntro();
});

document.getElementById('btn-skip-intro').addEventListener('click', () => {
  game.startFreeRoamImmediate();
});

// Shop Modal Buttons
document.getElementById('btn-close-shop').addEventListener('click', () => {
  game.closeShop();
});

// Pause Modal Buttons
document.getElementById('btn-resume').addEventListener('click', () => {
  game.resumeGame();
});
document.getElementById('btn-resume-main').addEventListener('click', () => {
  game.resumeGame();
});
document.getElementById('btn-replay-intro').addEventListener('click', () => {
  game.startWithIntro();
});
document.getElementById('btn-reset-pos').addEventListener('click', () => {
  game.warpToPlaza();
});
