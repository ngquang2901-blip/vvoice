# VVoice

App desktop chạy hoàn toàn trên máy, dùng **đầy đủ OmniVoice**. **Bản cá nhân, phi thương mại**: trọng số OmniVoice là CC-BY-NC.
Dựng từ VoiceClone Studio 0.2.10 (commit 4dc8e28); đã bỏ license key và tự cập nhật, mở lại Thiết kế giọng và Chép lời, thêm phần còn thiếu của OmniVoice.

## Chức năng
| Trang | Có gì |
|---|---|
| Giọng nói | Clone giọng (file hoặc ghi âm) · **Thiết kế giọng**: giới tính, tuổi, cao độ, thì thầm, accent tiếng Anh, phương ngữ tiếng Trung → nghe thử → lưu |
| Đọc văn bản | Giọng đã lưu / **Tự động** (model tự chọn) / **Thiết kế ngay** · **646 ngôn ngữ** (có ô lọc) · tốc độ 0.5–2× · chèn tag `[laughter]` `[sigh]` `[surprise-wa]`… · sửa phát âm `[B EY1 S]`, `ZHE2` |
| Lồng tiếng | Tách nhạc nền (Demucs) → chép lời → dịch (AI hoặc Argos) → lồng sang bất kỳ ngôn ngữ nào |
| Sách nói | Chương, `[pause]`, `[voice:Tên]`, chọn ngôn ngữ đọc, xuất m4b/mp3/wav |
| Chép lời | Whisper trên máy, xuất TXT/SRT/VTT |
| Cài đặt → Tham số OmniVoice | num_step, guidance, t_shift, nhiệt độ token/vị trí, phạt lớp, denoise, **seed** (lặp lại y hệt), đọc số thành chữ (num2words). Dùng chung mọi trang |

## Chạy
- Lối tắt `Desktop\VVoice.lnk` → `release\win-unpacked\VVoice.exe`.
- Dữ liệu: `%APPDATA%\VVoice\` (voices, takes, dub, audiobooks, transcriptions, models, runtime, logs). Tách biệt với VoiceClone Studio.
- Model trong `models\hf` là hard link sang model của VoiceClone Studio (`python tools/seed_models.py`), không tốn thêm dung lượng.
- Engine: `127.0.0.1:3920` (cổng trống kế tiếp nếu bận). API như `docs/API.md`, trừ: không còn `/license`; thêm `GET /design/attributes`; `/speech` nhận `voice:"auto"`, `instruct`, `params`; `/dub/{id}/render` và `/audiobook` nhận `params`.

## Phát triển
```
npm ci && node node_modules/electron/install.js     # npm 11 chặn script cài của electron
npx electron .                       # lần đầu: uv cài Python 3.12 + requirements.lock.txt vào %APPDATA%\VVoice\runtime
npx electron-builder --win dir       # ra release\win-unpacked (thử nhanh)
npx electron-builder --win nsis      # ra release\VVoice-<version>-setup.exe; cài: VVoice-<version>-setup.exe /S (Start Menu + Desktop + gỡ cài trong Settings)
python tools/publish_release.py      # sau khi commit + push: đăng bản cài lên GitHub Releases (repo riêng tư) để nút Cập nhật trong app thấy
```
Kiểm thử (engine đang chạy): `python tools/selfcheck.py` (không cần GPU) · `python tools/e2e.py` (chạy trọn mọi chức năng qua API, tự dọn).

## Giấy phép
Code app: của VVO. OmniVoice: code Apache-2.0, **trọng số CC-BY-NC (cấm dùng thương mại)**, tokenizer theo Boson Higgs Audio 2 Community License. Chi tiết: NOTICE.txt.
Không dùng VVoice cho kênh bật kiếm tiền, khách hàng hay bán lại. Chỉ clone giọng khi chủ giọng đồng ý.
Font đóng gói trong app: Plus Jakarta Sans và Cormorant Garamond (SIL OFL 1.1, xem `ui/fonts/OFL*.txt`).

## Giao diện
Hai phong cách: Sáng = Angel (ngà sáng, tia sáng từ trên, viên bo tròn, tiêu đề Cormorant nghiêng, mục chọn sáng như hào quang); Tối = Fallen angel (nền đen hạt in, bo tròn, khối đảo màu, tiêu đề Anton in hoa). Logo: con mắt gai (build/logo-src/eye-original.png, tạo lại bằng tools/make_logo.py). Đổi giao diện bằng nút mặt trời/mặt trăng trên thanh tiêu đề hoặc Cài đặt → Chung (Sáng / Tối / Theo Windows). Thanh tiêu đề Windows được thay bằng thanh trên cùng của app, cùng màu theo giao diện.

## Điều khiển bằng AI (MCP)
`mcp/vvoice_mcp.py` là máy chủ MCP (stdio, chỉ dùng thư viện chuẩn Python) để trợ lý AI (Claude Desktop, Claude Code, Cursor, Hermes…) dùng VVoice thay người: đọc văn bản, đọc từng dòng, thiết kế/nhân bản giọng, chép lời, lồng tiếng, sách nói, xem lịch sử, đổi cài đặt. Engine tự chép file này vào `%APPDATA%\VVoice\mcp\` khi chạy; cấu hình để dán vào app AI nằm ở Cài đặt → Điều khiển bằng AI (hoặc `GET /mcp`). App chưa mở thì MCP tự mở. File kết quả lưu ở `Documents\VVoice` (đổi bằng `VVOICE_OUT`).
