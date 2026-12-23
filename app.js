(function () {
  'use strict';

  const CONFIG = window.ANNIVERSARY_CONFIG;
  if (!CONFIG) return;

  // ==================== 1. 音频引擎（真音频 + 内置暖调钢琴回退 + 微信/iOS 避坑） ====================
  class WarmAudioEngine {
    constructor() {
      this.ctx = null;
      this.bgmEl = document.getElementById('bgmAudio');
      this.bgmGain = null;
      this.finaleGain = null;
      this.bgmTimer = null;
      this.finaleTimer = null;
      this.isBgmPlaying = false;
      this.isMuted = false;
      this.hasUnlocked = false;
      this.bgmStep = 0;
      this.finaleStep = 0;
      this.isFinaleMuted = false;
    }

    ensureContext() {
      try {
        if (!this.ctx) {
          const AudioCtx = window.AudioContext || window.webkitAudioContext;
          if (!AudioCtx) return null;
          this.ctx = new AudioCtx();
          this.bgmGain = this.ctx.createGain();
          this.bgmGain.gain.value = 0.0001;
          this.bgmGain.connect(this.ctx.destination);

          this.finaleGain = this.ctx.createGain();
          this.finaleGain.gain.value = 0.0001;
          this.finaleGain.connect(this.ctx.destination);
        }
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        return this.ctx;
      } catch (_) {
        return null;
      }
    }

    playFeltNote(targetGain, freq, duration, peakVol = 0.16) {
      try {
        const ctx = this.ensureContext();
        if (!ctx || !targetGain) return;
        const now = ctx.currentTime;

        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const env = ctx.createGain();

        osc1.type = 'triangle';
        osc2.type = 'sine';
        osc1.frequency.setValueAtTime(freq, now);
        osc2.frequency.setValueAtTime(freq * 2, now);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1150, now);
        filter.frequency.exponentialRampToValueAtTime(420, now + duration);

        env.gain.setValueAtTime(0.0001, now);
        env.gain.linearRampToValueAtTime(peakVol, now + 0.06);
        env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

        osc1.connect(filter);
        osc2.connect(filter);
        filter.connect(env);
        env.connect(targetGain);

        osc1.start(now);
        osc2.start(now);
        osc1.stop(now + duration + 0.05);
        osc2.stop(now + duration + 0.05);
      } catch (_) {}
    }

    startWebBgm() {
      if (this.isMuted) return;
      this.hasUnlocked = true;

      try {
        if (CONFIG.bgmUrl) {
          if (!this.bgmEl.src) this.bgmEl.src = CONFIG.bgmUrl;
          this.bgmEl.volume = 0.55;
          this.bgmEl.play().then(() => {
            this.isBgmPlaying = true;
            updateVinylUI();
          }).catch(() => {});
          return;
        }

        const ctx = this.ensureContext();
        if (!ctx) return;

        const now = ctx.currentTime;
        this.bgmGain.gain.cancelScheduledValues(now);
        this.bgmGain.gain.setValueAtTime(Math.max(this.bgmGain.gain.value, 0.0001), now);
        this.bgmGain.gain.linearRampToValueAtTime(0.55, now + 1.4);

        if (!this.bgmTimer) {
          // 温柔慢板钢琴分解和弦 (Fmaj7 -> Cmaj7 -> Dm7 -> Bbmaj7)
          const arp = [
            174.61, 220.0, 261.63, 329.63, 261.63, 220.0,
            130.81, 196.0, 246.94, 329.63, 246.94, 196.0,
            146.83, 220.0, 261.63, 349.23, 261.63, 220.0,
            116.54, 174.61, 220.0, 293.66, 220.0, 174.61,
          ];
          const playNext = () => {
            if (!this.isBgmPlaying) return;
            const note = arp[this.bgmStep % arp.length];
            this.playFeltNote(this.bgmGain, note, 2.3, 0.14);
            this.bgmStep += 1;
          };
          this.isBgmPlaying = true;
          playNext();
          this.bgmTimer = setInterval(playNext, 680);
        } else {
          this.isBgmPlaying = true;
        }
        updateVinylUI();
      } catch (_) {}
    }

    toggleWebBgm() {
      if (this.isBgmPlaying) {
        this.isMuted = true;
        this.stopWebBgmImmediate();
      } else {
        this.isMuted = false;
        this.startWebBgm();
      }
      updateVinylUI();
    }

    stopWebBgmImmediate() {
      this.isBgmPlaying = false;
      if (CONFIG.bgmUrl && this.bgmEl) {
        this.bgmEl.pause();
      }
      if (this.bgmTimer) {
        clearInterval(this.bgmTimer);
        this.bgmTimer = null;
      }
      if (this.ctx && this.bgmGain) {
        const now = this.ctx.currentTime;
        this.bgmGain.gain.cancelScheduledValues(now);
        this.bgmGain.gain.setValueAtTime(0.0001, now);
      }
      updateVinylUI();
    }

    // 进入第 6 屏压轴短片时 1.2s 平滑淡出网页 BGM
    fadeOutWebBgm(durationMs = 1200) {
      if (!this.isBgmPlaying) return;
      if (CONFIG.bgmUrl && this.bgmEl) {
        const startVol = this.bgmEl.volume;
        const startTime = performance.now();
        const step = (now) => {
          const p = Math.min(1, (now - startTime) / durationMs);
          this.bgmEl.volume = Math.max(0, startVol * (1 - p));
          if (p < 1) {
            requestAnimationFrame(step);
          } else {
            this.bgmEl.pause();
            this.isBgmPlaying = false;
            updateVinylUI();
          }
        };
        requestAnimationFrame(step);
        return;
      }

      if (this.ctx && this.bgmGain) {
        const now = this.ctx.currentTime;
        this.bgmGain.gain.cancelScheduledValues(now);
        this.bgmGain.gain.setValueAtTime(Math.max(this.bgmGain.gain.value, 0.001), now);
        this.bgmGain.gain.linearRampToValueAtTime(0.0001, now + durationMs / 1000);
      }
      setTimeout(() => {
        if (this.bgmTimer) {
          clearInterval(this.bgmTimer);
          this.bgmTimer = null;
        }
        this.isBgmPlaying = false;
        updateVinylUI();
      }, durationMs + 40);
    }

    // 45 秒导演预览独立抒情配乐（支持在 00:08 和 00:22 模拟 -8dB Ducking）
    startFinaleScore(getTimeSec) {
      if (this.isFinaleMuted) return;
      const ctx = this.ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      this.finaleGain.gain.cancelScheduledValues(now);
      this.finaleGain.gain.setValueAtTime(0.0001, now);
      this.finaleGain.gain.linearRampToValueAtTime(0.62, now + 1.2);

      const melody = [
        349.23, 392.0, 440.0, 523.25, 440.0, 392.0,
        329.63, 392.0, 493.88, 523.25, 440.0, 392.0,
        293.66, 349.23, 440.0, 587.33, 523.25, 440.0,
        349.23, 440.0, 523.25, 659.25, 587.33, 523.25,
      ];
      const bass = [174.61, 130.81, 146.83, 116.54];

      this.stopFinaleScore();
      const tick = () => {
        const sec = getTimeSec();
        if (!this.ctx || !this.finaleGain) return;
        const isDucked = (sec >= 8 && sec <= 11.2) || (sec >= 22.5 && sec <= 25.2);
        const isClimax = sec >= 26 && sec <= 36;
        const targetGain = isDucked ? 0.24 : isClimax ? 0.78 : 0.56;
        const tNow = this.ctx.currentTime;
        this.finaleGain.gain.setTargetAtTime(targetGain, tNow, 0.25);

        const idx = this.finaleStep % melody.length;
        this.playFeltNote(this.finaleGain, melody[idx], 2.1, isClimax ? 0.17 : 0.13);
        if (idx % 6 === 0) {
          const bFreq = bass[Math.floor(idx / 6) % bass.length];
          this.playFeltNote(this.finaleGain, bFreq, 3.6, isClimax ? 0.16 : 0.11);
        }
        this.finaleStep += 1;
      };
      tick();
      this.finaleTimer = setInterval(tick, 560);
    }

    stopFinaleScore() {
      if (this.finaleTimer) {
        clearInterval(this.finaleTimer);
        this.finaleTimer = null;
      }
      if (this.ctx && this.finaleGain) {
        const now = this.ctx.currentTime;
        this.finaleGain.gain.cancelScheduledValues(now);
        this.finaleGain.gain.setTargetAtTime(0.0001, now, 0.15);
      }
    }
  }

  const audio = new WarmAudioEngine();

  // ==================== 2. 全局状态与导航控制 ====================
  const state = {
    currentScreen: 1,
    totalScreens: 7,
    passInput: '',
    wrongAttempts: 0,
    revealedChats: 0,
    filmIndex: 0,
    preloadedFinale: false,
    polaroidIndex: 0,
    polaroidStates: CONFIG.polaroids.map(() => ({ developed: false, flipped: false })),
    isRenewed: false,
  };

  const progressDotsEl = document.getElementById('progressDots');
  const previewStepNavEl = document.getElementById('previewStepNav');
  const topbarEl = document.getElementById('stageTopbar');
  const vinylToggleEl = document.getElementById('vinylToggle');
  const vinylStatusEl = document.getElementById('vinylStatus');

  function updateVinylUI() {
    vinylToggleEl.classList.toggle('is-playing', audio.isBgmPlaying);
    vinylStatusEl.textContent = audio.isBgmPlaying ? '钢琴中' : '静音';
  }

  function initProgressAndPreviewNav() {
    progressDotsEl.innerHTML = '';
    previewStepNavEl.innerHTML = '';
    const labels = ['1 密码', '2 数字', '3 聊天', '4 胶卷', '5 拍立得', '6 短片', '7 票根'];
    for (let i = 1; i <= state.totalScreens; i++) {
      const dot = document.createElement('span');
      dot.className = 'progress-dot';
      dot.dataset.step = String(i);
      progressDotsEl.appendChild(dot);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'preview-step-pill';
      btn.textContent = labels[i - 1];
      btn.addEventListener('click', () => goToScreen(i, true));
      previewStepNavEl.appendChild(btn);
    }
  }

  function goToScreen(num, fromPreviewBar = false) {
    if (num < 1 || num > state.totalScreens) return;

    // 离开第 6 屏时停止短片播放
    if (state.currentScreen === 6 && num !== 6) {
      stopFinalePlayback();
    }

    state.currentScreen = num;

    document.querySelectorAll('.screen').forEach((sec) => {
      const sNum = Number(sec.dataset.screen);
      sec.classList.toggle('is-active', sNum === num);
    });

    // 更新顶部进度条与桌面预览按钮
    progressDotsEl.querySelectorAll('.progress-dot').forEach((dot) => {
      const d = Number(dot.dataset.step);
      dot.classList.toggle('is-done', d < num);
      dot.classList.toggle('is-active', d === num);
    });
    previewStepNavEl.querySelectorAll('.preview-step-pill').forEach((pill, idx) => {
      pill.classList.toggle('is-current', idx + 1 === num);
    });

    // 第 6 屏隐藏顶栏并切换舞台底色，彻底消除圆角边露白
    topbarEl.classList.toggle('is-hidden-bar', num === 6);
    const appStageEl = document.getElementById('appStage');
    if (appStageEl) appStageEl.classList.toggle('is-cinema-mode', num === 6);

    // 切屏回到顶部，避免手机端长内容残留滚动位置
    const activeSec = document.getElementById(`screen-${num}`);
    if (activeSec) activeSec.scrollTop = 0;
    window.scrollTo(0, 0);

    // 切入各屏触发专属初始化
    if (num === 1) resetLockScreenUI();
    if (num === 2) animateStats();
    if (num === 3 && state.revealedChats === 0) {
      revealNextChat();
      setTimeout(() => {
        if (state.currentScreen === 3 && state.revealedChats === 1) revealNextChat();
      }, 650);
    }
    if (num === 4) renderFilmFrame();
    if (num === 5) renderPolaroidCard();
    if (num === 6) resetTheaterCurtain();
    if (num === 7) renderAnniversaryTicket();

    if (fromPreviewBar && num >= 2 && num <= 5 && !audio.isBgmPlaying && !audio.isMuted) {
      setTimeout(() => audio.startWebBgm(), 0);
    }
  }

  const previewCloseBtn = document.getElementById('previewCloseBtn');
  const previewBarEl = document.getElementById('previewBar');
  if (previewCloseBtn && previewBarEl) {
    previewCloseBtn.addEventListener('click', () => {
      previewBarEl.classList.add('is-hidden');
    });
  }

  // ==================== 3. 第 1 屏：复古密码锁（纯标准 click + 无延迟跟手） ====================
  const passcodeSlotsEl = document.getElementById('passcodeSlots');
  const passcodeFeedbackEl = document.getElementById('passcodeFeedback');
  const bypassLockBtn = document.getElementById('bypassLockBtn');
  const confirmPasscodeBtn = document.getElementById('confirmPasscodeBtn');
  const waxSealEl = document.getElementById('waxSeal');
  const vintageKeypadEl = document.getElementById('vintageKeypad');

  window.addEventListener('error', (ev) => {
    if (passcodeFeedbackEl && ev && ev.message) {
      passcodeFeedbackEl.textContent = `脚本提示：${ev.message}`;
    }
  });

  let clearOnNextDigit = false;
  let unlockTimer = null;

  function ensurePasscodeSlots() {
    const len = CONFIG.passcode.length;
    if (passcodeSlotsEl.children.length === len) return;
    passcodeSlotsEl.innerHTML = '';
    for (let i = 0; i < len; i++) {
      const slot = document.createElement('div');
      slot.className = 'code-slot';
      slot.id = `slot-${i}`;
      slot.textContent = '·';
      passcodeSlotsEl.appendChild(slot);
    }
  }

  function syncConfirmBtn() {
    if (!confirmPasscodeBtn) return;
    const len = CONFIG.passcode.length;
    if (state.passInput.length === len) {
      confirmPasscodeBtn.classList.remove('is-pending');
      confirmPasscodeBtn.textContent = '确认解锁 · 拆开日记 →';
    } else {
      confirmPasscodeBtn.classList.add('is-pending');
      confirmPasscodeBtn.textContent = `请输入 ${len} 位纪念日密码 (${state.passInput.length}/${len})`;
    }
  }

  function renderPasscodeSlots(popIndex = -1) {
    ensurePasscodeSlots();
    const len = CONFIG.passcode.length;
    for (let i = 0; i < len; i++) {
      const slot = passcodeSlotsEl.children[i];
      if (!slot) continue;
      const ch = state.passInput[i] || '';
      slot.textContent = ch || '·';
      slot.classList.toggle('is-filled', Boolean(ch));
      slot.classList.remove('is-correct', 'is-pop');
      if (i === popIndex) {
        slot.classList.add('is-pop');
        setTimeout(() => slot.classList.remove('is-pop'), 85);
      }
    }
    syncConfirmBtn();
  }

  function resetLockScreenUI() {
    if (unlockTimer) {
      clearTimeout(unlockTimer);
      unlockTimer = null;
    }
    state.passInput = '';
    clearOnNextDigit = false;
    waxSealEl.classList.remove('is-unlocked');
    passcodeFeedbackEl.innerHTML = '&nbsp;';
    renderPasscodeSlots();
  }

  function submitPasscode(immediate = false) {
    const len = CONFIG.passcode.length;
    if (state.passInput.length < len) {
      const remain = len - state.passInput.length;
      passcodeFeedbackEl.textContent = `还需要再输入 ${remain} 位数字哦（提示：${CONFIG.passcodeHint}）`;
      return;
    }

    if (state.passInput === CONFIG.passcode) {
      Array.from(passcodeSlotsEl.children).forEach((s) => s.classList.add('is-correct'));
      passcodeFeedbackEl.textContent = `密码正确，欢迎回来，${CONFIG.nickname} ✨`;
      waxSealEl.classList.add('is-unlocked');
      if (confirmPasscodeBtn) {
        confirmPasscodeBtn.classList.remove('is-pending');
        confirmPasscodeBtn.textContent = '正在打开第一页…';
      }
      if (unlockTimer) clearTimeout(unlockTimer);
      if (immediate) {
        goToScreen(2);
      } else {
        unlockTimer = setTimeout(() => {
          unlockTimer = null;
          if (state.currentScreen === 1) goToScreen(2);
        }, 140);
      }
      return;
    }

    state.wrongAttempts += 1;
    clearOnNextDigit = true;
    passcodeSlotsEl.classList.remove('is-shaking');
    void passcodeSlotsEl.offsetWidth;
    passcodeSlotsEl.classList.add('is-shaking');

    if (state.wrongAttempts === 1) {
      passcodeFeedbackEl.textContent = `不对哦，${CONFIG.nickname}再想想～（提示：${CONFIG.passcodeHint}）`;
    } else if (state.wrongAttempts === 2) {
      passcodeFeedbackEl.textContent = `再试一次！示例密码是 ${CONFIG.passcode} 哦`;
    } else {
      passcodeFeedbackEl.textContent = `没关系，我已经给你留了免密后门啦`;
      bypassLockBtn.classList.remove('is-hidden');
    }
  }

  function handleKeypadPress(key) {
    if (!key) return;
    if (key === 'hint') {
      passcodeFeedbackEl.textContent = `小提示：${CONFIG.passcodeHint}`;
      return;
    }

    if (key === 'back') {
      clearOnNextDigit = false;
      state.passInput = state.passInput.slice(0, -1);
      renderPasscodeSlots();
      return;
    }

    if (clearOnNextDigit) {
      state.passInput = '';
      clearOnNextDigit = false;
      passcodeFeedbackEl.innerHTML = '&nbsp;';
    }

    if (state.passInput.length >= CONFIG.passcode.length) {
      if (state.passInput === CONFIG.passcode) {
        submitPasscode(true);
        return;
      }
      state.passInput = '';
    }

    state.passInput += String(key);
    const justFilledIdx = state.passInput.length - 1;
    renderPasscodeSlots(justFilledIdx);

    if (!audio.hasUnlocked) {
      setTimeout(() => audio.startWebBgm(), 0);
    }

    if (state.passInput.length === CONFIG.passcode.length) {
      submitPasscode(false);
    }
  }

  // 纯标准 click（已配全局 touch-action: manipulation，零 300ms 延迟、零 preventDefault 冲突）
  vintageKeypadEl.querySelectorAll('.key-btn').forEach((btn) => {
    const key = btn.getAttribute('data-key');
    btn.addEventListener('click', () => {
      handleKeypadPress(key);
    });
  });

  if (confirmPasscodeBtn) {
    confirmPasscodeBtn.addEventListener('click', () => {
      if (!audio.hasUnlocked) setTimeout(() => audio.startWebBgm(), 0);
      submitPasscode(true);
    });
  }

  bypassLockBtn.addEventListener('click', () => {
    if (!audio.hasUnlocked) setTimeout(() => audio.startWebBgm(), 0);
    waxSealEl.classList.add('is-unlocked');
    setTimeout(() => goToScreen(2), 140);
  });

  // ==================== 4. 第 2 屏：我们的年度数字 ====================
  const statsDateRangeEl = document.getElementById('statsDateRange');
  const statsGridEl = document.getElementById('statsGrid');

  function initStatsCards() {
    statsDateRangeEl.textContent = `${CONFIG.startDate} — ${CONFIG.endDate}`;
    statsGridEl.innerHTML = '';
    CONFIG.stats.forEach((item, idx) => {
      const card = document.createElement('article');
      card.className = `stat-card${item.isInfinity ? ' is-special' : ''}`;
      card.innerHTML = `
        <span class="stat-label">${item.label}</span>
        <div class="stat-value-row">
          <span class="stat-number" id="statNum-${idx}">${item.isInfinity ? '∞' : '0'}</span>
          <span class="stat-label">${item.suffix}</span>
        </div>
        <span class="stat-note">${item.note}</span>
      `;
      statsGridEl.appendChild(card);
    });
  }

  function animateStats() {
    CONFIG.stats.forEach((item, idx) => {
      const el = document.getElementById(`statNum-${idx}`);
      if (!el || item.isInfinity) return;
      const target = item.value;
      const duration = 1100 + idx * 180;
      const startTime = performance.now();
      const tick = (now) => {
        const p = Math.min(1, (now - startTime) / duration);
        const eased = 1 - Math.pow(1 - p, 3);
        const current = Math.round(target * eased);
        el.textContent = current.toLocaleString('en-US');
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }

  // ==================== 5. 第 3 屏：心动聊天回放 ====================
  const chatPaperBoxEl = document.getElementById('chatPaperBox');
  const revealNextChatBtn = document.getElementById('revealNextChatBtn');

  function revealNextChat() {
    if (state.revealedChats >= CONFIG.chats.length) return;
    const item = CONFIG.chats[state.revealedChats];
    state.revealedChats += 1;

    const wrapper = document.createElement('div');
    wrapper.className = `chat-item is-${item.sender}`;
    wrapper.innerHTML = `
      <span class="chat-time">${item.time}</span>
      <div class="chat-bubble">${item.text}</div>
      <button type="button" class="os-toggle-btn">点击查看我当时的内心 OS</button>
      <div class="os-note is-hidden">${item.innerOS}</div>
    `;

    const toggleBtn = wrapper.querySelector('.os-toggle-btn');
    const noteEl = wrapper.querySelector('.os-note');
    toggleBtn.addEventListener('click', () => {
      const isHidden = noteEl.classList.toggle('is-hidden');
      toggleBtn.textContent = isHidden ? '点击查看我当时的内心 OS' : '收起内心 OS ↑';
    });

    chatPaperBoxEl.appendChild(wrapper);
    chatPaperBoxEl.scrollTop = chatPaperBoxEl.scrollHeight;

    if (state.revealedChats >= CONFIG.chats.length) {
      revealNextChatBtn.textContent = '已展示全部精选对话 ✓';
      revealNextChatBtn.disabled = true;
    } else {
      revealNextChatBtn.textContent = `下一条回忆对话 (${state.revealedChats}/${CONFIG.chats.length}) ↓`;
    }
  }

  revealNextChatBtn.addEventListener('click', revealNextChat);

  // ==================== 6. 第 4 屏：365 天时光胶卷 ====================
  const filmPhotoImg = document.getElementById('filmPhotoImg');
  const filmCodeBadge = document.getElementById('filmCodeBadge');
  const filmDateStamp = document.getElementById('filmDateStamp');
  const filmLocation = document.getElementById('filmLocation');
  const filmCaptionText = document.getElementById('filmCaptionText');
  const filmChapterLabel = document.getElementById('filmChapterLabel');
  const filmDotsEl = document.getElementById('filmDots');
  const filmPrevBtn = document.getElementById('filmPrevBtn');
  const filmNextBtn = document.getElementById('filmNextBtn');
  const filmViewportEl = document.getElementById('filmFrameViewport');

  function renderFilmFrame() {
    const frames = CONFIG.filmstrip;
    const f = frames[state.filmIndex];
    filmPhotoImg.src = f.image;
    filmPhotoImg.alt = `${f.chapter} - ${f.location}`;
    filmCodeBadge.textContent = `KODAK 400 · ${f.code}`;
    filmDateStamp.textContent = f.dateStamp;
    filmLocation.textContent = `📍 ${f.location}`;
    filmCaptionText.textContent = f.caption;
    filmChapterLabel.textContent = `${f.chapter} · ${state.filmIndex + 1} / ${frames.length}`;

    filmPrevBtn.disabled = state.filmIndex === 0;
    filmNextBtn.disabled = state.filmIndex === frames.length - 1;

    filmDotsEl.innerHTML = '';
    frames.forEach((_, i) => {
      const d = document.createElement('button');
      d.type = 'button';
      d.className = `film-dot${i === state.filmIndex ? ' is-current' : ''}`;
      d.setAttribute('aria-label', `第 ${i + 1} 帧`);
      d.addEventListener('click', () => {
        state.filmIndex = i;
        renderFilmFrame();
      });
      filmDotsEl.appendChild(d);
    });

    // 翻到第 4 帧后静默预加载第 5/6 屏素材，避免后面卡顿
    if (state.filmIndex >= 3 && !state.preloadedFinale) {
      state.preloadedFinale = true;
      preloadUpcomingAssets();
    }
  }

  function preloadUpcomingAssets() {
    const urls = [
      ...CONFIG.polaroids.map((p) => p.image),
      CONFIG.finalePoster,
      CONFIG.ticket.heroImage,
    ].filter(Boolean);
    urls.forEach((src) => {
      const img = new Image();
      img.src = src;
    });
    if (CONFIG.finaleVideoUrl) {
      const v = document.getElementById('realFinaleVideo');
      if (v && !v.src) {
        v.src = CONFIG.finaleVideoUrl;
        v.load();
      }
    }
  }

  filmPrevBtn.addEventListener('click', () => {
    if (state.filmIndex > 0) {
      state.filmIndex -= 1;
      renderFilmFrame();
    }
  });

  filmNextBtn.addEventListener('click', () => {
    if (state.filmIndex < CONFIG.filmstrip.length - 1) {
      state.filmIndex += 1;
      renderFilmFrame();
    }
  });

  // 左右轻滑切换胶片（避开左侧 24px 边缘防止触发 iOS 返回上一页）
  let touchStartX = 0;
  let touchValid = false;
  filmViewportEl.addEventListener('touchstart', (e) => {
    const x = e.touches[0].clientX;
    touchValid = x > 24;
    touchStartX = x;
  }, { passive: true });

  filmViewportEl.addEventListener('touchend', (e) => {
    if (!touchValid) return;
    const dx = e.changedTouches[0].clientX - touchStartX;
    if (dx < -40 && state.filmIndex < CONFIG.filmstrip.length - 1) {
      state.filmIndex += 1;
      renderFilmFrame();
    } else if (dx > 40 && state.filmIndex > 0) {
      state.filmIndex -= 1;
      renderFilmFrame();
    }
  }, { passive: true });

  // ==================== 7. 第 5 屏：暗房显影拍立得（55% 自动完成 + 3D 翻面） ====================
  const polaroidTabsEl = document.getElementById('polaroidTabs');
  const polaroidFlipperEl = document.getElementById('polaroidFlipper');
  const polaroidImgEl = document.getElementById('polaroidImg');
  const scratchCanvas = document.getElementById('scratchCanvas');
  const scratchCtx = scratchCanvas.getContext('2d', { willReadFrequently: true });
  const developProgressPill = document.getElementById('developProgressPill');
  const polaroidFrontCaption = document.getElementById('polaroidFrontCaption');
  const polaroidFrontDate = document.getElementById('polaroidFrontDate');
  const polaroidLetterTitle = document.getElementById('polaroidLetterTitle');
  const polaroidLetterBody = document.getElementById('polaroidLetterBody');
  const polaroidLetterSign = document.getElementById('polaroidLetterSign');
  const polaroidQuickBtn = document.getElementById('polaroidQuickBtn');
  const polaroidFlipBackBtn = document.getElementById('polaroidFlipBackBtn');

  let isScratching = false;
  let scratchCheckTick = 0;

  function renderPolaroidTabs() {
    polaroidTabsEl.innerHTML = '';
    CONFIG.polaroids.forEach((p, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `polaroid-tab${idx === state.polaroidIndex ? ' is-active' : ''}`;
      const doneMark = state.polaroidStates[idx].developed ? ' ✓' : '';
      btn.textContent = `${idx + 1}/${CONFIG.polaroids.length}${doneMark}`;
      btn.addEventListener('click', () => {
        state.polaroidIndex = idx;
        renderPolaroidCard();
      });
      polaroidTabsEl.appendChild(btn);
    });
  }

  function paintDarkroomFog() {
    const rect = scratchCanvas.getBoundingClientRect();
    const w = Math.max(240, Math.round(rect.width || 274));
    const h = Math.max(240, Math.round(rect.height || 290));
    scratchCanvas.width = w;
    scratchCanvas.height = h;

    scratchCtx.globalCompositeOperation = 'source-over';
    const grad = scratchCtx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#463d37');
    grad.addColorStop(0.5, '#352e29');
    grad.addColorStop(1, '#2a2420');
    scratchCtx.fillStyle = grad;
    scratchCtx.fillRect(0, 0, w, h);

    // 柔和暗房化学雾纹理
    scratchCtx.fillStyle = 'rgba(232, 206, 178, 0.06)';
    for (let i = 0; i < 90; i++) {
      scratchCtx.beginPath();
      scratchCtx.arc(Math.random() * w, Math.random() * h, 10 + Math.random() * 26, 0, Math.PI * 2);
      scratchCtx.fill();
    }

    scratchCtx.fillStyle = 'rgba(250, 236, 218, 0.78)';
    scratchCtx.font = '600 15px -apple-system, sans-serif';
    scratchCtx.textAlign = 'center';
    scratchCtx.fillText('用手指在这里轻轻擦拭显影', w / 2, h / 2 - 6);
    scratchCtx.fillStyle = 'rgba(250, 236, 218, 0.5)';
    scratchCtx.font = '12px -apple-system, sans-serif';
    scratchCtx.fillText('擦到 55% 将自动完成暗房显影', w / 2, h / 2 + 18);
  }

  function completePolaroidDevelop() {
    const pState = state.polaroidStates[state.polaroidIndex];
    pState.developed = true;
    scratchCanvas.classList.add('is-revealed');
    developProgressPill.textContent = '显影完成 ✨';
    polaroidQuickBtn.textContent = '翻到背面看看悄悄话 ↻';
    renderPolaroidTabs();
  }

  function renderPolaroidCard() {
    const item = CONFIG.polaroids[state.polaroidIndex];
    const pState = state.polaroidStates[state.polaroidIndex];

    renderPolaroidTabs();
    polaroidImgEl.src = item.image;
    polaroidFrontCaption.textContent = item.frontCaption;
    polaroidFrontDate.textContent = item.date;
    polaroidLetterTitle.textContent = item.letterTitle;
    polaroidLetterBody.textContent = item.letterBody;
    polaroidLetterSign.textContent = item.letterSign;

    polaroidFlipperEl.classList.toggle('is-flipped', pState.flipped);

    if (pState.developed) {
      scratchCanvas.classList.add('is-revealed');
      developProgressPill.textContent = '显影完成 ✨';
      polaroidQuickBtn.textContent = '翻到背面看看悄悄话 ↻';
    } else {
      scratchCanvas.classList.remove('is-revealed');
      developProgressPill.textContent = '显影进度 0%';
      polaroidQuickBtn.textContent = '轻点直接显影 ✨';
      requestAnimationFrame(paintDarkroomFog);
    }
  }

  function eraseAtClientPoint(clientX, clientY) {
    const pState = state.polaroidStates[state.polaroidIndex];
    if (pState.developed) return;
    const rect = scratchCanvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * scratchCanvas.width;
    const y = ((clientY - rect.top) / rect.height) * scratchCanvas.height;

    scratchCtx.globalCompositeOperation = 'destination-out';
    const radius = 26;
    const radial = scratchCtx.createRadialGradient(x, y, 4, x, y, radius);
    radial.addColorStop(0, 'rgba(0,0,0,1)');
    radial.addColorStop(1, 'rgba(0,0,0,0)');
    scratchCtx.fillStyle = radial;
    scratchCtx.beginPath();
    scratchCtx.arc(x, y, radius, 0, Math.PI * 2);
    scratchCtx.fill();

    scratchCheckTick += 1;
    if (scratchCheckTick % 6 === 0) {
      const imgData = scratchCtx.getImageData(0, 0, scratchCanvas.width, scratchCanvas.height).data;
      let cleared = 0;
      let total = 0;
      // 间隔采样提高手机端帧率
      for (let i = 3; i < imgData.length; i += 32) {
        total += 1;
        if (imgData[i] < 120) cleared += 1;
      }
      const pct = Math.min(100, Math.round((cleared / total) * 100));
      developProgressPill.textContent = `显影进度 ${pct}%`;
      if (pct >= 55) {
        completePolaroidDevelop();
      }
    }
  }

  scratchCanvas.addEventListener('pointerdown', (e) => {
    isScratching = true;
    scratchCanvas.setPointerCapture(e.pointerId);
    eraseAtClientPoint(e.clientX, e.clientY);
  });
  scratchCanvas.addEventListener('pointermove', (e) => {
    if (!isScratching) return;
    eraseAtClientPoint(e.clientX, e.clientY);
  });
  const endScratch = () => { isScratching = false; };
  scratchCanvas.addEventListener('pointerup', endScratch);
  scratchCanvas.addEventListener('pointercancel', endScratch);

  polaroidQuickBtn.addEventListener('click', () => {
    const pState = state.polaroidStates[state.polaroidIndex];
    if (!pState.developed) {
      completePolaroidDevelop();
    } else {
      pState.flipped = true;
      polaroidFlipperEl.classList.add('is-flipped');
    }
  });

  polaroidFlipBackBtn.addEventListener('click', () => {
    const pState = state.polaroidStates[state.polaroidIndex];
    pState.flipped = false;
    polaroidFlipperEl.classList.remove('is-flipped');
  });

  // ==================== 8. 第 6 屏：45 秒 9:16 沉浸压轴放映厅 ====================
  const theaterCurtain = document.getElementById('theaterCurtain');
  const startFinaleBtn = document.getElementById('startFinaleBtn');
  const realFinaleVideo = document.getElementById('realFinaleVideo');
  const directorPlayer = document.getElementById('directorPlayer');
  const finaleCanvas = document.getElementById('finaleCanvas');
  const finaleCtx = finaleCanvas.getContext('2d');
  const directorBeatBadge = document.getElementById('directorBeatBadge');
  const directorDuckingPill = document.getElementById('directorDuckingPill');
  const theaterControls = document.getElementById('theaterControls');
  const finalePauseBtn = document.getElementById('finalePauseBtn');
  const finaleProgressTrack = document.getElementById('finaleProgressTrack');
  const finaleProgressFill = document.getElementById('finaleProgressFill');
  const finaleTimecode = document.getElementById('finaleTimecode');
  const skipToTicketBtn = document.getElementById('skipToTicketBtn');

  const FINALE_DURATION = 45;
  let directorRaf = null;
  let directorPlaying = false;
  let directorElapsed = 0;
  let directorLastTs = 0;
  const storyboardImages = new Map();

  function loadStoryboardImages() {
    CONFIG.finaleStoryboard.forEach((beat) => {
      if (!storyboardImages.has(beat.image)) {
        const im = new Image();
        im.crossOrigin = 'anonymous';
        im.src = beat.image;
        storyboardImages.set(beat.image, im);
      }
    });
  }

  function formatSec(sec) {
    const s = Math.max(0, Math.min(FINALE_DURATION, Math.floor(sec)));
    return `00:${String(s).padStart(2, '0')}`;
  }

  function resetTheaterCurtain() {
    stopFinalePlayback();
    theaterCurtain.classList.remove('is-hidden');
    realFinaleVideo.classList.add('is-hidden');
    directorPlayer.classList.add('is-hidden');
    theaterControls.classList.add('is-hidden');
    loadStoryboardImages();
  }

  function stopFinalePlayback() {
    directorPlaying = false;
    if (directorRaf) {
      cancelAnimationFrame(directorRaf);
      directorRaf = null;
    }
    audio.stopFinaleScore();
    if (realFinaleVideo && !realFinaleVideo.paused) {
      realFinaleVideo.pause();
    }
  }

  function drawCoverImage(ctx, img, dx, dy, dw, dh, scale = 1, offsetX = 0, offsetY = 0) {
    if (!img || !img.complete || img.naturalWidth === 0) return;
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;
    const baseScale = Math.max(dw / iw, dh / ih) * scale;
    const rw = iw * baseScale;
    const rh = ih * baseScale;
    const rx = dx + (dw - rw) / 2 + offsetX;
    const ry = dy + (dh - rh) / 2 + offsetY;
    ctx.drawImage(img, rx, ry, rw, rh);
  }

  function drawDirectorFrame(sec) {
    const w = finaleCanvas.width;
    const h = finaleCanvas.height;
    finaleCtx.fillStyle = '#14110f';
    finaleCtx.fillRect(0, 0, w, h);

    const beat =
      CONFIG.finaleStoryboard.find((b) => sec >= b.start && sec < b.end) ||
      CONFIG.finaleStoryboard[CONFIG.finaleStoryboard.length - 1];
    const localProgress = Math.max(0, Math.min(1, (sec - beat.start) / Math.max(0.1, beat.end - beat.start)));
    const img = storyboardImages.get(beat.image);

    // 淡入淡出过渡
    const fadeIn = Math.min(1, (sec - beat.start) / 0.45);
    const fadeOut = Math.min(1, (beat.end - sec) / 0.35);
    const alpha = Math.max(0.15, Math.min(fadeIn, fadeOut));

    finaleCtx.save();
    finaleCtx.globalAlpha = alpha;

    if (beat.frameMode === 'horizontal-framed') {
      // 横拍素材：上下暖色模糊衬底 + 居中 35mm 胶片画框
      finaleCtx.save();
      finaleCtx.filter = 'blur(22px) brightness(0.45)';
      drawCoverImage(finaleCtx, img, -30, -30, w + 60, h + 60, 1.12);
      finaleCtx.restore();

      const fw = w - 56;
      const fh = Math.round(fw * 0.72);
      const fx = 28;
      const fy = Math.round((h - fh) / 2) - 34;

      // 胶片暗框
      finaleCtx.fillStyle = '#1a1512';
      finaleCtx.fillRect(fx - 12, fy - 24, fw + 24, fh + 48);
      finaleCtx.strokeStyle = 'rgba(240, 198, 138, 0.32)';
      finaleCtx.lineWidth = 2;
      finaleCtx.strokeRect(fx - 12, fy - 24, fw + 24, fh + 48);

      // 上下胶片齿孔
      finaleCtx.fillStyle = 'rgba(248, 236, 220, 0.45)';
      for (let sx = fx; sx < fx + fw - 12; sx += 34) {
        finaleCtx.fillRect(sx, fy - 16, 14, 7);
        finaleCtx.fillRect(sx, fy + fh + 9, 14, 7);
      }

      finaleCtx.save();
      finaleCtx.beginPath();
      finaleCtx.rect(fx, fy, fw, fh);
      finaleCtx.clip();
      const shiftX = (localProgress - 0.5) * 28;
      drawCoverImage(finaleCtx, img, fx, fy, fw, fh, 1.08, shiftX, 0);
      finaleCtx.restore();
    } else {
      // 竖屏沉浸 + 克制 Ken Burns / AI 微动呼吸感
      let scale = 1.02 + localProgress * 0.08;
      let ox = 0;
      let oy = 0;
      if (beat.motion === 'zoom-out') scale = 1.12 - localProgress * 0.08;
      if (beat.motion === 'pan-up') oy = (0.5 - localProgress) * 32;
      if (beat.motion === 'ai-gentle') {
        scale = 1.03 + localProgress * 0.05;
        ox = Math.sin(localProgress * Math.PI) * 7;
      }
      if (beat.motion === 'freeze') scale = 1.06;
      drawCoverImage(finaleCtx, img, 0, 0, w, h, scale, ox, oy);
    }

    // 胶片暖金漏光与底部暗角，保证字幕清晰
    const leak = finaleCtx.createRadialGradient(w * 0.85, h * 0.16, 10, w * 0.85, h * 0.16, w * 0.7);
    leak.addColorStop(0, `rgba(245, 186, 112, ${0.14 + Math.sin(sec * 1.4) * 0.05})`);
    leak.addColorStop(1, 'rgba(245, 186, 112, 0)');
    finaleCtx.fillStyle = leak;
    finaleCtx.fillRect(0, 0, w, h);

    const vignette = finaleCtx.createLinearGradient(0, h * 0.52, 0, h);
    vignette.addColorStop(0, 'rgba(18, 14, 12, 0)');
    vignette.addColorStop(1, 'rgba(14, 11, 9, 0.88)');
    finaleCtx.fillStyle = vignette;
    finaleCtx.fillRect(0, h * 0.52, w, h * 0.48);

    // 轻柔漂浮暖光粒子
    finaleCtx.fillStyle = 'rgba(255, 224, 178, 0.45)';
    for (let i = 0; i < 14; i++) {
      const px = ((i * 73 + sec * (10 + (i % 4) * 4)) % (w + 40)) - 20;
      const py = h - ((i * 119 + sec * (18 + (i % 3) * 8)) % (h + 40));
      finaleCtx.beginPath();
      finaleCtx.arc(px, py, 1.8 + (i % 3), 0, Math.PI * 2);
      finaleCtx.fill();
    }

    // 电影感字幕
    finaleCtx.textAlign = 'center';
    if (beat.frameMode === 'vertical-endcard') {
      finaleCtx.fillStyle = '#fff5e6';
      finaleCtx.font = '600 28px Songti SC, Noto Serif SC, Georgia, serif';
      finaleCtx.fillText('一周年快乐，我的亲亲老婆', w / 2, h * 0.72);
      finaleCtx.fillStyle = '#e7be84';
      finaleCtx.font = '18px SFMono-Regular, monospace';
      finaleCtx.fillText(`${CONFIG.startDate} — 未完待续`, w / 2, h * 0.78);
    } else {
      finaleCtx.fillStyle = '#fff7ec';
      finaleCtx.font = '500 23px Songti SC, Noto Serif SC, Georgia, serif';
      finaleCtx.fillText(beat.subtitle, w / 2, h * 0.82);
    }

    finaleCtx.restore();

    // 更新状态角标与进度
    directorBeatBadge.textContent = `${formatSec(sec)} · ${beat.type}`;
    if (beat.duckingCue) {
      directorDuckingPill.textContent = `🎙 ${beat.duckingCue}`;
      directorDuckingPill.classList.remove('is-hidden');
    } else {
      directorDuckingPill.classList.add('is-hidden');
    }
    finaleProgressFill.style.width = `${(sec / FINALE_DURATION) * 100}%`;
    finaleTimecode.textContent = `${formatSec(sec)} / 00:45`;
  }

  function stepDirectorLoop(ts) {
    if (!directorPlaying) return;
    if (!directorLastTs) directorLastTs = ts;
    const dt = Math.min(0.1, (ts - directorLastTs) / 1000);
    directorLastTs = ts;
    directorElapsed += dt;

    if (directorElapsed >= FINALE_DURATION) {
      drawDirectorFrame(FINALE_DURATION);
      stopFinalePlayback();
      setTimeout(() => {
        if (state.currentScreen === 6) goToScreen(7);
      }, 1100);
      return;
    }

    drawDirectorFrame(directorElapsed);
    directorRaf = requestAnimationFrame(stepDirectorLoop);
  }

  startFinaleBtn.addEventListener('click', () => {
    // 关键避坑：在同一点击事件栈里淡出网页 BGM 并立即启动短片播放
    audio.fadeOutWebBgm(1200);
    theaterCurtain.classList.add('is-hidden');
    theaterControls.classList.remove('is-hidden');

    if (CONFIG.finaleVideoUrl) {
      realFinaleVideo.classList.remove('is-hidden');
      realFinaleVideo.poster = CONFIG.finalePoster || '';
      if (!realFinaleVideo.src) realFinaleVideo.src = CONFIG.finaleVideoUrl;
      realFinaleVideo.currentTime = 0;
      realFinaleVideo.play().catch(() => {});
      finalePauseBtn.textContent = '暂停';
      return;
    }

    // 占位素材模式：运行 45 秒 9:16 导演预览
    directorPlayer.classList.remove('is-hidden');
    directorElapsed = 0;
    directorLastTs = 0;
    directorPlaying = true;
    finalePauseBtn.textContent = '暂停';
    audio.startFinaleScore(() => directorElapsed);
    directorRaf = requestAnimationFrame(stepDirectorLoop);
  });

  finalePauseBtn.addEventListener('click', () => {
    if (CONFIG.finaleVideoUrl) {
      if (realFinaleVideo.paused) {
        realFinaleVideo.play().catch(() => {});
        finalePauseBtn.textContent = '暂停';
      } else {
        realFinaleVideo.pause();
        finalePauseBtn.textContent = '继续';
      }
      return;
    }
    if (directorPlaying) {
      directorPlaying = false;
      audio.stopFinaleScore();
      finalePauseBtn.textContent = '继续';
    } else {
      directorPlaying = true;
      directorLastTs = 0;
      audio.startFinaleScore(() => directorElapsed);
      finalePauseBtn.textContent = '暂停';
      directorRaf = requestAnimationFrame(stepDirectorLoop);
    }
  });

  finaleProgressTrack.addEventListener('click', (e) => {
    const rect = finaleProgressTrack.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    if (CONFIG.finaleVideoUrl && realFinaleVideo.duration) {
      realFinaleVideo.currentTime = ratio * realFinaleVideo.duration;
    } else {
      directorElapsed = ratio * FINALE_DURATION;
      drawDirectorFrame(directorElapsed);
    }
  });

  realFinaleVideo.addEventListener('timeupdate', () => {
    if (!realFinaleVideo.duration) return;
    const p = (realFinaleVideo.currentTime / realFinaleVideo.duration) * 100;
    finaleProgressFill.style.width = `${p}%`;
    finaleTimecode.textContent = `${formatSec(realFinaleVideo.currentTime)} / ${formatSec(realFinaleVideo.duration)}`;
  });

  const handleVideoEnd = () => {
    setTimeout(() => {
      if (state.currentScreen === 6) goToScreen(7);
    }, 1000);
  };
  realFinaleVideo.addEventListener('ended', handleVideoEnd);
  // 微信 X5 极端机型全屏退出兜底
  realFinaleVideo.addEventListener('x5videoexitfullscreen', () => {
    if (realFinaleVideo.currentTime > 38) handleVideoEnd();
  });

  skipToTicketBtn.addEventListener('click', () => goToScreen(7));

  // ==================== 9. 第 7 屏：离屏 Canvas 生成真实 <img> 纪念票根 + 烟花 ====================
  const ticketExportImg = document.getElementById('ticketExportImg');
  const downloadTicketLink = document.getElementById('downloadTicketLink');
  const renewYearBtn = document.getElementById('renewYearBtn');
  const fireworksCanvas = document.getElementById('fireworksCanvas');
  const fwCtx = fireworksCanvas.getContext('2d');

  function renderAnniversaryTicket() {
    const offscreen = document.createElement('canvas');
    const W = 720;
    const H = 1040;
    offscreen.width = W;
    offscreen.height = H;
    const ctx = offscreen.getContext('2d');

    const drawLayout = (heroImg) => {
      // 票根米白纸底
      ctx.fillStyle = '#fcf8f1';
      ctx.fillRect(0, 0, W, H);

      // 细边框
      ctx.strokeStyle = 'rgba(138, 102, 74, 0.25)';
      ctx.lineWidth = 3;
      ctx.strokeRect(26, 26, W - 52, H - 52);

      // 顶部编号栏
      ctx.fillStyle = '#c86d51';
      ctx.font = '600 22px SFMono-Regular, Menlo, monospace';
      ctx.textAlign = 'left';
      ctx.fillText('ANNIVERSARY TICKET', 58, 78);
      ctx.textAlign = 'right';
      ctx.fillText(CONFIG.ticketNumber, W - 58, 78);

      // 顶部虚线
      ctx.strokeStyle = 'rgba(138, 102, 74, 0.28)';
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.moveTo(54, 102);
      ctx.lineTo(W - 54, 102);
      ctx.stroke();
      ctx.setLineDash([]);

      // 中央合照区域（严格 clip 裁切，绝不溢出下方文字区）
      const px = 58;
      const py = 128;
      const pw = W - 116;
      const ph = 540;
      ctx.fillStyle = '#231d19';
      ctx.fillRect(px, py, pw, ph);
      if (heroImg) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(px, py, pw, ph);
        ctx.clip();
        drawCoverImage(ctx, heroImg, px, py, pw, ph, 1.04, 0, -28);
        ctx.restore();
      }
      ctx.strokeStyle = 'rgba(138, 102, 74, 0.22)';
      ctx.lineWidth = 2;
      ctx.strokeRect(px, py, pw, ph);

      // 票根两侧半圆撕口
      ctx.fillStyle = '#faf6f0';
      ctx.beginPath();
      ctx.arc(0, 704, 22, 0, Math.PI * 2);
      ctx.arc(W, 704, 22, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(138, 102, 74, 0.28)';
      ctx.setLineDash([10, 8]);
      ctx.beginPath();
      ctx.moveTo(34, 704);
      ctx.lineTo(W - 34, 704);
      ctx.stroke();
      ctx.setLineDash([]);

      // 情书落款文案（清晰高对比暖炭墨色，落在纯净米白票根底上）
      ctx.textAlign = 'center';
      ctx.fillStyle = '#3a2e28';
      ctx.font = '700 38px Songti SC, Noto Serif SC, Georgia, serif';
      ctx.fillText(CONFIG.ticket.headline, W / 2, 768);

      ctx.fillStyle = '#5e4b40';
      ctx.font = '25px Kaiti SC, STKaiti, Songti SC, serif';
      ctx.fillText(CONFIG.ticket.messageLine1, W / 2, 822);
      ctx.fillText(CONFIG.ticket.messageLine2, W / 2, 862);

      // 底部左区：有效期日期；底部右区：专属续签印章位（彻底防重叠）
      ctx.textAlign = 'left';
      ctx.fillStyle = '#a48d7c';
      ctx.font = '600 16px SFMono-Regular, monospace';
      ctx.fillText('VALID PERIOD', 62, 928);
      ctx.fillStyle = '#5e4b40';
      ctx.font = '600 22px SFMono-Regular, monospace';
      ctx.fillText(CONFIG.ticket.footerDate, 62, 960);

      // 若已点击「续签第二年」，把复古砖红印章直接烘焙进右下专用印章区
      if (state.isRenewed) {
        ctx.save();
        ctx.translate(W - 156, 944);
        ctx.rotate(-0.14);
        ctx.fillStyle = 'rgba(200, 109, 81, 0.08)';
        ctx.fillRect(-102, -32, 204, 64);
        ctx.strokeStyle = '#c86d51';
        ctx.lineWidth = 4;
        ctx.strokeRect(-102, -32, 204, 64);
        ctx.lineWidth = 1.8;
        ctx.strokeRect(-95, -25, 190, 50);
        ctx.fillStyle = '#c86d51';
        ctx.font = '700 20px Songti SC, serif';
        ctx.textAlign = 'center';
        ctx.fillText(CONFIG.ticket.stampText, 0, 7);
        ctx.restore();
      } else {
        ctx.textAlign = 'right';
        ctx.fillStyle = 'rgba(164, 141, 124, 0.72)';
        ctx.font = '18px Kaiti SC, STKaiti, serif';
        ctx.fillText('待盖章 · 第二年', W - 62, 956);
      }

      const dataUrl = offscreen.toDataURL('image/png');
      ticketExportImg.src = dataUrl;
      downloadTicketLink.href = dataUrl;
    };

    const hero = new Image();
    hero.crossOrigin = 'anonymous';
    hero.onload = () => drawLayout(hero);
    hero.onerror = () => drawLayout(null);
    hero.src = CONFIG.ticket.heroImage;
  }

  function launchWarmFireworks() {
    const rect = fireworksCanvas.getBoundingClientRect();
    fireworksCanvas.width = rect.width || 390;
    fireworksCanvas.height = rect.height || 800;
    const W = fireworksCanvas.width;
    const H = fireworksCanvas.height;

    const particles = [];
    const colors = ['#f3c677', '#e59a62', '#d96e52', '#fff1d0', '#f0b86e'];
    const burst = (cx, cy, count) => {
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + Math.random() * 0.25;
        const speed = 1.6 + Math.random() * 4.4;
        particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 1.2,
          life: 1,
          decay: 0.012 + Math.random() * 0.012,
          size: 2 + Math.random() * 3,
          color: colors[i % colors.length],
        });
      }
    };

    burst(W * 0.3, H * 0.28, 36);
    setTimeout(() => burst(W * 0.72, H * 0.24, 40), 380);
    setTimeout(() => burst(W * 0.5, H * 0.36, 46), 820);

    const start = performance.now();
    const animate = (now) => {
      fwCtx.clearRect(0, 0, W, H);
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.055;
        p.life -= p.decay;
        if (p.life <= 0) {
          particles.splice(i, 1);
          continue;
        }
        fwCtx.globalAlpha = p.life;
        fwCtx.fillStyle = p.color;
        fwCtx.beginPath();
        fwCtx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        fwCtx.fill();
      }
      fwCtx.globalAlpha = 1;
      if (now - start < 4000 || particles.length > 0) {
        requestAnimationFrame(animate);
      } else {
        fwCtx.clearRect(0, 0, W, H);
      }
    };
    requestAnimationFrame(animate);
  }

  renewYearBtn.addEventListener('click', () => {
    state.isRenewed = true;
    renewYearBtn.textContent = '已续签第二年 · 印章已盖到票根上 ✨';
    renewYearBtn.classList.add('is-renewed');
    renderAnniversaryTicket();
    launchWarmFireworks();
  });

  document.getElementById('replayFinaleBtn').addEventListener('click', () => goToScreen(6));
  document.getElementById('restartAlbumBtn').addEventListener('click', () => {
    goToScreen(2);
    if (!audio.isMuted) audio.startWebBgm();
  });

  // ==================== 10. 全局事件与微信/切后台避坑 ====================
  document.querySelectorAll('[data-next]').forEach((btn) => {
    btn.addEventListener('click', () => goToScreen(Number(btn.dataset.next)));
  });

  vinylToggleEl.addEventListener('click', () => audio.toggleWebBgm());

  // 微信内置浏览器就绪后自动准备音频上下文
  document.addEventListener('WeixinJSBridgeReady', () => {
    if (!audio.isMuted && state.currentScreen < 6) {
      audio.startWebBgm();
    }
  });

  // 切后台/锁屏自动静音防外放
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (audio.isBgmPlaying) audio.stopWebBgmImmediate();
      if (state.currentScreen === 6) stopFinalePlayback();
    }
  });

  // ==================== 启动初始化 ====================
  initProgressAndPreviewNav();
  renderPasscodeSlots();
  initStatsCards();
  goToScreen(1);
})();
