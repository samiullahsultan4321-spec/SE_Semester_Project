/*
 * engine.js - Part B (Game Brain): the rules of Tic-Tac-Toe.
 * Pure logic: no page, no timers, no console output.
 * This is the ONLY place where the winning lines and the win/draw check live.
 */
(function (root) {
  'use strict';
  var TTT = root.TTT = root.TTT || {};

  // The 8 winning lines, in the exact order of the shared contract (C4).
  // Frozen: the outer array and every inner array.
  var WINNING_LINES = Object.freeze([
    Object.freeze([0, 1, 2]),
    Object.freeze([3, 4, 5]),
    Object.freeze([6, 7, 8]),
    Object.freeze([0, 3, 6]),
    Object.freeze([1, 4, 7]),
    Object.freeze([2, 5, 8]),
    Object.freeze([0, 4, 8]),
    Object.freeze([2, 4, 6])
  ]);

  /*
   * Part B helper (not part of the contract; Parts A and C must not use it).
   * Returns { status, winner, winningLine } for any board.
   * The first line (in C4 order) with three equal symbols wins; otherwise
   * DRAW if no cell is empty; otherwise IN_PROGRESS.
   */
  function evaluateBoard(board) {
    for (var i = 0; i < WINNING_LINES.length; i++) {
      var line = WINNING_LINES[i];
      var a = board[line[0]];
      if (a !== null && a !== undefined &&
          a === board[line[1]] && a === board[line[2]]) {
        return {
          status: a === 'X' ? 'X_WINS' : 'O_WINS',
          winner: a,
          winningLine: line.slice() // fresh copy so callers cannot touch the frozen line
        };
      }
    }
    for (var j = 0; j < 9; j++) {
      if (board[j] === null) {
        return { status: 'IN_PROGRESS', winner: null, winningLine: null };
      }
    }
    // Checked after the lines, so a win on the 9th move is a win, never a draw.
    return { status: 'DRAW', winner: null, winningLine: null };
  }

  function createEngine() {
    // All state is private to this closure.
    var board, currentPlayer, status, winner, winningLine;

    function init() {
      board = [null, null, null, null, null, null, null, null, null];
      currentPlayer = 'X';
      status = 'IN_PROGRESS';
      winner = null;
      winningLine = null;
    }

    // Always a fresh copy: changing a Snapshot never affects the engine.
    function snapshot() {
      return {
        board: board.slice(),
        currentPlayer: currentPlayer,
        status: status,
        winner: winner,
        winningLine: winningLine === null ? null : winningLine.slice()
      };
    }

    function getState() {
      return snapshot();
    }

    function reject(reason) {
      return { accepted: false, reason: reason, state: snapshot() };
    }

    function makeMove(index) {
      // 1. Round already over?
      if (status !== 'IN_PROGRESS') { return reject('GAME_OVER'); }
      // 2. Index must be a real integer 0..8 ('4', 4.5, null, undefined all fail).
      if (!Number.isInteger(index) || index < 0 || index > 8) {
        return reject('INVALID_INDEX');
      }
      // 3. Cell must be empty.
      if (board[index] !== null) { return reject('CELL_OCCUPIED'); }

      board[index] = currentPlayer;
      var result = evaluateBoard(board);
      status = result.status;
      winner = result.winner;
      winningLine = result.winningLine;

      // The current player switches only while the round continues.
      if (status === 'IN_PROGRESS') {
        currentPlayer = currentPlayer === 'X' ? 'O' : 'X';
      }
      return { accepted: true, reason: null, state: snapshot() };
    }

    function reset() {
      init();
      return snapshot();
    }

    init();
    return { getState: getState, makeMove: makeMove, reset: reset };
  }

  TTT.WINNING_LINES = WINNING_LINES;
  TTT.evaluateBoard = evaluateBoard;
  TTT.createEngine = createEngine;

  if (typeof module !== 'undefined' && module.exports) { module.exports = TTT; }
})(typeof window !== 'undefined' ? window : globalThis);