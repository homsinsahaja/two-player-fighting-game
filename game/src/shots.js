// The screenshot scenes behind ?shot=title|fight|ko|victory. Each one plays
// the real rules forward from a fresh world with a fixed seed and scripted
// inputs, so the frame is what a short game really looks like and the same
// seed always gives the same frame.
import { STEP } from './config.js';

function scriptedInput(overrides) {
  return {
    p1: { left: false, right: false, jump: false, block: false, punch: false, kick: false, special: false, ...(overrides?.p1 ?? {}) },
    p2: { left: false, right: false, jump: false, block: false, punch: false, kick: false, special: false, ...(overrides?.p2 ?? {}) },
  };
}

// Both fighters close in, then trade blows on a fixed beat. P1 presses a
// little harder, so its health stays higher in the fight scene. The script
// steers by the real gap between the fighters, so it works from any start.
function fightScript(frame, world) {
  const gap = world.p2.x - world.p1.x;
  const close = Math.abs(gap) < 120;
  const beat = Math.floor(frame / 45);
  const p1 = {
    right: !close && gap > 0,
    left: !close && gap < 0,
    punch: close && frame % 45 === 0 && beat % 2 === 0,
    kick: close && frame % 45 === 22 && beat % 2 === 0,
  };
  const p2 = {
    left: !close && gap > 0,
    right: !close && gap < 0,
    punch: close && frame % 45 === 0 && beat % 2 === 1,
    kick: close && frame % 45 === 22 && beat % 2 === 1,
    block: frame % 90 > 70,
  };
  if (close && frame % 120 === 0) p1.special = true;
  if (close && frame % 150 === 0) p2.special = true;
  return scriptedInput({ p1, p2 });
}

// P2 barely defends, so P1 knocks it out for the KO and victory scenes.
function koScript(frame, world) {
  const gap = world.p2.x - world.p1.x;
  const close = Math.abs(gap) < 110;
  return scriptedInput({
    p1: {
      right: !close && gap > 0,
      left: !close && gap < 0,
      punch: close && frame % 30 === 0,
      kick: close && frame % 30 === 15,
      special: close && frame % 200 === 100,
    },
    p2: { block: frame % 60 > 45 },
  });
}

export function stageShot(name, world, seed) {
  world.reset(seed);
  if (name === 'title') {
    return { screen: 'title' };
  }
  world.startMatch();
  const script = name === 'fight' ? fightScript : koScript;
  // The script's clock only runs while a round is actually being fought, so
  // the intro countdown never eats the fighters' approach.
  let fightFrame = 0;
  for (let frame = 0; frame < 60 * 240; frame += 1) {
    const input = script(fightFrame, world);
    world.step(STEP, input.p1, input.p2);
    if (world.phase === 'fight' || world.phase === 'roundEnd') fightFrame += 1;
    if (name === 'fight' && world.phase === 'fight' && world.phaseTime > 1.5
      && world.p1.hp + world.p2.hp <= 172) {
      return { screen: 'play' };
    }
    if (name === 'ko' && world.phase === 'roundEnd' && world.ko) {
      return { screen: 'play' };
    }
    if (name === 'victory' && world.phase === 'matchEnd') {
      return { screen: 'matchEnd' };
    }
  }
  return { screen: world.phase === 'title' ? 'title' : 'play' };
}
