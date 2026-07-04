import { exec } from "child_process";
import { promisify } from "util";
import os from "os";
import { logger } from "./logger";

const execAsync = promisify(exec);

/**
 * Lấy dung lượng đĩa trống còn lại của thư mục hiện tại (bằng bytes).
 * Hỗ trợ Windows và Unix (Linux/macOS).
 */
export async function getFreeDiskSpaceBytes(): Promise<number> {
  const platform = os.platform();
  try {
    if (platform === "win32") {
      // Trên Windows, chạy wmic logicaldisk get FreeSpace
      // hoặc dùng command để xác định ổ đĩa hiện tại (ví dụ E: hoặc C:)
      const currentDrive = process.cwd().substring(0, 2); // Ví dụ "E:"
      const { stdout } = await execAsync(
        `wmic logicaldisk where "DeviceID='${currentDrive}'" get FreeSpace`
      );
      
      const lines = stdout
        .split("\n")
        .map((l) => l.trim())
        .filter((l) => l && !isNaN(Number(l)));
        
      if (lines.length > 0) {
        return Number(lines[0]);
      }
    } else {
      // Trên Linux/Unix/macOS, chạy df -k .
      const { stdout } = await execAsync("df -k .");
      const lines = stdout.trim().split("\n");
      
      if (lines.length > 1) {
        const parts = lines[1].split(/\s+/);
        // Cột thứ 4 (chỉ số 3) thường là Available space (tính bằng KB)
        const availableKB = Number(parts[3]);
        if (!isNaN(availableKB)) {
          return availableKB * 1024;
        }
      }
    }
  } catch (error) {
    logger.error("❌ Lỗi khi kiểm tra dung lượng ổ cứng:", error);
  }
  
  // Trả về mặc định 100GB nếu gặp lỗi để không kích hoạt cảnh báo sai
  return 100 * 1024 * 1024 * 1024;
}
