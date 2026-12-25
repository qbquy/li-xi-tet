# Lì xì đầu xuân

Ứng dụng Tết với vòng quay lì xì và 100 quẻ xăm Quan Âm. Chơi trên trình duyệt hoặc cài APK để dùng ngoại tuyến trên Android. Ứng dụng không lưu thông tin người chơi và không thực hiện thanh toán.

- **Quay lì xì** để nhận một trong 10 kết quả. Vòng quay giảm tốc trong 6 giây, tiếng kim thưa dần theo từng ô.
- **Chạm dê Đinh Mùi** để chuyển giữa vòng quay và gieo quẻ.
- **Xóc quẻ** rồi lắc điện thoại khi có lời nhắc. Lọ xóc trong 3 giây từ lần lắc đầu tiên. Nếu thiết bị không có cảm biến hoặc từ chối quyền, chạm vào lọ khi có hướng dẫn.

## Chạy bản web

Dùng Node.js 22 trở lên. Không cần cài thêm thư viện npm.

```sh
node --test
node server/index.js
```

Mở [http://127.0.0.1:3000](http://127.0.0.1:3000). Máy chủ chỉ nhận kết nối cục bộ. Cả bản web và quy trình tạo APK đều cần [bảng 100 quẻ](docs/100-que-xam.html).

## Tạo lại APK trên Windows

```powershell
node --test
npm.cmd run android
```

Lần đầu cần kết nối mạng để tải JDK 17 và bộ công cụ Android 36. Tệp sau khi ký và xác minh nằm ở `dist\LiXiTet.apk`.

## Cài trên điện thoại

Chép `LiXiTet.apk` sang thiết bị chạy Android 11 trở lên. Mở tệp rồi chọn **Cài đặt** hoặc **Cập nhật**. Ứng dụng sử dụng Android System WebView và hoạt động độc lập sau khi cài.

Để phát hành bản cập nhật, tăng `android:versionCode` và đổi `android:versionName` trong [AndroidManifest.xml](android/AndroidManifest.xml). Giữ nguyên tên gói và khóa ký. Khóa cùng tệp bảo vệ nằm trong `%LOCALAPPDATA%\LiXiTet\signing` trên máy tạo bản đầu. Giữ riêng các tệp này và tài khoản Windows dùng để ký. Kho mã nguồn không chứa APK hay khóa ký.

## Chỉnh tỉ lệ lì xì

Sửa trường `rate` trong bảng **CHỈNH TỈ LỆ LÌ XÌ TẠI ĐÂY** ở [server/prizes.js](server/prizes.js#L3-L18). Giữ nguyên nhãn và thứ tự của 10 ô.

- Nhập phần trăm bằng số không âm, tối đa một chữ số sau dấu chấm. `0.1` tương ứng 0,1%. Giá trị `0` giữ ô trên vòng nhưng loại ô khỏi lượt rút.
- Tổng tỉ lệ phải bằng **100%**. Chạy `node --test` để kiểm tra phân bổ 1.000 vé.
- Với bản web, khởi động lại máy chủ rồi xem [tỉ lệ hiện hành](http://127.0.0.1:3000/api/prizes). Với Android, [tạo lại APK](#tạo-lại-apk-trên-windows) và cài cập nhật.

Máy chủ web hoặc ứng dụng Android chọn kết quả trước khi vòng quay bắt đầu. Các ô rộng bằng nhau và mỗi lượt rút độc lập.
