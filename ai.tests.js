// Part B AI tests (A1-A12). Run: node tests/ai.test.js
'use strict';
var assert = require('assert');
var TTT = require('../js/engine.js');
require('../js/ai.js');

var failed = false;
function test(name, fn) {
  try { fn(); console.log('PASS ' + name); }
  catch (e) { failed = true; console.log('FAIL ' + name + ': ' + e.message); }
}

function empty() { return [null, null, null, null, null, null, null, null, null]; }
function other(s) { return s === 'X' ? 'O' : 'X'; }

// Random legal position reached by playing random moves; stops early at random
// depths. Returns { board, next } for a board still in progress.
function randomInProgressBoard() {
  for (;;) {
    var board = empty();
    var player = 'X';
    var stopAt = Math.floor(Math.random() * 9); // number of moves to play
    var ok = true;
    for (var n = 0; n < stopAt; n++) {
      var empties = [];
      for (var i = 0; i < 9; i++) { if (board[i] === null) { empties.push(i); } }
      board[empties[Math.floor(Math.random() * empties.length)]] = player;
      player = other(player);
      if (TTT.evaluateBoard(board).status !== 'IN_PROGRESS') { ok = false; break; }
    }
    if (ok) { return { board: board, next: player }; }
  }
}

test('A1 all levels return an empty cell on 200 random boards', function () {
  ['EASY', 'MEDIUM', 'HARD'].forEach(function (level) {
    for (var k = 0; k < 200; k++) {
      var p = randomInProgressBoard();
      var idx = TTT.chooseMove(p.board, p.next, level);
      assert.ok(Number.isInteger(idx) && idx >= 0 && idx <= 8, level + ' index ' + idx);
      assert.strictEqual(p.board[idx], null, level + ' chose an occupied cell');
    }
  });
});

test('A2 full board and won board return -1', function () {
  var full = ['X', 'O', 'X', 'X', 'O', 'O', 'O', 'X', 'X'];
  var won = ['X', 'X', 'X', 'O', 'O', null, null, null, null];
  ['EASY', 'MEDIUM', 'HARD'].forEach(function (level) {
    assert.strictEqual(TTT.chooseMove(full, 'O', level), -1);
    assert.strictEqual(TTT.chooseMove(won, 'O', level), -1);
  });
});

test('A3 input board is not changed', function () {
  ['EASY', 'MEDIUM', 'HARD'].forEach(function (level) {
    for (var k = 0; k < 50; k++) {
      var p = randomInProgressBoard();
      var copy = p.board.slice();
      TTT.chooseMove(p.board, p.next, level);
      assert.deepStrictEqual(p.board, copy, level);
    }
  });
  var full = ['X', 'O', 'X', 'X', 'O', 'O', 'O', 'X', 'X'];
  var fullCopy = full.slice();
  TTT.chooseMove(full, 'X', 'HARD');
  assert.deepStrictEqual(full, fullCopy);
});

test('A4 invalid difficulty or symbol throws', function () {
  var b = empty();
  assert.throws(function () { TTT.chooseMove(b, 'X', 'EXPERT'); }, Error);
  assert.throws(function () { TTT.chooseMove(b, 'X', 'easy'); }, Error);
  assert.throws(function () { TTT.chooseMove(b, 'X', undefined); }, Error);
  assert.throws(function () { TTT.chooseMove(b, 'Z', 'HARD'); }, Error);
  assert.throws(function () { TTT.chooseMove(b, 'x', 'HARD'); }, Error);
  assert.throws(function () { TTT.chooseMove(b, null, 'HARD'); }, /chooseMove: invalid argument/);
});

test('A5 Medium takes the winning cell', function () {
  // O has 3,4 and 5 is free; X has 0,1 and 2 is free. AI = O must win at 5 (not block 2).
  var b = ['X', 'X', null, 'O', 'O', null, null, null, null];
  assert.strictEqual(TTT.chooseMove(b, 'O', 'MEDIUM'), 5);
  // AI = X, two in a column: 0 and 3 -> 6.
  var c = ['X', 'O', null, 'X', 'O', null, null, null, null];
  assert.strictEqual(TTT.chooseMove(c, 'X', 'MEDIUM'), 6);
});

test('A6 Medium blocks the opponent', function () {
  // X has 0,1; AI = O has nothing -> must block at 2.
  var b = ['X', 'X', null, null, null, null, null, null, null];
  assert.strictEqual(TTT.chooseMove(b, 'O', 'MEDIUM'), 2);
  // O has 2,4 (threatens 6); AI = X has only 1 -> must block at 6.
  var c = [null, 'X', 'O', null, 'O', null, null, null, null];
  assert.strictEqual(TTT.chooseMove(c, 'X', 'MEDIUM'), 6);
});

test('A7 Medium wins before blocking', function () {
  // AI = X: can win at 2 (0,1) and must also block O at 5 (3,4).
  var b = ['X', 'X', null, 'O', 'O', null, null, null, null];
  assert.strictEqual(TTT.chooseMove(b, 'X', 'MEDIUM'), 2);
});

test('A8 Medium takes the empty centre when no threats', function () {
  var b = empty();
  assert.strictEqual(TTT.chooseMove(b, 'X', 'MEDIUM'), 4);
  var c = empty();
  c[0] = 'X';
  assert.strictEqual(TTT.chooseMove(c, 'O', 'MEDIUM'), 4);
});

test('A9 Hard wins now when it can', function () {
  // AI = X can win at 2 now (and could also set up other wins later).
  var b = ['X', 'X', null, 'O', 'O', null, null, null, null];
  assert.strictEqual(TTT.chooseMove(b, 'X', 'HARD'), 2);
  // AI = O with a win available at 5; X threatens 2 too.
  assert.strictEqual(TTT.chooseMove(b, 'O', 'HARD'), 5);
  // Win available later and now: must pick the immediate win.
  var c = ['O', null, 'O', null, 'X', null, 'X', null, null];
  assert.strictEqual(TTT.chooseMove(c, 'O', 'HARD'), 1);
});

// Exhaustive never-loses check. Human tries every empty cell; the AI answers
// with chooseMove(HARD). Returns the number of finished games.
function exhaust(aiSymbol) {
  var human = other(aiSymbol);
  var games = 0;
  function walk(board, toMove) {
    var res = TTT.evaluateBoard(board);
    if (res.status !== 'IN_PROGRESS') {
      games++;
      assert.notStrictEqual(res.winner, human, 'Hard lost as ' + aiSymbol);
      return;
    }
    if (toMove === human) {
      for (var i = 0; i < 9; i++) {
        if (board[i] === null) {
          board[i] = human;
          walk(board, aiSymbol);
          board[i] = null;
        }
      }
    } else {
      var m = TTT.chooseMove(board.slice(), aiSymbol, 'HARD');
      assert.ok(Number.isInteger(m) && m >= 0 && m <= 8 && board[m] === null,
        'AI returned a non-empty cell');
      board[m] = aiSymbol;
      walk(board, human);
      board[m] = null;
    }
  }
  walk(empty(), 'X');
  return games;
}

test('A10 Hard plays O and never loses', function () {
  var n = exhaust('O');
  assert.ok(n > 0);
  console.log('     finished games (Hard = O): ' + n);
});

test('A11 Hard plays X and never loses', function () {
  var n = exhaust('X');
  assert.ok(n > 0);
  console.log('     finished games (Hard = X): ' + n);
});

test('A12 Hard on an empty board is repeatable and fast', function () {
  var times = [];
  var results = [];
  for (var k = 0; k < 2; k++) {
    var t0 = Date.now();
    results.push(TTT.chooseMove(empty(), 'X', 'HARD'));
    times.push(Date.now() - t0);
  }
  assert.strictEqual(results[0], results[1], 'same index both times');
  assert.ok(times[0] < 500 && times[1] < 500, 'took ' + times.join(' ms, ') + ' ms');
  console.log('     chose ' + results[0] + ' in ' + times.join(' ms and ') + ' ms');
});

if (failed) { process.exitCode = 1; }