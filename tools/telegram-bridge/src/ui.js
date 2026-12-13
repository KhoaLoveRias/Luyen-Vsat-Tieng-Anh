import { InlineKeyboard, Keyboard } from 'grammy';

export const BTN = {
  SCREENSHOT: '📸 Chụp màn hình',
  WATCH: '👀 Theo dõi',
  CONTEXT: '📊 Context',
  OPEN_ANTI: '🪟 Bật tab Anti',
  ENTER: '⏎ Bấm Enter',
  ACCEPT: '✅ Bấm Accept',
  BUILD: '🧪 Test & Build',
  PUSH: '🚀 Update / Push',
  STATUS: '📊 Git Status',
  AWAKE: '☕ Giữ máy thức',
  SYS: '🔋 Trạng thái máy',
  MODE: '⚙️ Chế độ gửi'
};

export const LEGACY_PUSH_BUTTON = '🚀 Git Push';
export const ALL_MENU_BUTTONS = new Set([...Object.values(BTN), LEGACY_PUSH_BUTTON]);

/**
 * Compact 2-column persistent reply keyboard for mobile screens.
 */
export function buildMainKeyboard() {
  return new Keyboard()
    .text(BTN.SCREENSHOT)
    .text(BTN.WATCH)
    .row()
    .text(BTN.CONTEXT)
    .text(BTN.OPEN_ANTI)
    .row()
    .text(BTN.ENTER)
    .text(BTN.ACCEPT)
    .row()
    .text(BTN.BUILD)
    .text(BTN.PUSH)
    .row()
    .text(BTN.STATUS)
    .text(BTN.AWAKE)
    .row()
    .text(BTN.SYS)
    .text(BTN.MODE)
    .resized()
    .persistent();
}

export function buildPromptConfirmKeyboard(promptId) {
  return new InlineKeyboard()
    .text('🚀 Gửi chat hiện tại', `prompt:send:${promptId}`)
    .text('✨ Gửi New Conversation', `prompt:newchat:${promptId}`)
    .row()
    .text('🪟 Bật tab Anti', `prompt:anti:${promptId}`)
    .text('❌ Hủy', `prompt:cancel:${promptId}`);
}

export function buildWatchStopKeyboard() {
  return new InlineKeyboard().text('⏹ Dừng theo dõi', 'watch:stop');
}

export function buildPushConfirmKeyboard(pushId) {
  return new InlineKeyboard()
    .text('🔔 Cập nhật có thông báo', `push:notify:${pushId}`)
    .row()
    .text('🔕 Cập nhật không thông báo', `push:silent:${pushId}`)
    .row()
    .text('❌ Hủy', `push:cancel:${pushId}`);
}
