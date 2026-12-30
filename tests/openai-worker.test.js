import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker from '../worker/worker.js';
import { translate } from '../web/js/ai.js';

const translation = JSON.stringify({translation: 'Fix it.', phrases: []});
function envWithQuota(limit = 1) {
  return { OPENAI_API_KEY: 'fake-key-for-mock', ALLOWED_TOKEN: 'fake-app-token',
    DB: { prepare: () => ({ run: async () => {}, bind: () => ({first: async () => limit}) }) } };
}
function req(path, body, token = 'fake-app-token') {
  return new Request('https://worker.example' + path, { method: 'POST',
    headers: { 'content-type': 'application/json', 'x-app-token': token },
    body: JSON.stringify(body) });
}
const openai = {model:'gpt-6-luna', messages:[{role:'system',content:'Return JSON'},{role:'user',content:'中文: 修好'}]};
const legacy = {model:'claude-sonnet-4-6', system:'Return JSON',messages:[{role:'user',content:'中文: 修好'}]};
test('legacy and current clients translate through OpenAI; demo caps cannot be bypassed', async t => {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push([url, JSON.parse(options.body)]);
    return Response.json({choices:[{message:{content:translation},finish_reason:'stop'}]});
  });
  let res = await worker.fetch(req('/v1/messages', legacy), envWithQuota());
  assert.equal(res.status,200); assert.equal((await res.json()).content[0].text, translation);
  res = await worker.fetch(req('/v1/chat/completions',{...openai,model:'claude-haiku-4-5-20251001',thinking:{type:'disabled'}}),envWithQuota());
  assert.equal((await res.json()).choices[0].message.content, translation);
  res = await worker.fetch(req('/v1/chat/completions',{...openai,model:'gpt-6.1-terra',max_completion_tokens:9000,tools:[{bad:1}]},'demo'),envWithQuota());
  assert.equal(res.status,200);
  for(const [url, body] of calls) {
    assert.equal(url, 'https://api.openai.com/v1/chat/completions');
    assert.equal(body.model,'gpt-6-luna'); assert.equal(body.reasoning_effort,'none');
    assert.equal(body.store,false); assert.equal(body.response_format.type,'json_object');
    assert.equal(body.thinking,undefined); assert.equal(body.tools,undefined);
  }
  assert.equal(calls[2][1].max_completion_tokens,1500);
  res = await worker.fetch(req('/v1/chat/completions',openai,'demo'),envWithQuota(999));
  assert.equal(res.status,429);
  res = await worker.fetch(req('/v1/chat/completions',{...openai,messages:[...openai.messages,{role:'user',content:'extra'}]},'demo'),envWithQuota());
  assert.equal(res.status,400);
  res = await worker.fetch(req('/v1/chat/completions',openai,'invalid'),envWithQuota());
  assert.equal(res.status,401);
  assert.equal(calls.length,3);
});
test('China route does not send unsupported OpenAI requests; DeepSeek is explicit', async t => {
  let count = 0;
  t.mock.method(globalThis, 'fetch', async (url, opts) => {
    count++;
    assert.equal(url, 'https://api.deepseek.com/v1/chat/completions');
    const body=JSON.parse(opts.body);
    assert.equal(body.model, 'deepseek-chat'); assert.equal(body.max_tokens, 1500);
    return Response.json({choices:[{message:{content:translation},finish_reason:'stop'}]});
  });
  const r=req('/v1/chat/completions',openai);
  Object.defineProperty(r, 'cf', {value:{country:'CN'}});
  assert.equal((await worker.fetch(r,envWithQuota())).status,403);
  assert.equal(count,0);
  const ds=req('/v1/chat/completions',{...openai,model:'deepseek-chat'});
  Object.defineProperty(ds,'cf',{value:{country:'CN'}});
  assert.equal((await worker.fetch(ds,{...envWithQuota(),DEEPSEEK_API_KEY:'fake-test-key'})).status,200);
  assert.equal(count,1);
});
test('web translate parses simulated full Worker response', async t => {
  const actualFetch = worker.fetch;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    if(url.startsWith('https://api.openai.com/')) return Response.json({choices:[{message:{content:translation},finish_reason:'stop'}]});
    return actualFetch(new Request(url,options),envWithQuota());
  });
  const result = await translate('修好',{workerURL:'https://worker.example',token:'fake-app-token',provider:'openai',model:'gpt-6-luna'});
  assert.equal(result.direction,'zhToEn'); assert.equal(result.result.translation,'Fix it.');
});
test('TTS uses secure WebSocket, returns valid WAV only when transcript is exact', async t => {
  let sent, speech = 'Fix it.';
  t.mock.method(globalThis,'fetch',async (url,options) => {
    assert.equal(url,'https://api.openai.com/v1/realtime?model=gpt-realtime-2.1-mini');
    assert.equal(options.headers.Upgrade,'websocket');
    const ws = new EventTarget();
    ws.accept=()=>{};
    ws.close=()=>{};
    ws.send=(raw)=>{
      sent=JSON.parse(raw);
      const message=(data)=>ws.dispatchEvent(new MessageEvent('message',{data:JSON.stringify(data)}));
      queueMicrotask(()=>{
        message({type:'response.output_audio.delta',delta:btoa('a'.repeat(400))});
        message({type:'response.output_audio_transcript.done',transcript:speech});
        message({type:'response.done',response:{status:'completed'}});
      });
    };
    return {webSocket:ws};
  });
  let res = await worker.fetch(req('/tts',{text:'Fix it.',speaker:'luna'}),envWithQuota());
  assert.equal(res.status,200); assert.equal(res.headers.get('content-type'),'audio/wav');
  const data = await res.arrayBuffer();
  assert.equal(new TextDecoder().decode(data.slice(0,4)),'RIFF');
  assert.equal(new DataView(data).getUint32(40,true),400);
  assert.equal(sent.response.audio.output.voice,'shimmer');
  speech='Fix it now.';
  res=await worker.fetch(req('/tts',{text:'Fix it.'}),envWithQuota());
  assert.equal(res.status,502);
});
