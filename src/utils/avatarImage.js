/**
 * Compress and center-crop an image file into a square Base64 Data URL
 * suitable for storing in Cloud Firestore user profile documents.
 */
export function compressAvatarImage(file, { maxSize = 200, quality = 0.8 } = {}) {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error('Vui lòng chọn một tệp hình ảnh.'));
      return;
    }

    if (!file.type || !file.type.startsWith('image/')) {
      reject(new Error('Tệp đã chọn không phải là hình ảnh hợp lệ.'));
      return;
    }

    const reader = new FileReader();

    reader.onerror = () => {
      reject(new Error('Không thể đọc tệp ảnh từ thiết bị. Vui lòng thử lại.'));
    };

    reader.onload = () => {
      const img = new Image();

      img.onerror = () => {
        reject(new Error('Định dạng ảnh không được hỗ trợ hoặc tệp bị lỗi.'));
      };

      img.onload = () => {
        try {
          const width = img.naturalWidth || img.width;
          const height = img.naturalHeight || img.height;
          if (!width || !height) {
            reject(new Error('Không thể xác định kích thước ảnh.'));
            return;
          }

          const side = Math.min(width, height);
          const sx = Math.floor((width - side) / 2);
          const sy = Math.floor((height - side) / 2);
          const targetSize = Math.max(1, Math.min(maxSize, side));

          const canvas = document.createElement('canvas');
          canvas.width = targetSize;
          canvas.height = targetSize;

          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('Trình duyệt không hỗ trợ xử lý ảnh Canvas.'));
            return;
          }

          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, targetSize, targetSize);
          ctx.drawImage(img, sx, sy, side, side, 0, 0, targetSize, targetSize);

          const dataUrl = canvas.toDataURL('image/jpeg', quality);
          resolve(dataUrl);
        } catch {
          reject(new Error('Không thể nén ảnh đại diện. Vui lòng thử ảnh khác.'));
        }
      };

      img.src = String(reader.result || '');
    };

    reader.readAsDataURL(file);
  });
}
