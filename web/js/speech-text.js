// 朗读前的文本整理(纯函数,无 DOM 依赖,便于测试)。
// 卡片按词典习惯写 "check with sb" / "do sth";TTS 不认识这些缩写,
// 朗读时展开成完整单词。只改读出来的内容,不改卡片显示。

export function speechText(text) {
  return String(text ?? '')
    .replace(/\bsb\.?'s(?!\w)/gi, "somebody's")
    .replace(/\bsb\.?(?!\w)/gi, 'somebody')
    .replace(/\b(?:sth|smth)\.?(?!\w)/gi, 'something')
    .replace(/\bswh\.?(?!\w)/gi, 'somewhere')
    // "somebody/something"、"on / in" 这类并列:读成 or;数字间的斜杠(24/7)不动
    .replace(/([a-z])\s*\/\s*(?=[a-z])/gi, '$1 or ')
    .replace(/\s+/g, ' ')
    .trim();
}

// 按文件头判断音频格式:Worker 可能返回 FLAC / WAV / MP3,缓存里也可能有旧的 MP3。
export function audioMime(buf) {
  const b = new Uint8Array(buf, 0, Math.min(4, buf.byteLength));
  const tag = String.fromCharCode(...b);
  if (tag === 'fLaC') return 'audio/flac';
  if (tag === 'RIFF') return 'audio/wav';
  if (tag === 'OggS') return 'audio/ogg';
  return 'audio/mpeg';
}
