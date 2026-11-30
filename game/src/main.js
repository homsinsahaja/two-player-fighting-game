// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps, and the renderer paints what is there.
//
// ?seed=N fixes the arena embers. ?shot=title|fight|ko|victory (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { STEP } from './config.js';
import { createWorld } from './world.js';
import { createInput } from './input.js';
import { createRenderer } from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(seed);
const renderer = createRenderer(canvas);
const audio = createAudio();

function announce(message) {
  status.textContent = message;
}

function runShot(name) {
  const scene = stageShot(name, world, seed);
  let painted = 0;
  function paint() {
    renderer.draw(world, scene.screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput();
  let screen = 'title';
  let accumulator = 0;
  let last = performance.now();
  let lastPhase = world.phase;

  function playEvents(events) {
    if (events.special) audio.special();
    else if (events.hit) audio.punch();
    if (events.blocked) audio.block();
    if (events.ko) audio.ko();
    if (events.matchWon) audio.round();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;

    if (input.takeConfirm()) {
      audio.unlock();
      if (screen === 'title' || screen === 'matchEnd') {
        world.startMatch();
        screen = 'play';
        announce(`Round 1. ${world.p1.name} versus ${world.p2.name}. Fight!`);
      }
    }
    if (input.takePause() && screen === 'play') {
      screen = 'paused';
      announce('Paused.');
    } else if (input.takePause() && screen === 'paused') {
      screen = 'play';
      announce('Playing.');
    }

    if (screen === 'play') {
      while (accumulator >= STEP) {
        const moves = input.poll();
        const events = world.step(STEP, moves.p1, moves.p2);
        playEvents(events);
        if (world.phase === 'fight' && lastPhase === 'intro') audio.round();
        if (world.phase === 'matchEnd' && lastPhase !== 'matchEnd') {
          announce(`${world.winner.name} wins the match! Press Enter for a rematch.`);
          screen = 'matchEnd';
        }
        lastPhase = world.phase;
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
      input.poll();
      if (screen === 'matchEnd') lastPhase = world.phase;
    }
    renderer.draw(world, screen);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === 'play') {
      screen = 'paused';
      announce('Paused.');
    }
  });

  announce('Ember Clash. Two players. Press Enter to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
