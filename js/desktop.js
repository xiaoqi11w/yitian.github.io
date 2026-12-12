/* ============================================================
   桌面系统 - 整合版（直接复制，无需修改）
   ============================================================ */
(function () {
  'use strict';

  // 1. 生成桌面和覆盖层的 HTML
  const desktopHTML = `
    <div id="desktop-os" class="hidden">
      <div class="desktop-grid">
        <div class="desktop-icon" data-open="chat"><div class="glyph">💬</div><span>聊天</span></div>
        <div class="desktop-icon" data-open="calendar"><div class="glyph">📅</div><span>日历</span></div>
        <div class="desktop-icon" data-open="moments"><div class="glyph">🌿</div><span>朋友圈</span></div>
        <div class="desktop-icon" data-open="mailbox"><div class="glyph">✉️</div><span>信箱</span></div>
        <div class="desktop-icon" data-open="music"><div class="glyph">🎵</div><span>音乐</span></div>
        <div class="desktop-icon" data-open="anniversary"><div class="glyph">🎂</div><span>纪念日</span></div>
      </div>
    </div>
    <div id="app-overlay" class="app-overlay" style="display:none">
      <div class="app-overlay-header">
        <span id="app-overlay-title"></span>
        <button id="app-overlay-close">✕</button>
      </div>
      <div class="app-overlay-body" id="app-overlay-body"></div>
    </div>
  `;

  const wrap = document.createElement('div');
  wrap.innerHTML = desktopHTML;
  document.body.appendChild(wrap);

  const desktop = document.getElementById('desktop-os');
  const overlay = document.getElementById('app-overlay');
  const overlayTitle = document.getElementById('app-overlay-title');
  const overlayBody = document.getElementById('app-overlay-body');
  const titles = { chat:'聊天', calendar:'日历', moments:'朋友圈', mailbox:'信箱', music:'音乐', anniversary:'纪念日' };

  // 2. 显示/隐藏控制
  window.openDesktop = function () { desktop.classList.remove('hidden'); };
  window.closeDesktop = function () { desktop.classList.add('hidden'); };
  function backToDesktop() {
    overlay.style.display = 'none';
    openDesktop();
  }

  // 3. 图标点击逻辑
  document.querySelectorAll('.desktop-icon').forEach(el => {
    el.addEventListener('click', () => {
      const key = el.dataset.open;
      if (key === 'chat') {
        closeDesktop(); // 直接露出原聊天界面
        return;
      }
      openOverlay(key);
    });
  });

  function openOverlay(key) {
    overlayTitle.textContent = titles[key];
    overlayBody.innerHTML = '';
    const fn = overlayApps[key];
    if (fn) fn(overlayBody);
    overlay.style.display = 'flex';
  }
  document.getElementById('app-overlay-close').onclick = backToDesktop;

  // 4. 在聊天顶部加一个“返回桌面”的小房子按钮
  function addHomeButton() {
    const actions = document.querySelector('.header-actions');
    if (!actions || actions.querySelector('.desktop-home-btn')) return;
    const btn = document.createElement('button');
    btn.className = 'action-btn desktop-home-btn';
    btn.title = '返回桌面';
    btn.innerHTML = '<i class="fas fa-home"></i>';
    btn.onclick = openDesktop;
    actions.prepend(btn);
  }

  // 5. 各应用逻辑（信箱/纪念日/音乐 -> 直接模拟点击你原有的功能入口）
  const overlayApps = {
    mailbox(container) {
      backToDesktop();
      const entry = document.getElementById('envelope-function');
      if (entry) entry.click();
      else container.innerHTML = '<p>未找到信封投递模块</p>';
    },
    anniversary(container) {
      backToDesktop();
      const entry = document.getElementById('anniversary-function');
      if (entry) entry.click();
      else container.innerHTML = '<p>未找到重要日模块</p>';
    },
    music(container) {
      backToDesktop();
      const entry = document.getElementById('music-player-toggle');
      if (entry) entry.click();
      else container.innerHTML = '<p>未找到音乐播放器模块</p>';
    },
    calendar(container) { renderCalendar(container); },
    moments(container) { renderMoments(container); },
  };

  // 6. 日历具体实现
  function renderCalendar(container) {
    let y = new Date().getFullYear();
    let m = new Date().getMonth();
    function draw() {
      const first = new Date(y, m, 1).getDay();
      const days = new Date(y, m + 1, 0).getDate();
      const today = new Date();
      let html = `<div class="cal-head"><button data-cal="prev">‹</button><b>${y}年${m + 1}月</b><button data-cal="next">›</button></div><div class="cal-grid">`;
      ['日','一','二','三','四','五','六'].forEach(d => html += `<div class="cal-w">${d}</div>`);
      for (let i = 0; i < first; i++) html += '<div></div>';
      for (let d = 1; d <= days; d++) {
        const isToday = y === today.getFullYear() && m === today.getMonth() && d === today.getDate();
        html += `<div class="cal-d ${isToday ? 'today' : ''}">${d}</div>`;
      }
      html += '</div>';
      container.innerHTML = html;
      container.querySelector('[data-cal=prev]').onclick = () => { m--; if (m < 0) { m = 11; y--; } draw(); };
      container.querySelector('[data-cal=next]').onclick = () => { m++; if (m > 11) { m = 0; y++; } draw(); };
    }
    draw();
  }

  // 7. 朋友圈具体实现（随机字卡 + 自己发）
  const HIS_POSTS_KEY = 'desktop_hisPosts';
  const MY_POSTS_KEY = 'desktop_myPosts';
  const HIS_NEXT_KEY = 'desktop_hisNext';
  const RANDOM_INTERVAL = 6 * 3600 * 1000; // 6小时随机一条

  function getCardPool() {
    try {
      const custom = JSON.parse(localStorage.getItem('customReplies') || '[]');
      if (Array.isArray(custom) && custom.length) {
        return custom.map(x => typeof x === 'string' ? x : (x.text || x.content || '')).filter(Boolean);
      }
    } catch (e) {}
    return ['今天天气真好，想和你一起散步。', '刚看完一部老电影，想起你。', '你上次说的那家店我去尝了，很好吃。', '夜里下雨了，你那边冷不冷？'];
  }

  function autoPick() {
    const last = Number(localStorage.getItem(HIS_NEXT_KEY) || 0);
    const now = Date.now();
    if (now - last < RANDOM_INTERVAL) return;
    const pool = getCardPool();
    if (!pool.length) return;
    const text = pool[Math.floor(Math.random() * pool.length)];
    const posts = JSON.parse(localStorage.getItem(HIS_POSTS_KEY) || '[]');
    posts.unshift({ id: 'h' + now, text, time: now });
    localStorage.setItem(HIS_POSTS_KEY, JSON.stringify(posts.slice(0, 50)));
    localStorage.setItem(HIS_NEXT_KEY, String(now));
  }

  function renderMoments(container) {
    autoPick();
    const his = JSON.parse(localStorage.getItem(HIS_POSTS_KEY) || '[]');
    const mine = JSON.parse(localStorage.getItem(MY_POSTS_KEY) || '[]');
    const all = [...his.map(p => ({ ...p, from: 'him' })), ...mine.map(p => ({ ...p, from: 'me' }))].sort((a, b) => b.time - a.time);

    container.innerHTML = `
      <div style="margin-bottom:16px">
        <textarea id="my-post-input" placeholder="发一条朋友圈…" style="width:100%;min-height:64px;padding:10px;border-radius:10px;border:1px solid var(--border-color,#333);background:var(--secondary-bg,#1f2937);color:inherit;font-family:inherit;resize:vertical"></textarea>
        <div style="text-align:right;margin-top:8px"><button class="modal-btn modal-btn-primary" id="post-btn">发布</button></div>
      </div>
      <div id="post-list"></div>
    `;

    const list = container.querySelector('#post-list');
    list.innerHTML = all.length
      ? all.map(p => {
          const d = new Date(p.time);
          const ds = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
          return `<div style="background:var(--secondary-bg,#1f2937);border-radius:12px;padding:14px;margin-bottom:12px">
            <div style="font-size:12px;opacity:.6;margin-bottom:8px">${p.from === 'him' ? '他' : '我'} · ${ds}</div>
            <div style="line-height:1.7;white-space:pre-wrap">${escapeHtml(p.text)}</div>
          </div>`;
        }).join('')
      : '<p style="opacity:.5;text-align:center;padding:40px 0">还没有朋友圈</p>';

    container.querySelector('#post-btn').onclick = () => {
      const ta = container.querySelector('#my-post-input');
      const text = ta.value.trim();
      if (!text) return;
      const posts = JSON.parse(localStorage.getItem(MY_POSTS_KEY) || '[]');
      posts.unshift({ id: 'm' + Date.now(), text, time: Date.now() });
      localStorage.setItem(MY_POSTS_KEY, JSON.stringify(posts));
      ta.value = '';
      renderMoments(container);
    };
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  }

  // 8. 启动时机：等你的开场动画结束
  function boot() {
    addHomeButton();
    const splash = document.getElementById('splash-declaration');
    const welcome = document.getElementById('welcome-animation');
    const splashVisible = splash && splash.offsetParent !== null && getComputedStyle(splash).display !== 'none';
    if (splashVisible || (welcome && welcome.offsetParent !== null)) {
      const timer = setInterval(() => {
        const s = document.getElementById('splash-declaration');
        const w = document.getElementById('welcome-animation');
        const sVisible = s && getComputedStyle(s).display !== 'none' && s.offsetParent !== null;
        const wVisible = w && getComputedStyle(w).display !== 'none' && w.offsetParent !== null;
        if (!sVisible && !wVisible) {
          clearInterval(timer);
          addHomeButton();
          openDesktop();
        }
      }, 500);
    } else {
      openDesktop();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
