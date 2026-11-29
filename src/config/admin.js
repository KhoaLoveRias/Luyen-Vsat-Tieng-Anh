export const ADMIN_USERNAMES = ['khoa'];

export const DEFAULT_MAINTENANCE_MESSAGE =
  'Hệ thống đang bảo trì để nâng cấp và cập nhật kho đề mới. Vui lòng quay lại sau nhé!';

/**
 * Kiểm tra tài khoản có quyền quản trị viên hay không.
 * Hỗ trợ khớp username (không phân biệt hoa thường) hoặc cờ `isAdmin: true` từ Firestore.
 */
export function isAdminUser(userProfile, firebaseUser = null) {
  if (userProfile?.isAdmin === true) {
    return true;
  }

  const emailName = firebaseUser?.email ? firebaseUser.email.split('@')[0] : '';
  const username = String(userProfile?.username || emailName || '')
    .trim()
    .toLowerCase();

  return username.length > 0 && ADMIN_USERNAMES.includes(username);
}
