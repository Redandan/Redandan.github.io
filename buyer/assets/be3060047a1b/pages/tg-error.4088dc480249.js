'use strict';

const REASONS = {
  no_telegram: {
    title: 'Telegram SDK 未載入',
    message: '無法載入 Telegram WebApp SDK，請確認您使用的是 Telegram 應用程式。',
    steps: [
      '請關閉此頁面。',
      '從 Telegram Bot 的選單按鈕重新開啟遊戲。',
      '確保 Telegram App 已更新至最新版本。',
    ],
  },
  no_initdata: {
    title: '驗證資訊缺失',
    message: '未能取得 Telegram 資訊。',
    steps: [
      '請透過 Telegram Bot 開始按鈕開啟遊戲。',
      '若持續出現此問題，請聯繫客服。',
    ],
  },
  exchange_failed: {
    title: '身份驗證失敗',
    message: '後端 JWT 驗證失敗，無法確認您的身份。',
    steps: [
      '請檢查您的網路連線是否正常。',
      '請稍候片刻後重新嘗試。',
      '若問題持續，請聯繫客服支援。',
    ],
  },
  unknown_game: {
    title: '遊戲不存在',
    message: '找不到指定的遊戲。',
    steps: [
      '請透過 Telegram Bot 按鈕重新開啟遊戲。',
      '請聯繫客服確認可用的遊戲清單。',
    ],
  },
  boot_error: {
    title: '啟動失敗',
    message: '遊戲啟動時發生內部錯誤。',
    steps: [
      '請重新整理頁面或關閉後再從 Telegram 重新開啟。',
      '若問題持續，請聯繫客服並提供錯誤代碼。',
    ],
  },
};

const params  = new URLSearchParams(window.location.search);
const reason  = params.get('reason') || 'unknown';
const detail  = params.get('detail') || '';
const info    = REASONS[reason] || {
  title: '未知錯誤',
  message: '發生未知錯誤，請稍後再試。',
  steps: ['關閉頁面並重新從 Telegram 開啟。', '若問題持續，請聯繫客服。'],
};

document.getElementById('title').textContent   = info.title;
document.getElementById('message').textContent = info.message;

const stepsList = document.getElementById('steps');
info.steps.forEach(s => {
  const li = document.createElement('li');
  li.textContent = s;
  stepsList.appendChild(li);
});

if (detail || reason !== 'unknown') {
  document.getElementById('err-code').textContent = `錯誤代碼: ${reason}${detail ? ' – ' + detail.slice(0, 120) : ''}`;
}

// Retry button: go back to the slot host URL (strip this error page path)
document.getElementById('btn-retry').addEventListener('click', (e) => {
  e.preventDefault();
  // Navigate to /tg/slot/ relative to this error page (which lives at /tg/error.html)
  window.location.href = new URL('slot/', window.location.href).href;
});
