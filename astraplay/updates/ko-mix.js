const files = {
  select: 'selection-pop.wav', back: 'nav.wav', open: 'nav.wav',
  boot: 'power-up.wav', startup: 'eyeos-startup.wav',
};
const sounds = Object.fromEntries(Object.entries(files).map(([name, file]) =>
  [name, new Audio('./assets/ui/' + file)]));
let enabled = localStorage.getItem('eyeos-ui-sounds') !== 'off';
let last = 0, getContext, recording, knockoutBus, bufferPromise, activeKnockout, sequence = 0;
let announcer = localStorage.getItem('eyeos-ko-announcer') !== 'off';
let nativeVoice, nativeVolume = 1;
const voiceURL = './assets/ui/ko.wav';

// Public speech and the private arcade sample have different mastering.
const publicSpeech = document.querySelector('meta[name="astraplay-ko-source"]')?.content?.startsWith('/astraplay/audio/ko.wav');
const savedDb = Number(localStorage.getItem('eyeos-ko-level-db') ?? (publicSpeech ? 4 : 0));
let voiceDb = Number.isFinite(savedDb) ? Math.max(-12, Math.min(9, savedDb)) : 0;
const voiceGain = () => 10 ** (voiceDb / 20);
let voiceSlider;

export function setupKnockoutAudio(contextProvider) {
  getContext = contextProvider;
  const toggle = document.getElementById('game-announcer');
  if (!toggle || voiceSlider) return;
  const row = document.createElement('label');
  row.className = 'rhythm-field';
  row.innerHTML = 'K.O. voice level <output></output><input id="game-ko-level" type="range" min="-12" max="9" step="1">';
  toggle.closest('label').after(row);
  voiceSlider = row.querySelector('input');
  const output = row.querySelector('output');
  const render = () => { output.value = (voiceDb > 0 ? '+' : '') + voiceDb + ' dB'; };
  voiceSlider.value = voiceDb;
  voiceSlider.disabled = !announcer;
  render();
  voiceSlider.oninput = () => {
    voiceDb = Number(voiceSlider.value);
    localStorage.setItem('eyeos-ko-level-db', String(voiceDb));
    if (knockoutBus) knockoutBus.gain.setTargetAtTime(voiceGain(), knockoutBus.context.currentTime, .01);
    setKnockoutVolume(nativeVolume);
    render();
  };
}
export const knockoutEnabled = () => announcer;
export function setKnockoutEnabled(value) {
  announcer = value;
  localStorage.setItem('eyeos-ko-announcer', value ? 'on' : 'off');
  if (voiceSlider) voiceSlider.disabled = !value;
  if (!value) stopKnockout();
  else prepareKnockout()?.catch(() => {});
}
export function setKnockoutVolume(level) {
  nativeVolume = level;
  if (nativeVoice) { nativeVoice.volume = Math.min(1, level * voiceGain()); nativeVoice.muted = level === 0; }
}

function loadKnockout(ctx) {
  if (!bufferPromise) {
    bufferPromise = fetch(voiceURL).then(response => {
      if (!response.ok) throw Error('K.O. audio unavailable');
      return response.arrayBuffer();
    }).then(bytes => ctx.decodeAudioData(bytes)).catch(error => {
      bufferPromise = undefined;
      throw error;
    });
  }
  return bufferPromise;
}

function nativeAnnouncer() {
  if (!nativeVoice) {
    const src = document.querySelector('meta[name="astraplay-ko-source"]')?.content || voiceURL;
    nativeVoice = new Audio(src==='/astraplay/audio/ko.wav'?src+'?mix=4':src);
    nativeVoice.preload = 'auto';
    nativeVoice.playsInline = true;
    setKnockoutVolume(nativeVolume);
  }
  return nativeVoice;
}

// Fight selection is a user gesture. Unlock the mix here, before an automatic win.
export function prepareKnockout() {
  if (!announcer) return;
  const ctx = getContext?.();
  const voice = nativeAnnouncer();
  if (!voice.readyState) voice.load();
  if (!ctx) return;
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
  return loadKnockout(ctx);
}

export function stopKnockout() {
  sequence++;
  if (activeKnockout) {
    const source = activeKnockout;
    activeKnockout = null;
    source.onended = null;
    source.stop();
    source.disconnect();
  }
  if (nativeVoice) nativeVoice.pause();
}

export async function playKnockout(winnerStillOnScreen) {
  if (!announcer || !winnerStillOnScreen()) return;
  stopKnockout();
  const request = sequence, log = document.body.dataset;
  const current = () => request === sequence && announcer && winnerStillOnScreen();
  log.koSoundRequests = String(Number(log.koSoundRequests || 0) + 1);
  let duration;
  try {
    const ctx = getContext?.();
    if (ctx) {
      let buffer;
      try {
        if (ctx.state !== 'running') await ctx.resume();
        buffer = await loadKnockout(ctx);
      } catch { /* Let the native player handle an unsupported audio decoder. */ }
      if (!current()) return;
      if (buffer) {
        if (!knockoutBus) {
          knockoutBus = ctx.createGain();
          knockoutBus.gain.value = voiceGain();
          knockoutBus.connect(recording || ctx.destination);
        }
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.connect(knockoutBus);
        source.onended = () => {
          source.disconnect();
          if (activeKnockout === source) activeKnockout = null;
        };
        activeKnockout = source;
        source.start();
        duration = buffer.duration;
      }
    }
    if (duration === undefined) {
      if (!current()) return;
      const voice = nativeAnnouncer();
      voice.currentTime = 0;
      await voice.play();
      if (request !== sequence) return;
      if (!winnerStillOnScreen()) { voice.pause(); return; }
      duration = voice.duration;
    }
    log.koSoundPlays = String(Number(log.koSoundPlays || 0) + 1);
    log.koSoundDuration = String(duration);
    delete log.koSoundError;
  } catch (error) {
    if (request === sequence) log.koSoundError = error?.message || 'K.O. playback failed';
  }
}

export function uiSound(name = 'select') {
  if (name === 'boot' || name === 'startup') stopKnockout();
  if (!enabled) return;
  if (!sounds[name]) return;
  const now = performance.now();
  if (!['boot', 'startup'].includes(name) && now - last < 65) return;
  last = now;
  getContext?.();
  const sound = sounds[name];
  sound.volume = name === 'startup' ? .20 : name === 'boot' ? .12 : .16;
  sound.currentTime = 0;
  sound.play().catch(() => {});
}
export function setUISounds(value) {
  enabled = value;
  localStorage.setItem('eyeos-ui-sounds', value ? 'on' : 'off');
  if (value) uiSound('open');
  else Object.values(sounds).forEach(sound => sound.pause());
}
export const uiSoundsEnabled = () => enabled;
export function connectUISoundMix(context, destination) {
  if (recording) return;
  recording = destination;
  if (knockoutBus) { knockoutBus.disconnect(); knockoutBus.connect(destination); }
  for (const sound of Object.values(sounds)) {
    context.createMediaElementSource(sound).connect(destination);
  }
}

// The user chooses the input. Only audio samples reach the analyser and recording.
export function setupLiveInput({graph,changed}){
  const library=document.getElementById('library');
  const menu=library.querySelector('.import-actions'),open=document.createElement('button');
  open.id='link-live-audio';open.textContent='Live audio';menu.append(open);
  const panel=document.createElement('dialog');panel.className='live-input';
  const title=document.createElement('h2');title.textContent='Live audio';
  const message=document.createElement('p');message.setAttribute('role','status');
  const devices=navigator.mediaDevices;
  const tabs=typeof devices?.getDisplayMedia==='function',mic=typeof devices?.getUserMedia==='function';
  const information=tabs?'Choose a music tab and enable Share audio, or choose an available system audio source.':mic?'Choose a microphone or connected audio input.':'On this connection, use Link tracks for phone playback. Desktop Chrome can also share tab audio from the local player.';
  let live=null,pending=false,revision=0;
  const button=(text,action)=>{const b=document.createElement('button');b.textContent=text;b.onclick=action;return b;};
  const fromTab=button('Share tab or system audio',()=>start('tab')),fromMic=button('Use microphone / audio input',()=>start('input'));
  const end=button('Disconnect live audio',()=>{stop();panel.close();}),close=button('Close',()=>panel.close());
  fromTab.hidden=!tabs;fromMic.hidden=!mic;
  panel.append(title,message,fromTab,fromMic,end,close);document.body.append(panel);
  function show(){message.textContent=live?live.name:information;end.hidden=!live;if(!panel.open)panel.showModal();}
  open.onclick=show;
  function stop(){
    revision++;
    if(!live)return;
    const old=live;live=null;
    old.source?.disconnect();old.gain?.disconnect();if(old.element){old.element.pause();old.element.srcObject=null;}
    for(const track of old.stream.getTracks())track.stop();
    changed(false);
  }
  async function start(kind){
    if(pending)return;
    pending=true;fromTab.disabled=fromMic.disabled=true;
    let stream;
    const ticket=++revision;
    try{
      const g=graph();
      if(!g.context)throw Error('Live analysis is unavailable in this browser.');
      const resume=g.context.resume();
      const request=kind==='tab'
        ? devices.getDisplayMedia({video:true,audio:{suppressLocalAudioPlayback:false},selfBrowserSurface:'exclude',systemAudio:'include'})
        : devices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false},video:false});
      [stream]=await Promise.all([request,resume]);
      if(ticket!==revision||!panel.open)return;
      const audioTrack=stream.getAudioTracks().find(t=>t.readyState==='live');
      if(!audioTrack)throw Error('No audio was shared. Choose a tab and enable Share audio.');
      for(const track of stream.getVideoTracks())track.enabled=false;
      stop();
      const source=g.context.createMediaStreamSource(new MediaStream([audioTrack])),gain=g.context.createGain();
      gain.gain.value=g.level;
      source.connect(g.analyser);source.connect(gain);gain.connect(g.recordDestination);
      const input={stream,source,gain,context:g.context,started:g.context.currentTime,name:kind==='tab'?'Shared audio':audioTrack.label||'Audio input'};
      live=input;stream=null;
      for(const track of input.stream.getTracks())track.addEventListener('ended',()=>{if(live===input)stop();},{once:true});
      panel.close();changed(true);
    }catch(err){
      if(ticket===revision)message.textContent=err.name==='NotAllowedError'?'Sharing was canceled or permission was declined.':err.message;
    }finally{stream?.getTracks().forEach(t=>t.stop());pending=false;fromTab.disabled=fromMic.disabled=false;}
  }
  panel.addEventListener('close',()=>{if(pending)revision++;});
  window.addEventListener('pagehide',stop);
  function chrome(stream){
    const track=stream.getAudioTracks()[0];if(!track)return false;
    stop();const g=graph(),clone=new MediaStream([track.clone()]);
    if(!g.context){
      const element=new Audio();element.srcObject=clone;element.volume=g.level;element.play().catch(()=>{});
      live={stream:clone,element,chrome:true,name:'Untitled · Chrome',started:performance.now()/1000};
      changed(true);return true;
    }
    const source=g.context.createMediaStreamSource(clone);
    source.connect(g.programMix);
    live={stream:clone,source,gain:null,context:g.context,started:g.context.currentTime,name:'Untitled · Chrome',chrome:true};
    changed(true);return true;
  }
  return {show,stop,chrome,get fromChrome(){return Boolean(live?.chrome);},get active(){return !!live;},get name(){return live?.name;},
    get time(){return live?(live.context?.currentTime??performance.now()/1000)-live.started:0;},
    level(v){if(live?.element){live.element.volume=v;live.element.muted=v===0;}if(live?.gain)live.gain.gain.setTargetAtTime(v,live.context.currentTime,.004);}};
}
