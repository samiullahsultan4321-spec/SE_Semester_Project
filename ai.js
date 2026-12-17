/*
 * ai.js - Part B (Game Brain): the computer player.
 * Pure logic: never calls the engine, never changes its input.
 * Uses TTT.WINNING_LINES and TTT.evaluateBoard from engine.js (loaded first),
 * so the win/draw rules live in one place only.
 */
(function (root) {
  'use strict';
  var TTT = root.TTT = root.TTT || {};

  function emptyCells(board) {
    var list = [];
    for (var i = 0; i < 9; i++) {
      if (board[i] === null) { list.push(i); }
    }
    return list;
  }

  function randomEmpty(board) {
    var empties = emptyCells(board);
    return empties[Math.floor(Math.random() * empties.length)];
  }

  // Lowest index where `symbol` would win at once, or -1.
  function findWinningMove(board, symbol) {
    for (var i = 0; i < 9; i++) {
      if (board[i] === null) {
        board[i] = symbol;
        var won = TTT.evaluateBoard(board).winner === symbol;
        board[i] = null; // undo (board here is always our private copy)
        if (won) { return i; }
      }
    }
    return -1;
  }

  function chooseMedium(board, aiSymbol, opponent) {
    var move = findWinningMove(board, aiSymbol);   // 1. win at once
    if (move !== -1) { return move; }
    move = findWinningMove(board, opponent);       // 2. block opponent's win
    if (move !== -1) { return move; }
    if (board[4] === null) { return 4; }           // 3. centre
    return randomEmpty(board);                     // 4. random empty cell
  }

  /*
   * Minimax from the AI's point of view.
   * Finished position: AI wins = 10 + emptyCells, opponent wins = -(10 + emptyCells),
   * draw = 0. More empty cells left = faster win, so the AI wins quickly and
   * delays any loss. Works on the private copy and undoes every move.
   */
  function minimax(board, toMove, aiSymbol, opponent) {
    var result = TTT.evaluateBoard(board);
    if (result.status !== 'IN_PROGRESS') {
      if (result.status === 'DRAW') { return 0; }
      var empties = emptyCells(board).length;
      return result.winner === aiSymbol ? 10 + empties : -(10 + empties);
    }
    var aiTurn = toMove === aiSymbol;
    var best = aiTurn ? -Infinity : Infinity;
    var next = aiTurn ? opponent : aiSymbol;
    for (var i = 0; i < 9; i++) {
      if (board[i] === null) {
        board[i] = toMove;
        var score = minimax(board, next, aiSymbol, opponent);
        board[i] = null;
        if (aiTurn) { if (score > best) { best = score; } }
        else { if (score < best) { best = score; } }
      }
    }
    return best;
  }

  function chooseHard(board, aiSymbol, opponent) {
    var bestScore = -Infinity;
    var bestMove = -1;
    // Ascending order + strict ">" keeps the LOWEST index among equal scores.
    for (var i = 0; i < 9; i++) {
      if (board[i] === null) {
        board[i] = aiSymbol;
        var score = minimax(board, opponent, aiSymbol, opponent);
        board[i] = null;
        if (score > bestScore) { bestScore = score; bestMove = i; }
      }
    }
    return bestMove;
  }

  function chooseMove(board, aiSymbol, difficulty) {
    if (aiSymbol !== 'X' && aiSymbol !== 'O') {
      throw new Error('chooseMove: invalid argument');
    }
    if (difficulty !== 'EASY' && difficulty !== 'MEDIUM' && difficulty !== 'HARD') {
      throw new Error('chooseMove: invalid argument');
    }
    if (!Array.isArray(board) || board.length !== 9) {
      throw new Error('chooseMove: invalid argument');
    }

    var copy = board.slice(); // never touch the caller's array
    if (TTT.evaluateBoard(copy).status !== 'IN_PROGRESS') { return -1; }

    var opponent = aiSymbol === 'X' ? 'O' : 'X';
    if (difficulty === 'EASY') { return randomEmpty(copy); }
    if (difficulty === 'MEDIUM') { return chooseMedium(copy, aiSymbol, opponent); }
    return chooseHard(copy, aiSymbol, opponent);
  }

  TTT.chooseMove = chooseMove;

  if (typeof module !== 'undefined' && module.exports) { module.exports = TTT; }
})(typeof window !== 'undefined' ? window : globalThis);