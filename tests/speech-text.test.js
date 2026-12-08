import { test } from 'node:test';
import assert from 'node:assert/strict';
import { speechText, audioMime } from '../web/js/speech-text.js';

test('speechText: expands dictionary abbreviations', () => {
  assert.equal(speechText('check with sb'), 'check with somebody');
  assert.equal(speechText('talk sb into sth'), 'talk somebody into something');
  assert.equal(speechText("get on sb's nerves"), "get on somebody's nerves");
  assert.equal(speechText('give sb/sth a go'), 'give somebody or something a go');
  assert.equal(speechText('ask sb.'), 'ask somebody');
});

test('speechText: leaves ordinary sentences alone', () => {
  const s = "This plan sounds good, but I need to check with my team first.";
  assert.equal(speechText(s), s);
  assert.equal(speechText('open 24/7'), 'open 24/7');
  assert.equal(speechText("off the top of one's head"), "off the top of one's head");
  assert.equal(speechText('a subtle absorb'), 'a subtle absorb');
});

test('audioMime: sniffs container from the first bytes', () => {
  const bytes = (s) => new TextEncoder().encode(s + 'xxxxxxxx').buffer;
  assert.equal(audioMime(bytes('fLaC')), 'audio/flac');
  assert.equal(audioMime(bytes('RIFF')), 'audio/wav');
  assert.equal(audioMime(bytes('ID3\u0004')), 'audio/mpeg');
  assert.equal(audioMime(new Uint8Array([0xff, 0xf3, 0x44, 0xc4]).buffer), 'audio/mpeg');
});
