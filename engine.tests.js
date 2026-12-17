// Part B engine tests (E1-E13). Run: node tests/engine.test.js
'use strict';
var assert = require('assert');
var TTT = require('../js/engine.js');

var failed = false;
function test(name, fn) {
  try { fn(); console.log('PASS ' + name); }
  catch (e) { failed = true; console.log('FAIL ' + name + ': ' + e.message); }
}

// Plays a list of cell indexes on a fresh engine; returns { engine, last }.
function play(moves) {
  var engine = TTT.createEngine();
  var last = null;
  moves.forEach(function (m) { last = engine.makeMove(m); });
  return { engine: engine, last: last };
}

var EMPTY = [null, null, null, null, null, null, null, null, null];

test('E1 new engine', function () {
  var s = TTT.createEngine().getState();
  assert.deepStrictEqual(s, {
    board: EMPTY, currentPlayer: 'X', status: 'IN_PROGRESS',
    winner: null, winningLine: null
  });
});

test('E2 valid move at 4', function () {
  var e = TTT.createEngine();
  var r = e.makeMove(4);
  assert.strictEqual(r.accepted, true);
  assert.strictEqual(r.reason, null);
  assert.strictEqual(r.state.board[4], 'X');
  assert.strictEqual(r.state.currentPlayer, 'O');
});

test('E3 turns alternate over 4 moves', function () {
  var e = TTT.createEngine();
  [0, 1, 2, 3].forEach(function (m) { e.makeMove(m); });
  assert.deepStrictEqual(e.getState().board.slice(0, 4), ['X', 'O', 'X', 'O']);
  assert.strictEqual(e.getState().currentPlayer, 'X');
});

test('E4 each of the 8 lines won by X, and one by O', function () {
  TTT.WINNING_LINES.forEach(function (line) {
    // Filler cells for O that never form a line and are not on `line`.
    var others = [0, 1, 2, 3, 4, 5, 6, 7, 8].filter(function (c) { return line.indexOf(c) === -1; });
    var o = [];
    for (var i = 0; i < others.length && o.length < 2; i++) { o.push(others[i]); }
    var r = play([line[0], o[0], line[1], o[1], line[2]]).last;
    assert.strictEqual(r.accepted, true);
    assert.strictEqual(r.state.status, 'X_WINS');
    assert.strictEqual(r.state.winner, 'X');
    assert.deepStrictEqual(r.state.winningLine, line.slice());
  });
  // O wins the top row: X 3, 4, then 8 (no X line), O 0, 1, 2.
  var r2 = play([3, 0, 4, 1, 8, 2]).last;
  assert.strictEqual(r2.state.status, 'O_WINS');
  assert.strictEqual(r2.state.winner, 'O');
  assert.deepStrictEqual(r2.state.winningLine, [0, 1, 2]);
});

test('E5 full board with no line is a draw', function () {
  // X O X / X O O / O X X
  var r = play([0, 1, 2, 4, 3, 5, 7, 6, 8]).last;
  assert.strictEqual(r.state.status, 'DRAW');
  assert.strictEqual(r.state.winner, null);
  assert.strictEqual(r.state.winningLine, null);
  assert.ok(r.state.board.every(function (c) { return c !== null; }));
});

test('E6 win made by the 9th move is a win', function () {
  // Search for a legal 9-move game whose last move completes a line for X.
  var found = null;
  (function search(moves, b, player) {
    if (found) { return; }
    var res = TTT.evaluateBoard(b);
    if (res.status !== 'IN_PROGRESS') {
      if (moves.length === 9 && res.status === 'X_WINS') { found = moves.slice(); }
      return;
    }
    for (var i = 0; i < 9; i++) {
      if (b[i] === null) {
        b[i] = player; moves.push(i);
        search(moves, b, player === 'X' ? 'O' : 'X');
        moves.pop(); b[i] = null;
      }
    }
  })([], EMPTY.slice(), 'X');
  assert.ok(found, 'a 9-move win sequence must exist');
  var r = play(found).last;
  assert.strictEqual(r.state.status, 'X_WINS');
  assert.strictEqual(r.state.winner, 'X');
  assert.ok(r.state.winningLine !== null);
  assert.ok(r.state.board.every(function (c) { return c !== null; }));
});

test('E7 occupied cell rejected, state unchanged', function () {
  var e = TTT.createEngine();
  e.makeMove(4);
  var before = e.getState();
  var r = e.makeMove(4);
  assert.strictEqual(r.accepted, false);
  assert.strictEqual(r.reason, 'CELL_OCCUPIED');
  assert.deepStrictEqual(r.state, before);
  assert.deepStrictEqual(e.getState(), before);
});

test('E8 invalid indexes rejected, state unchanged', function () {
  var e = TTT.createEngine();
  e.makeMove(0);
  var before = e.getState();
  [-1, 9, 4.5, '4', null, undefined].forEach(function (bad) {
    var r = e.makeMove(bad);
    assert.strictEqual(r.accepted, false, 'index ' + String(bad));
    assert.strictEqual(r.reason, 'INVALID_INDEX', 'index ' + String(bad));
    assert.deepStrictEqual(r.state, before);
  });
  assert.deepStrictEqual(e.getState(), before);
});

test('E9 move after a win and after a draw is GAME_OVER', function () {
  var won = play([0, 3, 1, 4, 2]).engine;
  var beforeWin = won.getState();
  var r1 = won.makeMove(8);
  assert.strictEqual(r1.accepted, false);
  assert.strictEqual(r1.reason, 'GAME_OVER');
  assert.deepStrictEqual(won.getState(), beforeWin);

  var drawn = play([0, 1, 2, 4, 3, 5, 7, 6, 8]).engine;
  var beforeDraw = drawn.getState();
  var r2 = drawn.makeMove(0);
  assert.strictEqual(r2.accepted, false);
  assert.strictEqual(r2.reason, 'GAME_OVER');
  assert.deepStrictEqual(drawn.getState(), beforeDraw);
  // GAME_OVER is checked before INVALID_INDEX.
  assert.strictEqual(drawn.makeMove(99).reason, 'GAME_OVER');
});

test('E10 current player stays the winner after a winning move', function () {
  var s = play([0, 3, 1, 4, 2]).engine.getState();
  assert.strictEqual(s.status, 'X_WINS');
  assert.strictEqual(s.currentPlayer, 'X');
  var s2 = play([3, 0, 4, 1, 8, 2]).engine.getState();
  assert.strictEqual(s2.status, 'O_WINS');
  assert.strictEqual(s2.currentPlayer, 'O');
});

test('E11 changing a returned Snapshot does not affect the engine', function () {
  var e = TTT.createEngine();
  var r = e.makeMove(0);
  r.state.board[5] = 'O';
  r.state.currentPlayer = 'O';
  var g = e.getState();
  g.board[7] = 'X';
  assert.deepStrictEqual(e.getState().board, ['X', null, null, null, null, null, null, null, null]);
  assert.strictEqual(e.getState().currentPlayer, 'O');

  var w = play([0, 3, 1, 4, 2]).engine;
  var line = w.getState().winningLine;
  line[0] = 8;
  assert.deepStrictEqual(w.getState().winningLine, [0, 1, 2]);
});

test('E12 reset gives the initial state mid-game, after a win, and repeatedly', function () {
  var initial = {
    board: EMPTY, currentPlayer: 'X', status: 'IN_PROGRESS',
    winner: null, winningLine: null
  };
  var e = TTT.createEngine();
  e.makeMove(4); e.makeMove(0);
  assert.deepStrictEqual(e.reset(), initial);
  assert.deepStrictEqual(e.getState(), initial);

  var w = play([0, 3, 1, 4, 2]).engine;
  assert.deepStrictEqual(w.reset(), initial);

  assert.deepStrictEqual(e.reset(), initial);
  assert.deepStrictEqual(e.reset(), initial);
  assert.deepStrictEqual(e.reset(), initial);
  assert.strictEqual(e.makeMove(4).accepted, true); // usable after reset
});

test('E13 WINNING_LINES', function () {
  var expected = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
  assert.strictEqual(TTT.WINNING_LINES.length, 8);
  assert.deepStrictEqual(TTT.WINNING_LINES, expected);
  assert.ok(Object.isFrozen(TTT.WINNING_LINES));
  TTT.WINNING_LINES.forEach(function (l) { assert.ok(Object.isFrozen(l)); });
});

if (failed) { process.exitCode = 1; }