# Hành trình và phân công danh bạ

- Admin có thể lọc doanh nghiệp danh bạ chưa phân công và chọn người phụ trách từng bản ghi. Thao tác cập nhật `companies.owner_id` riêng và không thay `created_by`. Khi đã phân công, người tạo và người phụ trách đều có quyền xem; khi chưa phân công chỉ Admin xem. Có thể bỏ phân công. Migration giữ phạm vi cũ bằng cách sao chép `created_by` hiện tại sang `owner_id` một lần; các doanh nghiệp đang null vẫn chưa phân công.
- Quyền truy cập cơ hội, báo giá và hồ sơ được xét riêng; thay người phụ trách danh bạ không chuyển các quyền đó. Các bản ghi chưa phân công của danh bạ chỉ Admin xem.
- Màn hình doanh nghiệp nhóm cơ hội theo FDA/GACC và hiển thị từng cơ hội riêng. Các bước là sơ đồ tham khảo, không suy ra cơ hội đã hoàn thành dựa trên hồ sơ khác. Tại trang khách hàng, báo giá/hồ sơ liên quan vẫn được tìm theo tên, cần kiểm tra trước khi thao tác; báo giá tạo từ yêu cầu có thể liên kết trực tiếp bằng ID. Dữ liệu nhìn thấy phụ thuộc quyền của người dùng.
- Báo giá có thể chọn cả khách hàng đã có chứng nhận (ví dụ gia hạn). Nhãn chứng nhận chỉ phản ánh dữ liệu người dùng được phép xem.

## Chưa triển khai

Đề nghị thanh toán độc lập chứng nhận/mã đăng ký; liên kết đầy đủ bằng ID giữa doanh nghiệp, cơ hội, thanh toán và hồ sơ; cảnh báo trùng có xác nhận; quản lý công việc triển khai, duyệt và bàn giao theo từng dịch vụ; đồng bộ trạng thái có xác nhận. Những phần này cần thiết kế, migration và kiểm thử riêng trước khi triển khai production; không suy luận hay tự gộp dữ liệu cũ theo tên.

## Điều hướng theo công việc

- Thanh menu ưu tiên: **Việc hôm nay → Khách hàng → Nhu cầu & tư vấn → Báo giá → Thanh toán (chỉ Admin) → Hồ sơ thực hiện → Duy trì & gia hạn**. Các báo cáo và thiết lập nằm ở nhóm riêng. Đường dẫn cũ không đổi.
- Việc hôm nay nhóm các cơ hội đang mở được tải theo quyền: quá hạn, đến hạn hôm nay, chưa đủ việc/ngày hẹn. Có cảnh báo khi tải thất bại; danh sách không phải toàn bộ quy trình bàn giao hoặc kế toán. Ngày được so theo ngày cục bộ của trình duyệt.
- Chi tiết mỗi cơ hội có sáu mục theo thứ tự công việc, hiển thị giai đoạn thực, việc tiếp theo và các báo giá đã gắn `opportunity_id` mà người xem có quyền. Hệ thống không suy ra đã thanh toán hay bàn giao từ giai đoạn CRM. Các mục thanh toán, hồ sơ và bàn giao hiện chỉ chỉ dẫn đến phân hệ tương ứng, chưa liên kết vào cơ hội.
- Nút tạo báo giá từ yêu cầu lưu ID yêu cầu; API kiểm tra quyền với yêu cầu, dịch vụ và tên khách hàng trước khi tạo/đổi liên kết. Danh sách cảnh báo báo giá cũ chỉ hiển thị những báo giá người dùng được phép xem; không kết luận chắc chắn không có bản ghi mà người dùng không được xem. Cơ hội cùng tên không tự gộp.
- Nút tạo yêu cầu mới cho khách lấy sẵn tên và liên hệ; **chưa tạo liên kết với hồ sơ hoặc yêu cầu cũ**. Muốn khép kín gia hạn cần bổ sung liên kết ID và luồng nghiệp vụ thực, không coi các nút điều hướng là hoàn thành.
