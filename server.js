/*
 * server.js - optional backend (Part C / integration), no npm packages needed.
 *   node server.js            -> http://localhost:3000
 *
 * 1. Serves the game files (index.html, css/, js/, assets/) as static files.
 * 2. Exposes the SAME three operations as IGameEngine (D3 section 3.4) as JSON:
 *      GET  /api/state?game=<id>   -> snapshot
 *      POST /api/move?game=<id>    body {"index": 0..8} -> {accepted, reason, state}
 *      POST /api/reset?game=<id>   -> snapshot
 *      GET  /api/health            -> {"ok":true}
 *    Every game id has its own engine, so players never disturb each other.
 *
 * All rules still live in js/engine.js; this file only moves JSON around.
 */
'use strict';

var http = require('http');
var fs = require('fs');
var path = require('path');
var TTT = require('./js/engine.js');

var ROOT = __dirname;
var MAX_GAMES = 500;           // oldest games are dropped beyond this
var MAX_BODY = 1024;           // bytes; a move is tiny
var PUBLIC_ENTRIES = ['index.html', 'css', 'js', 'assets'];

var MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8'
};

var HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Content-Security-Policy': "default-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'none'"
};

function createApp() {
  var games = new Map();

  function getGame(id) {
    if (!/^[A-Za-z0-9_-]{1,40}$/.test(id)) { return null; }
    var engine = games.get(id);
    if (!engine) {
      if (games.size >= MAX_GAMES) { games.delete(games.keys().next().value); }
      engine = TTT.createEngine();
      games.set(id, engine);
    }
    return engine;
  }

  function sendJson(res, code, body) {
    var text = JSON.stringify(body);
    var h = Object.assign({
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Length': Buffer.byteLength(text),
      'Cache-Control': 'no-store'
    }, HEADERS);
    res.writeHead(code, h);
    res.end(text);
  }

  function readJson(req, done) {
    var size = 0;
    var chunks = [];
    var tooBig = false;
    req.on('data', function (c) {
      size += c.length;
      if (size > MAX_BODY) { tooBig = true; return; }
      chunks.push(c);
    });
    req.on('end', function () {
      if (tooBig) { return done(new Error('too large')); }
      if (chunks.length === 0) { return done(null, {}); }
      try { done(null, JSON.parse(Buffer.concat(chunks).toString('utf8'))); }
      catch (e) { done(new Error('bad json')); }
    });
    req.on('error', function () { done(new Error('read error')); });
  }

  function handleApi(req, res, url) {
    var route = url.pathname;
    if (route === '/api/health' && req.method === 'GET') { return sendJson(res, 200, { ok: true }); }

    var engine = getGame(url.searchParams.get('game') || 'default');
    if (!engine) { return sendJson(res, 400, { error: 'invalid game id' }); }

    if (route === '/api/state') {
      if (req.method !== 'GET') { return sendJson(res, 405, { error: 'use GET' }); }
      return sendJson(res, 200, engine.getState());
    }
    if (route === '/api/reset') {
      if (req.method !== 'POST') { return sendJson(res, 405, { error: 'use POST' }); }
      return sendJson(res, 200, engine.reset());
    }
    if (route === '/api/move') {
      if (req.method !== 'POST') { return sendJson(res, 405, { error: 'use POST' }); }
      return readJson(req, function (err, body) {
        if (err) { return sendJson(res, 400, { error: err.message }); }
        // The engine validates the index itself (INVALID_INDEX), strings included.
        var index = body && typeof body === 'object' ? body.index : undefined;
        sendJson(res, 200, engine.makeMove(index));
      });
    }
    sendJson(res, 404, { error: 'not found' });
  }

  function handleStatic(req, res, url) {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, HEADERS); return res.end();
    }
    var rel;
    try { rel = decodeURIComponent(url.pathname); } catch (e) { res.writeHead(400, HEADERS); return res.end(); }
    if (rel === '/') { rel = '/index.html'; }
    rel = rel.replace(/^\/+/, '');

    var top = rel.split('/')[0];
    var full = path.resolve(ROOT, rel);
    var inside = full.indexOf(ROOT + path.sep) === 0;
    if (!inside || PUBLIC_ENTRIES.indexOf(top) === -1 || rel.indexOf('\0') !== -1) {
      res.writeHead(404, HEADERS); return res.end('Not found');
    }
    fs.readFile(full, function (err, data) {
      if (err) { res.writeHead(404, HEADERS); return res.end('Not found'); }
      var h = Object.assign({
        'Content-Type': MIME[path.extname(full)] || 'application/octet-stream',
        'Content-Length': data.length
      }, HEADERS);
      res.writeHead(200, h);
      res.end(req.method === 'HEAD' ? undefined : data);
    });
  }

  return function (req, res) {
    var url;
    try { url = new URL(req.url, 'http://localhost'); } catch (e) { res.writeHead(400); return res.end(); }
    try {
      if (url.pathname.indexOf('/api/') === 0) { return handleApi(req, res, url); }
      return handleStatic(req, res, url);
    } catch (e) {
      sendJson(res, 500, { error: 'server error' });
    }
  };
}

function createServer() { return http.createServer(createApp()); }

if (require.main === module) {
  var port = parseInt(process.env.PORT, 10) || 3000;
  createServer().listen(port, function () {
    console.log('Tic-Tac-Toe running at http://localhost:' + port);
    console.log('Backend engine mode: http://localhost:' + port + '/?engine=remote');
  });
}

module.exports = { createServer: createServer, createApp: createApp };
